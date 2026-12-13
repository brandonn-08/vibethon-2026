"use client";

import { useRouter } from "next/navigation";
import { createCreationAction } from "@/app/creacion/actions";
import { useId, useTransition, useState, type CSSProperties } from "react";
import { flavorColor, flavorOf } from "@/lib/flavors";
import { Scoop } from "./ice-cream-scoop";
import { formatMoney, formatRate, priceWithIva } from "@/lib/money";

/**
 * Constructor de helado paso a paso (anexo de las bases).
 *
 * No inventa precios ni recetas: cada elección es un producto real del catálogo
 * (envase de la categoría "Arma tu helado", bolas de "Sabores" y "Toppings").
 * En el POS el resultado se agrega al pedido como líneas normales, así la venta
 * descuenta del inventario exactamente el sabor, el envase y los toppings elegidos.
 *
 * En el sitio público (sin `onAdd`) se muestra en modo vitrina: escenario más grande,
 * nombre divertido para la creación, botón «Sorpréndeme» y pedido por WhatsApp.
 */

export type BuilderProduct = {
  id: number;
  name: string;
  priceCents: number;
  available: number | null;
  kind: string; // categories.kind: "base" | "sabor" | "topping" | ...
};

export type BuilderLine = { productId: number; quantity: number };

const MAX_SCOOPS = 3;

const shortName = (p: BuilderProduct) =>
  p.name.replace(/^Base:\s*/i, "").replace(/^Bola de\s*/i, "").replace(/^Topping:\s*/i, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type BaseShape = "cono" | "copa" | "vaso";
const shapeOf = (p?: BuilderProduct): BaseShape =>
  !p ? "vaso" : /cono/i.test(p.name) ? "cono" : /copa/i.test(p.name) ? "copa" : "vaso";
const BASE_HINT: Record<BaseShape, string> = {
  cono: "Crocante, para caminar",
  copa: "Con crema y wafer",
  vaso: "Práctico para llevar",
};

const STEPS = [
  { title: "Envase", hint: "¿Dónde lo servimos?" },
  { title: "Sabores", hint: `Hasta ${MAX_SCOOPS} bolas` },
  { title: "Toppings", hint: "El toque final" },
];

/** Combinación al azar para «Sorpréndeme»: un envase, 2 o 3 bolas y 1 o 2 toppings disponibles. */
function randomCombo(bases: BuilderProduct[], flavors: BuilderProduct[], toppings: BuilderProduct[]) {
  if (bases.length === 0 || flavors.length === 0) return null;
  const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);
  const fl = shuffle(flavors);
  const n = 2 + Math.floor(Math.random() * 2);
  return {
    baseId: shuffle(bases)[0].id,
    scoops: Array.from({ length: n }, (_, i) => fl[i % fl.length].id),
    tops: shuffle(toppings)
      .slice(0, 1 + Math.floor(Math.random() * 2))
      .map((t) => t.id),
  };
}

