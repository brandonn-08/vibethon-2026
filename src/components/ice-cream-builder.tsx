"use client";

import { useState } from "react";
import { formatMoney, formatRate, priceWithIva } from "@/lib/money";

/**
 * Constructor de helado paso a paso (anexo de las bases).
 *
 * No inventa precios ni recetas: cada elección es un producto real del catálogo
 * (envase de la categoría "Arma tu helado", bolas de "Sabores" y "Toppings").
 * En el POS el resultado se agrega al pedido como líneas normales, así la venta
 * descuenta del inventario exactamente el sabor, el envase y los toppings elegidos.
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

// Colores de ilustración de cada sabor (no son colores de interfaz).
const FLAVOR_COLORS: [string, string][] = [
  ["vainilla", "#F6E7B8"],
  ["chocolate", "#6B3E26"],
  ["fresa", "#F49AB8"],
  ["mora", "#7A2150"],
  ["taxo", "#F7C948"],
  ["guan", "#F3F0E4"],
  ["coco", "#FFFDF7"],
  ["ron", "#C49A6C"],
];
const flavorColor = (name: string) =>
  FLAVOR_COLORS.find(([k]) => name.toLowerCase().includes(k))?.[1] ?? "#F2C6D6";

const shortName = (p: BuilderProduct) =>
  p.name.replace(/^Base:\s*/i, "").replace(/^Bola de\s*/i, "").replace(/^Topping:\s*/i, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type BaseShape = "cono" | "copa" | "vaso";
const shapeOf = (p?: BuilderProduct): BaseShape =>
  !p ? "vaso" : /cono/i.test(p.name) ? "cono" : /copa/i.test(p.name) ? "copa" : "vaso";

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

  if (bases.length === 0 || flavors.length === 0) {
    return (
      <p className="rounded-2xl bg-surface-2 p-6 text-center text-sm text-muted">
        El constructor necesita productos activos en «Arma tu helado» y «Sabores».
      </p>
    );
  }

  const byId = new Map(products.map((p) => [p.id, p]));
  const base = baseId ? byId.get(baseId) : undefined;
  const unitCents =
    (base?.priceCents ?? 0) +
    scoops.reduce((s, id) => s + (byId.get(id)?.priceCents ?? 0), 0) +
    tops.reduce((s, id) => s + (byId.get(id)?.priceCents ?? 0), 0);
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

  function addScoop(id: number) {
    setMsg(null);
    if (scoops.length >= MAX_SCOOPS) return setMsg({ ok: false, text: `Máximo ${MAX_SCOOPS} bolas por helado.` });
    setScoops((s) => [...s, id]);
  }
  function removeScoop(id: number) {
    setMsg(null);
    setScoops((s) => {
      const i = s.lastIndexOf(id);
      return i < 0 ? s : [...s.slice(0, i), ...s.slice(i + 1)];
    });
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
    `¡Hola Rosinelda! Quiero ${qty} helado${qty === 1 ? "" : "s"}: ${label}. Total aprox. ${formatMoney(totalWithIva)}.`,
  );

  const STEPS = ["Envase", "Sabores", "Toppings"];

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0">
        {/* Indicador de pasos */}
        <ol className="flex gap-2" aria-label="Pasos">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1">
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={step === i ? "step" : undefined}
                className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border px-2 text-sm font-semibold transition active:scale-95 ${step === i ? "border-brand bg-brand text-white shadow-md shadow-brand/30" : "border-border bg-surface hover:border-brand"}`}
              >
                <span className={`grid size-6 place-items-center rounded-full text-xs ${step === i ? "bg-white/25" : "bg-surface-2"}`}>{i + 1}</span>
                {s}
              </button>
            </li>
          ))}
        </ol>

        <div key={step} className="animate-fade-up mt-4">
          {step === 0 && (
            <fieldset>
              <legend className="mb-3 text-sm text-muted">¿Dónde lo servimos?</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {bases.map((b) => (
                  <label
                    key={b.id}
                    className={`flex min-h-20 cursor-pointer flex-col justify-between rounded-2xl border-2 p-3 transition has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 ${baseId === b.id ? "border-brand bg-brand/5" : "border-border bg-surface hover:border-brand/50"}`}
                  >
                    <input type="radio" name="base" className="sr-only" checked={baseId === b.id} disabled={isOut(b)} onChange={() => setBaseId(b.id)} />
                    <span className="font-semibold">{cap(shortName(b))}</span>
                    <span className="text-sm text-brand tabular-nums">{b.priceCents ? `+ ${formatMoney(b.priceCents)}` : "Sin costo"}</span>
                    {isOut(b) && <span className="text-xs text-cherry">Agotado</span>}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {step === 1 && (
            <div>
              <p className="mb-3 text-sm text-muted">
                Elige hasta {MAX_SCOOPS} bolas (puedes repetir sabor) · <strong className="text-foreground">{scoops.length}/{MAX_SCOOPS}</strong>
              </p>
              <ul className="grid gap-2 min-[420px]:grid-cols-2">
                {flavors.map((f) => {
                  const n = scoops.filter((x) => x === f.id).length;
                  const out = isOut(f) || (f.available !== null && n * qty >= f.available);
                  return (
                    <li key={f.id} className={`flex items-center gap-2 rounded-2xl border p-2 ${n ? "border-brand bg-brand/5" : "border-border bg-surface"} ${isOut(f) ? "opacity-50" : ""}`}>
                      <span aria-hidden className="size-8 shrink-0 rounded-full border border-black/10 shadow-inner" style={{ background: flavorColor(f.name) }} />
                      <span className="min-w-0 flex-1 text-sm leading-tight font-medium">
                        {cap(shortName(f))}
                        <span className="block text-xs text-muted tabular-nums">{formatMoney(f.priceCents)}</span>
                      </span>
                      {n > 0 && (
                        <button type="button" onClick={() => removeScoop(f.id)} aria-label={`Quitar una bola de ${shortName(f)}`} className="grid size-11 place-items-center rounded-xl border border-border text-lg">−</button>
                      )}
                      {n > 0 && <span className="w-4 text-center text-sm font-bold tabular-nums">{n}</span>}
                      <button
                        type="button"
                        onClick={() => addScoop(f.id)}
                        disabled={out || scoops.length >= MAX_SCOOPS}
                        aria-label={`Agregar una bola de ${shortName(f)}`}
                        className="grid size-11 place-items-center rounded-xl bg-brand text-lg text-white transition active:scale-90 disabled:opacity-40"
                      >
                        +
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {step === 2 && (
            <div>
              <p className="mb-3 text-sm text-muted">Opcional: dale el toque final.</p>
              {toppings.length === 0 ? (
                <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted">No hay toppings disponibles.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {toppings.map((t) => {
                    const on = tops.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={on}
                        disabled={isOut(t) && !on}
                        onClick={() => toggleTop(t.id)}
                        className={`min-h-12 rounded-full border-2 px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-40 ${on ? "border-brand bg-brand text-white" : "border-border bg-surface hover:border-brand"}`}
                      >
                        {on ? "✓ " : "+ "}
                        {cap(shortName(t))} <span className="font-normal opacity-80">{formatMoney(t.priceCents)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-between gap-2">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="min-h-12 rounded-xl border border-border px-4 text-sm font-semibold disabled:invisible">
            ← Atrás
          </button>
          {step < 2 && (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={step === 1 && scoops.length === 0}
              className="min-h-12 rounded-xl bg-brand-2 px-5 text-sm font-semibold text-white disabled:opacity-40"
            >
              Siguiente →
            </button>
          )}
        </div>
      </div>

      {/* Resumen con la ilustración en vivo */}
      <aside className="flex flex-col items-center rounded-3xl border border-border bg-surface-2 p-4 text-center" aria-live="polite">
        <IceCreamArt shape={shapeOf(base)} scoops={scoops.map((id) => flavorColor(byId.get(id)?.name ?? ""))} toppings={tops.map((id) => byId.get(id)?.name ?? "")} />
        <p className="mt-2 text-sm leading-snug font-semibold">{ready ? label : "Elige envase y sabores"}</p>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos helados" className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-lg">−</button>
          <span className="w-6 text-lg font-bold tabular-nums" aria-label="Cantidad">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(9, q + 1))} aria-label="Más helados" className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-lg">+</button>
        </div>
        <p className="mt-3 text-3xl font-extrabold text-brand tabular-nums">{formatMoney(totalWithIva)}</p>
        <p className="text-xs text-muted">
          {formatMoney(unitCents)} c/u + IVA {formatRate(ivaRateBp)}
        </p>

        {onAdd ? (
          <button type="button" onClick={submit} disabled={!ready} className="mt-4 min-h-12 w-full rounded-2xl bg-brand px-4 font-bold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-40">
            Agregar al pedido
          </button>
        ) : whatsapp && ready ? (
          <a
            href={`https://wa.me/${whatsapp}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand px-4 font-bold text-white shadow-lg shadow-brand/30 transition active:scale-95"
          >
            Pedir por WhatsApp
          </a>
        ) : (
          <p className="mt-4 text-xs text-muted">Elige al menos una bola para ver tu helado.</p>
        )}
        {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-emerald-600" : "text-cherry"}`} role="status">{msg.text}</p>}
      </aside>
    </div>
  );
}

/** Ilustración SVG que se arma con cada elección. */
function IceCreamArt({ shape, scoops, toppings }: { shape: BaseShape; scoops: string[]; toppings: string[] }) {
  const has = (k: string) => toppings.some((t) => t.toLowerCase().includes(k));
  const top = 112 - scoops.length * 26; // y del borde superior de la última bola
  return (
    <svg viewBox="0 0 160 200" className="h-48 w-40" role="img" aria-label="Vista previa del helado">
      <ellipse cx="80" cy="192" rx="44" ry="5" className="fill-black/10" />
      {/* Envase */}
      {shape === "cono" && (
        <g>
          <path d="M48 118 L80 188 L112 118 Z" fill="#D9A35B" stroke="#A8732F" strokeWidth="2" strokeLinejoin="round" />
          <path d="M56 128 L98 128 M62 142 L92 142 M68 156 L88 156 M60 120 L86 176 M76 120 L96 160 M92 120 L74 176" stroke="#A8732F" strokeWidth="1.5" opacity="0.6" />
        </g>
      )}
      {shape === "vaso" && (
        <path d="M44 116 H116 L106 186 H54 Z" fill="#FFFFFF" stroke="#7DCBE3" strokeWidth="3" strokeLinejoin="round" />
      )}
      {shape === "copa" && (
        <g>
          <path d="M38 112 H122 Q118 152 80 156 Q42 152 38 112 Z" fill="#E8F6FB" stroke="#7DCBE3" strokeWidth="3" />
          <rect x="76" y="156" width="8" height="24" fill="#7DCBE3" />
          <rect x="58" y="180" width="44" height="7" rx="3.5" fill="#7DCBE3" />
        </g>
      )}
      {/* Bolas: cada una cae sobre la anterior */}
      {scoops.map((color, i) => (
        <g key={`${i}-${color}`} className="animate-scoop">
          <circle cx="80" cy={100 - i * 26} r="30" fill={color} stroke="#00000022" strokeWidth="1.5" />
          <path d={`M54 ${108 - i * 26} q8 8 13 0 q8 8 13 0 q8 8 13 0 q8 8 13 0`} fill={color} stroke="#00000018" strokeWidth="1.5" />
          <ellipse cx="70" cy={88 - i * 26} rx="8" ry="5" fill="#FFFFFF" opacity="0.45" />
        </g>
      ))}
      {scoops.length > 0 && (
        <g>
          {has("chantilly") && <path d={`M62 ${top + 10} q18 -26 36 0 q-6 -4 -18 -2 q-12 -2 -18 2 Z`} fill="#FFFFFF" stroke="#E6D9C3" strokeWidth="1.5" className="animate-scoop" />}
          {has("salsa") && <path d={`M58 ${top + 18} q22 -10 44 0 l-2 14 q-3 6 -5 0 l-2 -6 q-4 10 -8 0 q-5 8 -9 -1 q-4 9 -8 0 Z`} fill="#4A2512" opacity="0.9" />}
          {has("chispas") &&
            [[66, 14], [78, 8], [92, 16], [72, 24], [88, 26], [60, 22]].map(([x, y], i) => (
              <rect key={i} x={x} y={top + y} width="6" height="2.5" rx="1.2" fill={["#BB1F34", "#FBD356", "#7DCBE3", "#61340E"][i % 4]} transform={`rotate(${i * 37} ${x + 3} ${top + y + 1})`} />
            ))}
          {has("frutos") && [[70, 12], [86, 10], [80, 20], [94, 22]].map(([x, y], i) => <circle key={i} cx={x} cy={top + y} r="2.8" fill="#B98A57" />)}
          {has("wafer") && <rect x="94" y={top - 18} width="10" height="34" rx="2" fill="#E9B872" stroke="#B9823F" strokeWidth="1.5" transform={`rotate(18 99 ${top})`} />}
        </g>
      )}
    </svg>
  );
}