export function IceCreamBuilder({
  products,
  ivaRateBp,
  onAdd,
  whatsapp,
}: {
  products: BuilderProduct[];
  ivaRateBp: number;
  /** POS: agrega las líneas al pedido. Devuelve un mensaje de error o null. */
  onAdd?: (lines: BuilderLine[], label: string) => string | null;
  /** Sitio público: número de WhatsApp (solo dígitos) para pedir lo armado. */
  whatsapp?: string;
}) {
  const showcase = !onAdd;
  const bases = products.filter((p) => p.kind === "base");
  const flavors = products.filter((p) => p.kind === "sabor");
  const toppings = products.filter((p) => p.kind === "topping");
  const isOut = (p: BuilderProduct) => p.available !== null && p.available <= 0;

  const [step, setStep] = useState(0);
  const [baseId, setBaseId] = useState<number | null>(() => bases.find((b) => !isOut(b))?.id ?? null);
  const [scoops, setScoops] = useState<number[]>([]); // ids de sabores, en orden (abajo → arriba)
  const [tops, setTops] = useState<number[]>([]);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [spin, setSpin] = useState(0); // fuerza la animación de «Sorpréndeme»

  if (bases.length === 0 || flavors.length === 0) {
    return (
      <p className="rounded-2xl bg-surface-2 p-6 text-center text-sm text-muted">
        El constructor necesita productos activos en «Arma tu helado» y «Sabores».
      </p>
    );
  }

  const byId = new Map(products.map((p) => [p.id, p]));
  const base = baseId ? byId.get(baseId) : undefined;
  const scoopCents = scoops.reduce((s, id) => s + (byId.get(id)?.priceCents ?? 0), 0);
  const topCents = tops.reduce((s, id) => s + (byId.get(id)?.priceCents ?? 0), 0);
  const unitCents = (base?.priceCents ?? 0) + scoopCents + topCents;
  const totalWithIva = priceWithIva(unitCents * qty, ivaRateBp);

  // Unidades por producto (una bola repetida suma).
  const counts = new Map<number, number>();
  for (const id of [baseId, ...scoops, ...tops]) if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
  const lines: BuilderLine[] = [...counts].map(([productId, n]) => ({ productId, quantity: n * qty }));

  const flavorNames = scoops.map((id) => shortName(byId.get(id)!));
  const label =
    `${base ? cap(shortName(base)) : "Helado"} con ${scoops.length} bola${scoops.length === 1 ? "" : "s"}` +
    (flavorNames.length ? ` (${flavorNames.join(", ")})` : "") +
    (tops.length ? ` + ${tops.map((id) => shortName(byId.get(id)!)).join(", ")}` : "");
  const ready = !!base && scoops.length > 0;

  // Nombre divertido: el apodo del sabor que más se repite (o el de abajo) + tamaño.
  const dominant = [...scoops].sort((a, b) => scoops.filter((x) => x === b).length - scoops.filter((x) => x === a).length)[0];
  const nickname = dominant
    ? `${flavorOf(byId.get(dominant)?.name ?? "")?.nick ?? cap(shortName(byId.get(dominant)!))}${
        scoops.length === 3 ? " en torre" : scoops.length === 2 ? " doble" : ""
      }${tops.length >= 3 ? " con todo" : ""}`
    : null;

  const scoopAllowed = (f: BuilderProduct) => {
    const n = scoops.filter((x) => x === f.id).length;
    return !isOut(f) && !(f.available !== null && (n + 1) * qty > f.available);
  };

  function addScoop(f: BuilderProduct) {
    setMsg(null);
    if (scoops.length >= MAX_SCOOPS) return setMsg({ ok: false, text: `Ya tienes ${MAX_SCOOPS} bolas: toca una de arriba para quitarla y elegir otra.` });
    if (!scoopAllowed(f)) return setMsg({ ok: false, text: `No queda suficiente ${shortName(f)} hoy.` });
    setScoops((s) => [...s, f.id]);
  }
  function removeScoopAt(i: number) {
    setMsg(null);
    setScoops((s) => [...s.slice(0, i), ...s.slice(i + 1)]);
  }
  function toggleTop(id: number) {
    setMsg(null);
    setTops((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  }
  function restart() {
    setScoops([]);
    setTops([]);
    setQty(1);
    setStep(0);
  }
  function surprise() {
    const combo = randomCombo(bases.filter((b) => !isOut(b)), flavors.filter((f) => !isOut(f)), toppings.filter((t) => !isOut(t)));
    if (!combo) return;
    setBaseId(combo.baseId);
    setScoops(combo.scoops);
    setTops(combo.tops);
    setQty(1);
    setStep(2);
    setMsg(null);
    setSpin((s) => s + 1);
  }

  function submit() {
    if (!ready) return setMsg({ ok: false, text: "Elige un envase y al menos una bola." });
    if (onAdd) {
      const err = onAdd(lines, label);
      if (err) return setMsg({ ok: false, text: err });
      setMsg({ ok: true, text: `Agregado: ${qty} × ${label}` });
      restart();
    }
  }

  const waText = encodeURIComponent(
    `¡Hola Rosinelda! Quiero ${qty} helado${qty === 1 ? "" : "s"}${nickname ? ` «${nickname}»` : ""}: ${label}. Total aprox. ${formatMoney(totalWithIva)}.`,
  );

  const topColor = scoops.length ? flavorColor(byId.get(scoops[scoops.length - 1])?.name ?? "") : "#F2C6D6";
  const canNext = step === 0 ? !!base : step === 1 ? scoops.length > 0 : false;

  return (
    <div className={`grid gap-6 ${showcase ? "lg:grid-cols-[minmax(0,1fr)_340px]" : "md:grid-cols-[minmax(0,1fr)_260px]"}`}>
      <div className="min-w-0">
        {/* Pasos con barra de progreso */}
        <div className="flex items-start justify-between gap-3">
          <ol className="relative flex flex-1 justify-between" aria-label="Pasos">
            <span aria-hidden className="absolute top-6 right-[16%] left-[16%] h-1 rounded-full bg-border" />
            <span
              aria-hidden
              className="absolute top-6 left-[16%] h-1 rounded-full bg-brand transition-all duration-500"
              style={{ width: `${step * 34}%` }}
            />
            {STEPS.map((s, i) => {
              const complete = i === 0 ? !!base && step > 0 : i === 1 ? scoops.length > 0 : tops.length > 0;
              const done = complete && step !== i;
              return (
                <li key={s.title} className="relative z-10 flex flex-1 flex-col items-center text-center">
                  <button
                    type="button"
                    onClick={() => setStep(i)}
                    aria-current={step === i ? "step" : undefined}
                    aria-label={`Paso ${i + 1}: ${s.title}`}
                    className={`grid size-12 place-items-center rounded-full border-4 text-lg font-bold transition active:scale-90 ${complete ? "builder-step-pop" : ""} ${
                      step === i
                        ? "scale-110 border-brand bg-brand text-white shadow-lg shadow-brand/30"
                        : done
                          ? "border-brand bg-surface text-brand dark:text-brand-3"
                          : "border-border bg-surface text-muted hover:border-brand/50"
                    }`}
                  >
                    {done ? "✓" : i + 1}
                  </button>
                  <span className={`mt-1.5 text-sm font-bold ${step === i ? "text-brand dark:text-brand-3" : ""}`}>{s.title}</span>
                  <span className="hidden text-xs text-muted sm:block">{s.hint}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div key={`${step}-${spin}`} className="animate-fade-up mt-6">
          {step === 0 && (
            <fieldset>
              <legend className="sr-only">Elige el envase</legend>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {bases.map((b) => {
                  const on = baseId === b.id;
                  const shape = shapeOf(b);
                  return (
                    <label
                      key={b.id}
                      className={`group relative flex cursor-pointer flex-col items-center rounded-3xl border-2 p-2 pb-3 text-center transition has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/40 sm:p-3 ${
                        on ? "-translate-y-1 border-brand bg-brand/5 shadow-lg shadow-brand/15" : "border-border bg-surface hover:-translate-y-0.5 hover:border-brand/50"
                      }`}
                    >
                      <input type="radio" name="base" className="sr-only" checked={on} disabled={isOut(b)} onChange={() => { setBaseId(b.id); setMsg(null); }} />
                      {on && <span aria-hidden className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-brand text-xs font-bold text-white">✓</span>}
                      <IceCreamArt shape={shape} scoops={[]} toppings={[]} variant="base" className="h-20 w-16 transition group-hover:scale-105 sm:h-24 sm:w-20" />
                      <span className="mt-1 text-sm leading-tight font-bold sm:text-base">{cap(shortName(b))}</span>
                      <span className="hidden text-xs text-muted sm:block">{BASE_HINT[shape]}</span>
                      <span className="mt-1.5 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand tabular-nums dark:text-brand-3">
                        {b.priceCents ? `+ ${formatMoney(b.priceCents)}` : "Sin costo"}
                      </span>
                      {isOut(b) && <span className="mt-1 text-xs font-semibold text-cherry">Agotado</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {step === 1 && (
            <div>
              {/* Bolas elegidas: tocar una la quita */}
              <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-surface-2 p-3">
                <span className="text-sm font-semibold">Tu helado:</span>
                <ul className="flex gap-2" aria-label="Bolas elegidas">
                  {Array.from({ length: MAX_SCOOPS }, (_, i) => {
                    const f = scoops[i] ? byId.get(scoops[i]) : undefined;
                    return (
                      <li key={i}>
                        {f ? (
                          <button
                            type="button"
                            onClick={() => removeScoopAt(i)}
                            aria-label={`Quitar bola ${i + 1}: ${shortName(f)}`}
                            title="Quitar"
                            className="group relative grid size-12 place-items-center"
                          >
                            <ScoopBall name={f.name} className="animate-pop size-12" />
                            <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-cherry text-[11px] font-bold text-white opacity-80 transition group-hover:opacity-100">×</span>
                          </button>
                        ) : (
                          <span aria-hidden className="grid size-12 place-items-center rounded-full border-2 border-dashed border-border text-xs font-bold text-muted">
                            {i + 1}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <span className="ml-auto text-sm text-muted tabular-nums">
                  <strong className="text-foreground">{scoops.length}</strong>/{MAX_SCOOPS} · puedes repetir
                </span>
              </div>

              <ul className="mt-4 grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:grid-cols-4 sm:gap-3">
                {flavors.map((f) => {
                  const n = scoops.filter((x) => x === f.id).length;
                  const disabled = !scoopAllowed(f); // con 3 bolas sigue activo y avisa cómo cambiar una
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => addScoop(f)}
                        disabled={disabled}
                        aria-label={`Agregar una bola de ${shortName(f)}${n ? ` (llevas ${n})` : ""}`}
                        className={`group relative flex w-full flex-col items-center rounded-3xl border-2 p-2 pb-2.5 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${
                          n ? "border-brand bg-brand/5" : "border-border bg-surface enabled:hover:-translate-y-0.5 enabled:hover:border-brand/50"
                        }`}
                      >
                        <ScoopBall name={f.name} className="size-14 transition group-enabled:group-hover:-translate-y-1 group-enabled:group-hover:rotate-6 sm:size-16" />
                        <span className="mt-1 text-sm leading-tight font-semibold">{cap(shortName(f))}</span>
                        <span className="text-xs text-muted tabular-nums">{formatMoney(f.priceCents)}</span>
                        {isOut(f) && <span className="text-[11px] font-semibold text-cherry">Agotado hoy</span>}
                        {n > 0 && (
                          <span key={n} className="animate-pop absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-brand text-xs font-bold text-white shadow">
                            {n}
                          </span>
                        )}
                        <span aria-hidden className="absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-surface-2 text-sm font-bold text-brand opacity-0 transition group-enabled:group-hover:opacity-100 dark:text-brand-3">
                          +
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {step === 2 && (
            <div>
              {toppings.length === 0 ? (
                <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted">No hay toppings disponibles.</p>
              ) : (
                <ul className="grid gap-2 min-[440px]:grid-cols-2 sm:grid-cols-3 sm:gap-3">
                  {toppings.map((t) => {
                    const on = tops.includes(t.id);
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          disabled={isOut(t) && !on}
                          onClick={() => toggleTop(t.id)}
                          className={`group relative flex w-full items-center gap-2 rounded-3xl border-2 p-2 pr-3 text-left transition active:scale-95 disabled:opacity-40 ${
                            on ? "border-brand bg-brand/5" : "border-border bg-surface hover:border-brand/50"
                          }`}
                        >
                          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-surface-2">
                            <IceCreamArt shape="vaso" scoops={["vainilla"]} toppings={[t.name]} variant="topping" className="size-12 transition group-hover:scale-110" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm leading-tight font-semibold">{cap(shortName(t))}</span>
                            <span className="text-xs text-muted tabular-nums">+ {formatMoney(t.priceCents)}</span>
                          </span>
                          <span
                            aria-hidden
                            className={`grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold transition ${
                              on ? "border-brand bg-brand text-white" : "border-border text-transparent"
                            }`}
                          >
                            ✓
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-3 text-sm text-muted">Los toppings son opcionales. Puedes pedir tu helado así mismo.</p>
            </div>
          )}
        </div>

        {msg && !msg.ok && (
          <p className="mt-3 text-sm font-semibold text-cherry" role="status">
            {msg.text}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="min-h-12 rounded-full border-2 border-border px-5 text-sm font-semibold transition hover:border-brand disabled:invisible"
          >
            ← Atrás
          </button>
          {showcase && (
            <button
              type="button"
              onClick={surprise}
              className="min-h-12 rounded-full border-2 border-dashed border-brand/50 px-5 text-sm font-bold text-brand transition hover:border-brand hover:bg-brand/5 active:scale-95 dark:text-brand-3"
            >
              🎲 Sorpréndeme
            </button>
          )}
          {step < 2 && (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={!canNext}
              className="min-h-12 rounded-full bg-brand-2 px-6 text-sm font-semibold text-white shadow-md transition hover:brightness-110 disabled:opacity-40"
            >
              Siguiente →
            </button>
          )}
        </div>
      </div>

      {/* Escenario con la ilustración en vivo y el resumen */}
      <aside
        className="relative flex flex-col items-center overflow-hidden rounded-[2rem] border border-border bg-surface-2 p-4 text-center"
        aria-live="polite"
        style={{ "--tint": topColor } as CSSProperties}
      >
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-2/3 opacity-60 transition-colors duration-700"
          style={{ background: "radial-gradient(circle at 50% 45%, color-mix(in oklab, var(--tint) 55%, transparent), transparent 70%)" }}
        />
        {showcase && <p className="relative font-display text-lg text-brand dark:text-brand-3">Tu creación</p>}
        {showcase && (
          <p key={nickname ?? "none"} className="animate-fade-up relative font-display text-2xl leading-tight text-brand-2 dark:text-foreground">
            {nickname ?? "¡Empieza a armar!"}
          </p>
        )}
        <div className={`relative ${showcase && scoops.length ? "float" : ""}`} style={{ "--float": "-6px", "--float-dur": "4s" } as CSSProperties}>
          <IceCreamArt
            key={spin}
            shape={shapeOf(base)}
            scoops={scoops.map((id) => byId.get(id)?.name ?? "")}
            toppings={tops.map((id) => byId.get(id)?.name ?? "")}
            className={showcase ? "h-64 w-52" : "h-48 w-40"}
          />
        </div>

        {/* Detalle de precios */}
        <dl className="relative mt-1 w-full space-y-1 rounded-2xl bg-surface/70 p-3 text-left text-sm backdrop-blur">
          <div className="flex justify-between gap-2">
            <dt className="truncate text-muted">{base ? cap(shortName(base)) : "Envase"}</dt>
            <dd className="tabular-nums">{formatMoney(base?.priceCents ?? 0)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="truncate text-muted">
              {scoops.length ? `${scoops.length} bola${scoops.length === 1 ? "" : "s"}: ${flavorNames.join(", ")}` : "Bolas"}
            </dt>
            <dd className="tabular-nums">{formatMoney(scoopCents)}</dd>
          </div>
          {tops.length > 0 && (
            <div className="flex justify-between gap-2">
              <dt className="truncate text-muted">{tops.map((id) => shortName(byId.get(id)!)).join(", ")}</dt>
              <dd className="tabular-nums">{formatMoney(topCents)}</dd>
            </div>
          )}
        </dl>

        <div className="relative mt-3 flex w-full items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-full border border-border bg-surface p-1">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos helados" className="grid size-10 place-items-center rounded-full text-lg transition hover:bg-surface-2">
              −
            </button>
            <span className="w-6 text-center text-lg font-bold tabular-nums" aria-label="Cantidad">
              {qty}
            </span>
            <button type="button" onClick={() => setQty((q) => Math.min(9, q + 1))} aria-label="Más helados" className="grid size-10 place-items-center rounded-full text-lg transition hover:bg-surface-2">
              +
            </button>
          </div>
          <div className="text-right">
            <p key={totalWithIva} className="animate-pop text-3xl leading-none font-extrabold text-brand tabular-nums">
              {formatMoney(totalWithIva)}
            </p>
            <p className="mt-1 text-xs text-muted">
              {formatMoney(unitCents)} c/u + IVA {formatRate(ivaRateBp)}
            </p>
          </div>
        </div>

        {onAdd ? (
          <button type="button" onClick={submit} disabled={!ready} className="relative mt-4 min-h-12 w-full rounded-2xl bg-brand px-4 font-bold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-40">
            Agregar al pedido
          </button>
        ) : ready ? (
          <>
          <CreationButton lines={lines} name={nickname ?? label} quantity={qty} />
          {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 font-semibold text-foreground hover:underline"
          >
            Pedir por WhatsApp
          </a>)}
          </>
        ) : (
          <p className="relative mt-4 text-sm text-muted">Elige al menos una bola para ver tu helado.</p>
        )}
        {msg?.ok && (
          <p className="relative mt-2 text-sm text-emerald-600" role="status">
            {msg.text}
          </p>
        )}
      </aside>
    </div>
  );
}

function CreationButton({ lines, name, quantity }: { lines: BuilderLine[]; name: string; quantity: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function save() {
    setError("");
    start(async () => {
      try {
        const result = await createCreationAction(lines, name);
        if (result.ok) router.push("/creacion/" + result.code);
        else setError(result.message);
      } catch {
        setError("No pudimos conectar. Inténtalo de nuevo.");
      }
    });
  }
  return (
    <div className="relative mt-4">
      <button type="button" disabled={pending || quantity !== 1} onClick={save}
        className="min-h-12 w-full rounded-2xl bg-brand px-3 py-3 font-bold text-white shadow-lg shadow-brand/20 disabled:opacity-60">
        {pending ? "Guardando…" : "🎟️ Obtener mi código para caja"}
      </button>
      {quantity !== 1 ? <p className="mt-2 text-sm">El código es para un helado. Elige cantidad 1 o pide varios por WhatsApp.</p>
        : error && <p role="alert" className="mt-2 text-sm font-semibold">{error}</p>}
    </div>
  );
}

/** Bola de helado suelta (botones de sabor y bolas elegidas). */
function ScoopBall({ name, className = "" }: { name: string; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <ellipse cx="32" cy="51" rx="18" ry="3" className="fill-black/12" />
      <g transform="translate(32 29) scale(.8)">
        <Scoop uid={id} name={name} color={flavorColor(name)} shadow={false} />
      </g>
    </svg>
  );
}

/** Distancia vertical entre bolas apiladas (deja ver la falda de cada una). */
const STACK = 29;
/** Cada bola se apila un poco corrida y girada, como servida a mano: [x, grados]. */
const TILT: [number, number][] = [[0, 0], [-2, -5], [2.5, 4]];

/**
 * Ilustración SVG que se arma con cada elección.
 * `variant`: "full" (helado completo), "base" (solo el envase) o "topping" (una bola con el topping, recortada).
 */
function IceCreamArt({
  shape,
  scoops,
  toppings,
  variant = "full",
  className = "h-48 w-40",
}: {
  shape: BaseShape;
  scoops: string[];
  toppings: string[];
  variant?: "full" | "base" | "topping";
  className?: string;
}) {
  const id = useId();
  const has = (k: string) => toppings.some((t) => t.toLowerCase().includes(k));
  const top = 112 - scoops.length * STACK; // referencia para chispas, frutos y wafer
  const cy = 100 - Math.max(0, scoops.length - 1) * STACK; // centro de la bola de arriba
  const edge = cy - 31; // borde superior de la bola de arriba
  const viewBox = variant === "topping" ? "34 36 92 92" : variant === "base" ? "28 100 104 92" : "0 -24 160 224";
  return (
    <svg viewBox={viewBox} className={className} role={variant === "full" ? "img" : undefined} aria-label={variant === "full" ? "Vista previa del helado" : undefined} aria-hidden={variant === "full" ? undefined : true}>
      <defs>
        <linearGradient id={`${id}glass`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#E8F6FB" />
          <stop offset="1" stopColor="#CDEBF5" />
        </linearGradient>
        {/* Cono de galleta: tostado con luz a la izquierda, rejilla en relieve y grano horneado */}
        <linearGradient id={`${id}cone`} x1="0" x2="1">
          <stop offset="0" stopColor="#F0C47E" />
          <stop offset=".45" stopColor="#DFA65C" />
          <stop offset="1" stopColor="#B57631" />
        </linearGradient>
        <linearGradient id={`${id}rim`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3CD8E" />
          <stop offset="1" stopColor="#C98A42" />
        </linearGradient>
        <pattern id={`${id}waffle`} width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 .8 H11 M.8 0 V11" stroke="#FBE0B0" strokeOpacity=".55" strokeWidth="1.1" />
          <path d="M0 0 H11 M0 0 V11" stroke="#8E5520" strokeOpacity=".7" strokeWidth="1.7" />
        </pattern>
        <filter id={`${id}bake`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="n" />
          <feDiffuseLighting in="n" surfaceScale="1.2" lightingColor="#fff" result="d">
            <feDistantLight azimuth="235" elevation="60" />
          </feDiffuseLighting>
          <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1=".45" k2=".64" result="c" />
          <feComposite in="c" in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
      {variant !== "topping" && <ellipse cx="80" cy="192" rx="44" ry="5" className="fill-black/10" />}

      {/* Envase */}
      {variant !== "topping" && shape === "cono" && (
        <g>
          <g filter={`url(#${id}bake)`}>
            <path d="M46 118 L78.6 188.6 Q80 191 81.4 188.6 L114 118 Z" fill={`url(#${id}cone)`} />
            <path d="M46 118 L78.6 188.6 Q80 191 81.4 188.6 L114 118 Z" fill={`url(#${id}waffle)`} />
            {/* Sombra del lado derecho y bajo el borde */}
            <path d="M92 118 L114 118 L81.4 188.6 Z" fill="#6E3F12" opacity=".14" />
            <path d="M47.5 121 H112.5 L110 127 H50.5 Z" fill="#6E3F12" opacity=".18" />
          </g>
          <path d="M46 118 L78.6 188.6 Q80 191 81.4 188.6 L114 118" fill="none" stroke="#9A6127" strokeWidth="2" strokeLinejoin="round" />
          <g filter={`url(#${id}bake)`}>
            <path d="M43.5 113.5 q1 -1.8 3 -1.8 h67 q2 0 3 1.8 l.6 6 q-.6 2.2 -3 2.2 h-68.2 q-2.4 0 -3 -2.2 Z" fill={`url(#${id}rim)`} />
            <path d="M46 116.5 H114" stroke="#9A6127" strokeOpacity=".45" strokeWidth="1" strokeDasharray="3 2.5" />
          </g>
          <path d="M43.5 113.5 q1 -1.8 3 -1.8 h67 q2 0 3 1.8 l.6 6 q-.6 2.2 -3 2.2 h-68.2 q-2.4 0 -3 -2.2 Z" fill="none" stroke="#9A6127" strokeWidth="1.6" />
          <path d="M48 113.6 H96" stroke="#FFF1D2" strokeOpacity=".6" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}
      {variant !== "topping" && shape === "vaso" && (
        <g>
          <path d="M42 114 H118 L107 188 H53 Z" fill={`url(#${id}glass)`} stroke="#7DCBE3" strokeWidth="3" strokeLinejoin="round" />
          <path d="M46 132 H114" stroke="#E81F76" strokeWidth="6" opacity="0.85" />
          <path d="M50 120 L58 182" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        </g>
      )}
      {variant !== "topping" && shape === "copa" && (
        <g>
          <path d="M34 110 H126 Q122 154 80 158 Q38 154 34 110 Z" fill={`url(#${id}glass)`} stroke="#7DCBE3" strokeWidth="3" />
          <path d="M44 118 Q46 140 62 148" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.8" />
          <rect x="76" y="158" width="8" height="22" fill="#7DCBE3" />
          <rect x="56" y="180" width="48" height="8" rx="4" fill="#7DCBE3" />
          {variant === "base" && (
            <g>
              <path d="M48 112 q8 -16 16 -4 q8 -16 16 -2 q8 -16 16 -2 q8 -14 16 4 Z" fill="#FFFFFF" stroke="#E6D9C3" strokeWidth="1.5" />
              <rect x="96" y="92" width="9" height="26" rx="2" fill="#E9B872" stroke="#B9823F" strokeWidth="1.5" transform="rotate(16 100 104)" />
            </g>
          )}
        </g>
      )}

      {/* Bolas: cada una cae sobre la anterior */}
      {variant !== "base" &&
        scoops.map((name, i) => (
          <g key={i} className={variant === "full" ? "animate-scoop" : undefined}>
            <g transform={`translate(${80 + (TILT[i]?.[0] ?? 0)} ${100 - i * STACK}) rotate(${TILT[i]?.[1] ?? 0}) scale(1.03)`}>
              <Scoop uid={id} name={name} color={flavorColor(name)} seed={i + 1} shadow={variant === "full"} />
            </g>
          </g>
        ))}

      {/* La copa trae crema y wafer de serie */}
      {variant === "full" && shape === "copa" && scoops.length > 0 && (
        <g className="animate-scoop">
          <path d="M44 114 q9 -12 18 -2 q9 -12 18 0 q9 -12 18 0 q9 -10 18 2 Z" fill="#FFFFFF" stroke="#E6D9C3" strokeWidth="1.5" />
        </g>
      )}

      {/* Toppings (siguen a la bola de arriba) */}
      {variant !== "base" && scoops.length > 0 && (
        <g transform={`translate(${TILT[scoops.length - 1]?.[0] ?? 0} 0)`}>
          {has("salsa") && (
            <path
              d={`M49 ${cy - 4} A31 31 0 0 1 111 ${cy - 4} l0 6 q-3 8 -6 0 q-4 12 -8 0 q-4 7 -8 0 q-4 13 -8 0 q-4 8 -8 0 q-4 11 -8 0 q-4 6 -8 0 q-4 9 -8 0 Z`}
              fill="#4A2512"
              opacity="0.94"
            />
          )}
          {has("chantilly") && (
            <path
              d={`M58 ${edge + 10} q22 -14 44 0 q-2 -10 -10 -12 q4 -10 -6 -16 q-2 -8 -6 -8 q-4 0 -6 8 q-10 6 -6 16 q-8 2 -10 12 Z`}
              fill="#FFFFFF"
              stroke="#E6D9C3"
              strokeWidth="1.5"
              className={variant === "full" ? "animate-scoop" : undefined}
            />
          )}
          {has("chispas") &&
            [[64, 16], [78, 8], [94, 16], [70, 26], [88, 27], [58, 24], [100, 25], [82, 18]].map(([x, y], i) => (
              <rect key={i} x={x} y={top + y - 12} width="7" height="2.8" rx="1.4" fill={["#BB1F34", "#FBD356", "#7DCBE3", "#61340E"][i % 4]} transform={`rotate(${i * 37} ${x + 3} ${top + y - 11})`} />
            ))}
          {has("frutos") &&
            [[68, 12], [86, 9], [78, 21], [96, 21], [60, 22]].map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={top + y - 10} rx="3.6" ry="2.6" fill="#B98A57" stroke="#7C5530" strokeWidth="0.8" transform={`rotate(${i * 50} ${x} ${top + y - 10})`} />
            ))}
          {(has("wafer") || (variant === "full" && shape === "copa")) && (
            <rect x="96" y={top - 22} width="10" height="38" rx="2" fill="#E9B872" stroke="#B9823F" strokeWidth="1.5" transform={`rotate(18 101 ${top})`} />
          )}
        </g>
      )}
    </svg>
  );
}
