"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { type BuilderLine, IceCreamBuilder } from "@/components/ice-cream-builder";
import { ProductImage } from "@/components/product-image";
import type { PosProduct } from "@/lib/catalog";
import {
  computeTotals,
  type Discount,
  formatInvoiceNumber,
  formatMoney,
  formatRate,
  parseMoneyToCents,
} from "@/lib/money";
import { LOYALTY_EVERY, rewardCentsFor } from "@/lib/loyalty-rules";
import type { CustomerInput, PaymentInput } from "@/lib/sales";
import type { PublicCreation } from "@/lib/creation-rules";
import { loadCreationAction, cancelSaleAction, loyaltyLookupAction, payAction, startSaleAction } from "./actions";

type Loyalty = NonNullable<Awaited<ReturnType<typeof loyaltyLookupAction>>> & { idNumber: string };

type Line = { product: PosProduct; quantity: number };
type Attempt = { method: string; ok: boolean; message: string };

const ID_TYPES = [
  { id: "consumidor_final", label: "Consumidor final" },
  { id: "cedula", label: "Cédula" },
  { id: "ruc", label: "RUC" },
  { id: "pasaporte", label: "Pasaporte" },
] as const;

/** Clienta ficticia de la demo con compras y un premio disponible (`npm run db:demo-loyalty`). */
const DEMO_ID = "1002003004";

/** Compara nombres o correos sin importar mayúsculas ni espacios. */
const sameText = (a: string | undefined | null, b: string | undefined | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** Venta pendiente: el total lo calcula el SERVIDOR con los precios e IVA vigentes. */
type PendingSale = { id: number; totalCents: number; shownCents: number };

export function PosClient({
  products,
  categories,
  ivaRateBp,
}: {
  products: PosProduct[];
  categories: { id: number; name: string }[];
  ivaRateBp: number;
}) {
  const [cat, setCat] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Line[]>([]);
  const [bump, setBump] = useState<number | null>(null);
  const [discountType, setDiscountType] = useState<Discount["type"]>("none");
  const [discountValue, setDiscountValue] = useState("");
  const [customer, setCustomer] = useState<CustomerInput>({ idType: "consumidor_final" });
  const [error, setError] = useState<string | null>(null);
  const [sale, setSale] = useState<PendingSale | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [creation, setCreation] = useState<Pick<PublicCreation, "code" | "name" | "lines"> | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [loading, lookup] = useTransition();
  const recoverTrigger = useRef<HTMLButtonElement>(null);
  const builderTrigger = useRef<HTMLButtonElement>(null);
  const checkoutTrigger = useRef<HTMLButtonElement>(null);
  const cartTrigger = useRef<HTMLButtonElement>(null);
  const productSearch = useRef<HTMLInputElement>(null);
  const [loyalty, setLoyalty] = useState<Loyalty | null>(null);
  const [redeem, setRedeem] = useState(false);
  /** Datos registrados del último cliente conocido que se consultó (para no arrastrarlos a otra cédula). */
  const [known, setKnown] = useState<{ idNumber: string; name: string; email: string } | null>(null);

  // Programa de puntos: al escribir una identificación completa, consulta sus compras.
  const idNumber = customer.idType === "consumidor_final" ? "" : (customer.idNumber ?? "").trim();
  const idComplete =
    (customer.idType === "cedula" && /^\d{10}$/.test(idNumber)) ||
    (customer.idType === "ruc" && /^\d{13}$/.test(idNumber)) ||
    (customer.idType === "pasaporte" && /^[A-Za-z0-9]{5,20}$/.test(idNumber));
  useEffect(() => {
    if (!idComplete) return;
    let alive = true;
    const t = setTimeout(async () => {
      const res = await loyaltyLookupAction(idNumber);
      if (!alive || !res) return;
      setLoyalty({ ...res, idNumber });
      // Cliente conocido: completa sus datos si el cajero aún no los escribió.
      // La respuesta solo se aplica si sigue escrita LA MISMA identificación.
      if (res.customer) {
        const registered = { idNumber, name: res.customer.name, email: res.customer.email ?? "" };
        setKnown(registered);
        setCustomer((c) =>
          c.idNumber?.trim() === idNumber && !c.name?.trim()
            ? { ...c, name: registered.name, email: c.email?.trim() ? c.email : registered.email }
            : c,
        );
      }
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [idComplete, idNumber]);
  const loyaltyNow = idComplete && loyalty?.idNumber === idNumber ? loyalty : null;
  const [pending, startTransition] = useTransition();

  /**
   * Al cambiar la identificación, el nombre y el correo del cliente anterior se limpian:
   * nunca deben pasar a otra cédula (el comprobante saldría a nombre de otra persona).
   */
  function changeIdNumber(value: string) {
    setRedeem(false);
    const leaving = known && value.trim() !== known.idNumber ? known : null;
    if (leaving) setKnown(null);
    setCustomer({
      ...customer,
      idNumber: value,
      name: leaving && sameText(customer.name, leaving.name) ? "" : customer.name,
      email: leaving && leaving.email && sameText(customer.email, leaving.email) ? "" : customer.email,
    });
  }

  function changeIdType(idType: CustomerInput["idType"]) {
    setCustomer({ idType });
    setKnown(null);
    setRedeem(false);
  }

  function fillDemoCustomer() {
    setCustomer({ idType: "cedula", idNumber: DEMO_ID });
    setKnown(null);
    setRedeem(false);
  }

  // El carrito siempre usa el precio ACTUAL que llega del servidor.
  const priceOf = (id: number) => products.find((p) => p.id === id);
  const lines = cart
    .map((l) => ({ ...l, product: priceOf(l.product.id) ?? l.product }))
    .filter((l) => l.quantity > 0);

  const discount: Discount = useMemo(() => {
    if (discountType === "percent") return { type: "percent", value: Number(discountValue) || 0 };
    if (discountType === "amount") return { type: "amount", cents: parseMoneyToCents(discountValue || "0") ?? 0 };
    return { type: "none" };
  }, [discountType, discountValue]);

  // Helado gratis: descuento por UNA unidad del helado más caro (misma regla que el servidor).
  const rewardCents =
    redeem && loyaltyNow && loyaltyNow.available > 0
      ? rewardCentsFor(lines.map((l) => ({ unitPriceCents: l.product.priceCents, kind: l.product.categoryKind })))
      : 0;
  const appliedDiscount: Discount = rewardCents > 0 ? { type: "amount", cents: rewardCents } : discount;
  const totals = computeTotals(
    lines.map((l) => ({ unitPriceCents: l.product.priceCents, quantity: l.quantity })),
    appliedDiscount,
    ivaRateBp,
  );
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);

  const visible = products.filter(
    (p) =>
      (cat === "all" || p.categoryId === cat) &&
      (!query || p.name.toLowerCase().includes(query.toLowerCase())),
  );

  function add(p: PosProduct) {
    setError(null);
    const inCart = cart.find((l) => l.product.id === p.id)?.quantity ?? 0;
    if (p.available !== null && inCart + 1 > p.available) {
      setError(`No hay stock suficiente para otra unidad de ${p.name}.`);
      return;
    }
    setCart((c) =>
      c.some((l) => l.product.id === p.id)
        ? c.map((l) => (l.product.id === p.id ? { ...l, quantity: l.quantity + 1 } : l))
        : [...c, { product: p, quantity: 1 }],
    );
    setBump(p.id);
    setTimeout(() => setBump(null), 350);
  }

  /** Constructor de helado: agrega varias líneas a la vez, validando stock de cada una. */
  function addMany(newLines: BuilderLine[], replacing = false): string | null {
    const current = replacing ? cart.map(line => ({
      ...line,
      quantity: line.quantity - (creation?.lines.find(item => item.productId === line.product.id)?.quantity ?? 0),
    })).filter(line => line.quantity > 0) : cart;
    for (const nl of newLines) {
      const p = priceOf(nl.productId);
      if (!p) return "Uno de los productos ya no está disponible.";
      const inCart = current.find((l) => l.product.id === p.id)?.quantity ?? 0;
      if (p.available !== null && inCart + nl.quantity > p.available) {
        return `No hay stock suficiente de ${p.name} (quedan ${Math.max(0, p.available - inCart)}).`;
      }
    }
    setCart((c) => {
      let next = replacing ? current : c;
      for (const nl of newLines) {
        const p = priceOf(nl.productId)!;
        next = next.some((l) => l.product.id === p.id)
          ? next.map((l) => (l.product.id === p.id ? { ...l, quantity: l.quantity + nl.quantity } : l))
          : [...next, { product: p, quantity: nl.quantity }];
      }
      return next;
    });
    setError(null);
    return null;
  }

  function closeRecovery() {
    setRecovering(false);
    requestAnimationFrame(() => recoverTrigger.current?.focus());
  }

  function recover(data: FormData) {
    setLookupError("");
    lookup(async () => {
      try {
        const res = await loadCreationAction(String(data.get("code") ?? ""));
        if (!res.ok) return setLookupError(res.message);
        const issue = addMany(res.creation.lines, true);
        if (issue) return setLookupError(issue);
        setCreation(res.creation);
        closeRecovery();
        if (window.innerWidth < 768) setCartOpen(true);
      } catch {
        setLookupError("No pudimos consultar el código. Inténtalo de nuevo.");
      }
    });
  }

  function setQty(id: number, q: number) {
    if (creation?.lines.some(line => line.productId === id && line.quantity > q)) setCreation(null);
    const p = priceOf(id);
    if (p && p.available !== null && q > p.available) {
      setError(`Solo hay stock para ${p.available} unidad(es) de ${p.name}.`);
      return;
    }
    setCart((c) => c.map((l) => (l.product.id === id ? { ...l, quantity: Math.max(0, q) } : l)).filter((l) => l.quantity > 0));
  }

  function reset() {
    setCreation(null);
    setCart([]);
    setDiscountType("none");
    setDiscountValue("");
    setCustomer({ idType: "consumidor_final" });
    setLoyalty(null);
    setKnown(null);
    setRedeem(false);
    setSale(null);
    setError(null);
  }

  function checkout() {
    setError(null);
    const shownCents = totals.totalCents;
    startTransition(async () => {
      const res = await startSaleAction({
        creationCode: creation?.code,
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity })),
        discount: rewardCents > 0 ? { type: "none" } : discount,
        customer,
        redeemReward: rewardCents > 0,
        expectedTotalCents: shownCents,
      });
      if (res.ok) {
        // El cobro usa SIEMPRE el total del servidor; si difiere del que se veía, el diálogo lo avisa.
        setSale({ id: res.saleId, totalCents: res.totalCents, shownCents });
        setCartOpen(false);
      } else setError(res.message);
    });
  }

  function closeBuilder() {
    setBuilderOpen(false);
    requestAnimationFrame(() => builderTrigger.current?.focus());
  }

  return (
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(19rem,42%)] xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-6">
      {/* ─────────── Catálogo ─────────── */}
      <section aria-label="Productos" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Punto de venta</h1>
            <button
              type="button"
              ref={builderTrigger}
              onClick={() => setBuilderOpen(true)}
              className="min-h-12 rounded-full bg-brand-3 px-4 text-sm font-bold text-brand-2 shadow-md transition motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-95"
            >
              🍦 Arma tu helado
            </button>
            <button ref={recoverTrigger} type="button" onClick={() => { setLookupError(""); setRecovering(true); }}
              className="min-h-12 rounded-full border border-brand bg-surface px-4 text-sm font-bold text-brand dark:text-brand-3">
              🎟️ {creation ? "Cambiar creación" : "Recuperar creación"}
            </button>
          </div>
          <label className="relative w-full lg:max-w-72">
            <span className="sr-only">Buscar producto</span>
            <svg viewBox="0 0 24 24" className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar producto…"
              ref={productSearch}
              className="min-h-12 w-full rounded-xl border border-border bg-surface py-2.5 pr-3 pl-9 focus:border-brand"
            />
          </label>
        </div>

        <p className="mt-2 text-xs text-muted">
          Precios sin IVA · el {formatRate(ivaRateBp)} se suma al cobrar
        </p>
        <div className="relative -mx-1 mt-2">
          <div className="flex snap-x gap-2 overflow-x-auto overscroll-x-contain pl-1 pr-8 pt-1.5 pb-2 [scrollbar-width:none]" role="group" aria-label="Categorías">
            {[{ id: "all" as const, name: "Todo" }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={cat === c.id}
                onClick={() => setCat(c.id)}
                className={`min-h-12 shrink-0 snap-start rounded-full px-4 py-2 text-sm font-medium motion-safe:transition motion-safe:active:scale-95 ${cat === c.id ? "bg-brand text-white shadow-md shadow-brand/30" : "border border-border bg-surface hover:border-brand hover:text-brand"}`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent" />
        </div>

        {visible.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-surface-2 p-10 text-center text-muted">No hay productos que coincidan.</p>
        ) : (
          // pb-24: en celular el botón flotante del pedido no tapa la última fila de productos.
          <ul className="mt-3 grid grid-cols-2 gap-3 pb-24 sm:grid-cols-3 md:grid-cols-2 md:pb-0 xl:grid-cols-3 2xl:grid-cols-4">
            {visible.map((p) => {
              const out = p.available !== null && p.available <= 0;
              const qty = cart.find((l) => l.product.id === p.id)?.quantity ?? 0;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => add(p)}
                    disabled={out}
                    className={`group relative flex h-full min-h-12 w-full flex-col overflow-hidden rounded-2xl border bg-surface text-left motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${qty ? "border-brand ring-2 ring-brand/30" : "border-border hover:shadow-lg"} ${bump === p.id ? "motion-safe:scale-[0.98]" : ""}`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <div aria-hidden className="absolute inset-0">
                        <ProductImage src={p.imageUrl} alt={p.name} category={p.categoryName} className="motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:scale-105" />
                      </div>
                      {qty > 0 && (
                        <span className={`absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-brand text-sm font-bold text-white shadow-lg ${bump === p.id ? "animate-pop motion-reduce:animate-none" : ""}`}>
                          <span className="sr-only">En el pedido </span>{qty}
                        </span>
                      )}
                      {out && <span className="absolute inset-x-0 bottom-0 bg-black/70 py-1 text-center text-xs font-semibold text-white">Agotado</span>}
                      {!out && p.available !== null && p.available <= 5 && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-brand-3 px-2 py-0.5 text-[11px] font-semibold text-brand-2">Quedan {p.available}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <span className="line-clamp-2 text-sm leading-snug font-semibold">{!out && <span className="sr-only">Agregar </span>}{p.name}</span>
                      <span className="mt-auto pt-1 text-base font-bold text-brand dark:text-brand-3 tabular-nums">
                        {formatMoney(p.priceCents)}
                        <span className="ml-1 text-[11px] font-medium text-muted">+ IVA</span>
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {recovering && (
        <dialog ref={showModal} className={modalClass} aria-labelledby="recover-title"
          onCancel={event => { event.preventDefault(); if (!loading) closeRecovery(); }}>
          <form className="w-full space-y-4 rounded-3xl bg-surface p-5 shadow-xl sm:max-w-md"
            onSubmit={event => { event.preventDefault(); recover(new FormData(event.currentTarget)); }}>
            <h2 id="recover-title" className="text-xl font-bold">{creation ? "Cambiar creación" : "Recuperar creación"}</h2>
            {creation && <p className="text-sm">Se reemplazarán los ingredientes de {creation.code}. Los demás productos se conservan.</p>}
            <label className="block text-sm">Escribe el código o pega el enlace
              <input name="code" required data-modal-focus autoComplete="off" autoCapitalize="characters" readOnly={loading}
                className="mt-2 min-h-14 w-full rounded-xl border border-border bg-background px-3 text-center text-2xl font-bold uppercase tracking-widest" placeholder="ROS-7K2M" />
            </label>
            {lookupError && <p role="alert" className="text-sm font-semibold text-brand dark:text-brand-3">{lookupError}</p>}
            <div className="flex gap-2">
              <button type="button" disabled={loading} onClick={closeRecovery} className="min-h-12 rounded-xl border border-border px-4">Cancelar</button>
              <button type="submit" disabled={loading} className="min-h-12 flex-1 rounded-xl bg-brand px-3 font-bold text-white">{loading ? "Buscando…" : "Cargar helado"}</button>
            </div>
          </form>
        </dialog>
      )}

      {builderOpen && (
        <dialog ref={showModal} className={modalClass} aria-labelledby="builder-title" onCancel={(event) => { event.preventDefault(); closeBuilder(); }}>
          <div className="animate-fade-up max-h-[95dvh] w-full max-w-3xl overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-3xl bg-background p-4 shadow-2xl sm:rounded-3xl sm:p-5 dark:[&_.text-brand]:text-brand-3 dark:[&_.text-cherry]:text-brand-3">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="builder-title" className="text-xl font-bold">🍦 Arma tu helado</h2>
              <button type="button" data-modal-focus onClick={closeBuilder} className="min-h-11 rounded-xl border border-border px-4 text-sm">Cerrar</button>
            </div>
            <IceCreamBuilder
              products={products.map((p) => ({ id: p.id, name: p.name, priceCents: p.priceCents, available: p.available, kind: p.categoryKind }))}
              ivaRateBp={ivaRateBp}
              onAdd={(newLines) => addMany(newLines)}
            />
          </div>
        </dialog>
      )}

      {/* Botón flotante del carrito en celular */}
      <button
        type="button"
        ref={cartTrigger}
        onClick={() => setCartOpen(true)}
        className="fixed right-4 bottom-4 z-20 flex min-h-12 items-center gap-3 rounded-full bg-brand px-5 py-3 font-semibold text-white shadow-xl shadow-brand/40 md:hidden"
      >
        <span aria-hidden>🛒</span>
        <span><span className="sr-only">Abrir pedido </span>{itemCount} · {formatMoney(totals.totalCents)}</span>
      </button>

      {/* ─────────── Pedido ─────────── */}
      <aside
        aria-label="Pedido actual"
        className={`fixed inset-0 z-40 flex min-w-0 flex-col bg-background motion-safe:transition-transform motion-safe:duration-300 md:visible md:sticky md:inset-auto md:top-20 md:z-10 md:h-[calc(100dvh-6rem)] md:translate-y-0 md:rounded-3xl md:border md:border-border md:bg-surface md:shadow-xl md:shadow-brand/5 lg:top-8 lg:h-[calc(100dvh-4rem)] ${cartOpen ? "visible translate-y-0" : "invisible translate-y-full"}`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2">
          <h2 className="text-lg font-bold">Pedido <span className="text-sm font-normal text-muted">({itemCount} {itemCount === 1 ? "ítem" : "ítems"})</span></h2>
          <div className="flex items-center gap-2">
            {lines.length > 0 && (
              <button type="button" onClick={reset} className="min-h-12 px-2 text-sm text-muted hover:text-brand">Vaciar</button>
            )}
            <button type="button" onClick={() => setCartOpen(false)} className="min-h-12 rounded-lg border border-border px-3 py-1 text-sm md:hidden">Cerrar</button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain">
          {creation && (
            <div className="mx-3 mt-2 flex items-center justify-between rounded-xl bg-brand-3 px-3 text-sm font-bold text-brand-2">
              <span>🎟️ {creation.code} · {creation.name}</span>
              <button type="button" aria-label="Desvincular creación" className="size-11 shrink-0" onClick={() => setCreation(null)}>✕</button>
            </div>
          )}
          <div className="flex-1 p-3 sm:p-4">
            {lines.length === 0 ? (
              <div className="grid h-full min-h-32 place-items-center text-center text-muted">
                <div>
                  <p className="text-5xl">🍨</p>
                  <p className="mt-2 text-sm">Toca un producto para agregarlo al pedido.</p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {lines.map((l) => (
                  <li key={l.product.id} className="animate-fade-up grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-xl bg-surface-2 p-2">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg">
                      <ProductImage src={l.product.imageUrl} alt="" category={l.product.categoryName} />
                    </div>
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium">{l.product.name}</p>
                      <p className="text-xs text-muted tabular-nums">{formatMoney(l.product.priceCents)} c/u</p>
                    </div>
                    <span className="text-right text-sm font-semibold tabular-nums">{formatMoney(l.product.priceCents * l.quantity)}</span>
                    <div className="col-start-2 col-end-4 flex items-center justify-end gap-1">
                      <button type="button" aria-label={`Quitar una unidad de ${l.product.name}`} onClick={() => setQty(l.product.id, l.quantity - 1)} className="grid size-12 place-items-center rounded-lg border border-border bg-surface font-bold motion-safe:active:scale-90">−</button>
                      <span className="w-7 text-center font-semibold tabular-nums" aria-live="polite">{l.quantity}</span>
                      <button type="button" aria-label={`Agregar una unidad de ${l.product.name}`} onClick={() => setQty(l.product.id, l.quantity + 1)} className="grid size-12 place-items-center rounded-lg border border-border bg-surface font-bold motion-safe:active:scale-90">+</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="shrink-0 space-y-3 border-t border-border p-4">
            {/* Descuento */}
            <div className="flex items-center gap-2">
              <label htmlFor="disc-type" className="w-20 shrink-0 text-sm text-muted">Descuento</label>
              <select
                id="disc-type"
                value={discountType}
                disabled={rewardCents > 0}
                title={rewardCents > 0 ? "El helado gratis no se combina con otro descuento" : undefined}
                onChange={(e) => { setDiscountType(e.target.value as Discount["type"]); setDiscountValue(""); }}
                className="min-h-11 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
              >
                <option value="none">Ninguno</option>
                <option value="percent">%</option>
                <option value="amount">$ monto</option>
              </select>
              {discountType !== "none" && (
                <input
                  aria-label={discountType === "percent" ? "Porcentaje de descuento" : "Monto de descuento"}
                  inputMode="decimal"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === "percent" ? "10" : "1.50"}
                  className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
                />
              )}
            </div>

            {/* Cliente */}
            <div className="flex items-center gap-2">
              <label htmlFor="id-type" className="w-20 shrink-0 text-sm text-muted">Cliente</label>
              <select
                id="id-type"
                value={customer.idType}
                onChange={(e) => changeIdType(e.target.value as CustomerInput["idType"])}
                className="min-h-11 w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-sm"
              >
                {ID_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>
            {customer.idType !== "consumidor_final" && (
              <div className="grid grid-cols-2 gap-2">
                <input aria-label="Número de identificación" placeholder={customer.idType === "ruc" ? "RUC (13 dígitos)" : customer.idType === "cedula" ? "Cédula (10 dígitos)" : "Pasaporte"} inputMode={customer.idType === "pasaporte" ? "text" : "numeric"} value={customer.idNumber ?? ""} onChange={(e) => changeIdNumber(e.target.value)} className="min-w-0 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
                <input aria-label="Nombre del cliente" placeholder="Nombre / Razón social" value={customer.name ?? ""} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} className="min-w-0 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
                <input aria-label="Correo del cliente" placeholder="Correo (opcional)" type="email" value={customer.email ?? ""} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} className="col-span-2 min-w-0 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm" />
                <p className="col-span-2 rounded-lg bg-surface-2 px-2 py-1.5 text-xs text-muted">
                  🧪 Entorno de demostración: usa únicamente datos ficticios.{" "}
                  {customer.idNumber?.trim() !== DEMO_ID && (
                    <button type="button" onClick={fillDemoCustomer} className="min-h-6 font-semibold text-brand underline-offset-2 hover:underline dark:text-brand-3">
                      Probar con la cédula demo {DEMO_ID}
                    </button>
                  )}
                </p>
              </div>
            )}

            {/* Programa de puntos */}
            {loyaltyNow && (
              <div className="animate-fade-up rounded-xl border border-brand-3 bg-brand-3/15 p-3 text-sm" aria-live="polite">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {loyaltyNow.customer ? "⭐ Cliente frecuente" : "⭐ Cliente nuevo"}
                  </p>
                  <p className="text-xs text-muted tabular-nums">{loyaltyNow.purchases} compra{loyaltyNow.purchases === 1 ? "" : "s"}</p>
                </div>
                {loyaltyNow.customer && customer.name?.trim() && !sameText(customer.name, loyaltyNow.customer.name) && (
                  <p className="mt-2 rounded-lg bg-surface px-3 py-2 text-xs">
                    Esta identificación está registrada como <strong>{loyaltyNow.customer.name}</strong>. Si cobras así, se actualizará su nombre.{" "}
                    <button
                      type="button"
                      onClick={() => setCustomer({ ...customer, name: loyaltyNow.customer!.name, email: loyaltyNow.customer!.email ?? customer.email })}
                      className="min-h-6 font-semibold text-brand underline-offset-2 hover:underline dark:text-brand-3"
                    >
                      Usar el nombre registrado
                    </button>
                  </p>
                )}
                <div className="mt-2 flex gap-1" role="img" aria-label={`${loyaltyNow.progress} de ${LOYALTY_EVERY} compras hacia el próximo helado gratis`}>
                  {Array.from({ length: LOYALTY_EVERY }, (_, i) => (
                    <span key={i} className={`h-2 flex-1 rounded-full ${i < loyaltyNow.progress || (loyaltyNow.available > 0 && loyaltyNow.progress === 0) ? "bg-brand" : "bg-border"}`} />
                  ))}
                </div>
                {loyaltyNow.available > 0 ? (
                  <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-surface px-3 font-semibold">
                    <input type="checkbox" checked={redeem} onChange={(e) => setRedeem(e.target.checked)} className="size-5 accent-brand" />
                    🎁 Canjear helado gratis ({loyaltyNow.available} disponible{loyaltyNow.available === 1 ? "" : "s"})
                  </label>
                ) : (
                  <p className="mt-1 text-xs text-muted">
                    Faltan {LOYALTY_EVERY - loyaltyNow.progress} compra{LOYALTY_EVERY - loyaltyNow.progress === 1 ? "" : "s"} para un helado gratis.
                  </p>
                )}
                {redeem && loyaltyNow.available > 0 && rewardCents === 0 && (
                  <p className="mt-1 text-xs text-cherry dark:text-brand-3">Agrega una copa, cono o bola para canjear el premio.</p>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Totales y cobro: fijos al pie del panel para que se vean también en pantallas bajas (laptops al 125 %) */}
        <div className="shrink-0 space-y-3 border-t border-border p-4">
            <dl className="space-y-1 rounded-xl bg-surface-2 p-3 text-sm tabular-nums">
              <Row label="Subtotal" value={formatMoney(totals.subtotalCents)} />
              {totals.discountCents > 0 && (
                <Row label={rewardCents > 0 ? "🎁 Helado gratis" : "Descuento"} value={`− ${formatMoney(totals.discountCents)}`} />
              )}
              <Row label="Base imponible" value={formatMoney(totals.taxableCents)} />
              <Row label={`IVA ${formatRate(ivaRateBp)}`} value={formatMoney(totals.ivaCents)} />
              <div className="flex items-center justify-between border-t border-border pt-2 text-xl font-bold">
                <dt>Total</dt>
                <dd className="text-brand dark:text-brand-3">{formatMoney(totals.totalCents)}</dd>
              </div>
            </dl>

            {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

            <button
              type="button"
              ref={checkoutTrigger}
              onClick={checkout}
              disabled={lines.length === 0 || pending}
              className="w-full rounded-2xl bg-brand py-4 text-lg font-bold text-white shadow-lg shadow-brand/30 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            >
              {pending ? "Preparando cobro…" : `Cobrar ${formatMoney(totals.totalCents)}`}
            </button>
        </div>
      </aside>

      {sale !== null && (
        <PaymentDialog
          saleId={sale.id}
          totalCents={sale.totalCents}
          previousCents={sale.shownCents !== sale.totalCents ? sale.shownCents : undefined}
          onClose={async (paid) => {
            if (!paid) await cancelSaleAction(sale.id);
            if (paid) reset();
            else setSale(null);
            requestAnimationFrame(() => {
              checkoutTrigger.current?.focus();
              if (document.activeElement === checkoutTrigger.current) return;
              cartTrigger.current?.focus();
              if (document.activeElement !== cartTrigger.current) productSearch.current?.focus();
            });
          }}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// ───────────────────────── Cobro ─────────────────────────

const METHODS = [
  { id: "efectivo", label: "Efectivo", icon: "💵" },
  { id: "tarjeta", label: "Tarjeta", icon: "💳" },
  { id: "transferencia", label: "Transferencia", icon: "🏦" },
] as const;

const modalClass = "fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none place-items-end bg-transparent text-foreground open:grid backdrop:bg-black/50 backdrop:backdrop-blur-sm sm:place-items-center sm:p-4";

function showModal(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  dialog.querySelector<HTMLElement>("[data-modal-focus]")?.focus();
  return () => dialog.close();
}

function TrackingQR({ token }: { token: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const url = new URL("/pedido/" + token, window.location.origin);
    import("qrcode").then(qr => {
      if (canvas.current) return qr.toCanvas(canvas.current, url.href, { width: 168, margin: 4 });
    }).catch(() => setFailed(true));
  }, [token]);
  return (
    <div className="mt-3 text-sm">
      {failed ? <p>El QR de seguimiento está disponible en la factura.</p> : <>
        <canvas ref={canvas} className="mx-auto" aria-label="QR de seguimiento" role="img" />
        <p>El cliente puede escanearlo para seguir su pedido</p>
      </>}
    </div>
  );
}

function PaymentDialog({
  saleId,
  totalCents,
  previousCents,
  onClose,
}: {
  saleId: number;
  /** Total calculado por el servidor: es el que se cobra y sale en la factura. */
  totalCents: number;
  /** Total que veía el cajero, si un precio o el IVA cambió con la caja abierta. */
  previousCents?: number;
  onClose: (paid: boolean) => void;
}) {
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("efectivo");
  const [received, setReceived] = useState("");
  const [last4, setLast4] = useState("");
  const [brand, setBrand] = useState("Visa");
  const [reference, setReference] = useState("");
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [done, setDone] = useState<{ trackToken: string; invoiceId: number; invoiceNumber: number; changeCents?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const receivedCents = parseMoneyToCents(received || "0") ?? 0;
  const change = receivedCents - totalCents;
  const quick = [...new Set([totalCents, Math.ceil(totalCents / 100) * 100, 500, 1000, 2000].filter((v) => v >= totalCents))].slice(0, 4);

  function pay() {
    setError(null);
    let payment: PaymentInput;
    if (method === "efectivo") {
      const c = parseMoneyToCents(received);
      if (c === null) return setError("Ingresa el monto recibido (ej. 10.00).");
      payment = { method, receivedCents: c };
    } else if (method === "tarjeta") payment = { method, cardLast4: last4, cardBrand: brand };
    else payment = { method, reference };

    startTransition(async () => {
      const res = await payAction(saleId, payment);
      const label = METHODS.find((m) => m.id === method)!.label;
      setAttempts((a) => [...a, { method: label, ok: res.ok, message: res.message }]);
      if (res.ok) setDone({ trackToken: res.trackToken, invoiceId: res.invoiceId, invoiceNumber: res.invoiceNumber, changeCents: res.changeCents });
    });
  }

  return (
    <dialog ref={showModal} className={modalClass} aria-labelledby="pay-title" onCancel={(event) => { event.preventDefault(); if (!pending) onClose(done !== null); }}>
      <div className="animate-fade-up max-h-[95dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-surface p-4 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6">
        {done ? (
          <div className="text-center">
            <div className="mx-auto grid size-20 place-items-center rounded-full bg-emerald-500/15 text-4xl animate-pop">✅</div>
            <h2 id="pay-title" className="mt-4 text-2xl font-bold">¡Venta cobrada!</h2>
            <p className="mt-1 text-muted">Factura N.º {formatInvoiceNumber(done.invoiceNumber)}</p>
            {done.changeCents !== undefined && done.changeCents > 0 && (
              <p className="mt-4 rounded-2xl bg-brand-3/40 p-4 text-lg">
                Vuelto: <strong className="text-2xl tabular-nums">{formatMoney(done.changeCents)}</strong>
              </p>
            )}
            <TrackingQR token={done.trackToken} />
            <div className="mt-6 grid gap-2">
              <Link href={`/panel/facturas/${done.invoiceId}?imprimir=1`} className="rounded-xl border border-border py-3 font-semibold hover:border-brand hover:text-brand">
                🧾 Ver e imprimir factura
              </Link>
              <button type="button" autoFocus onClick={() => onClose(true)} className="rounded-xl bg-brand py-3 font-bold text-white shadow-lg shadow-brand/30">
                Nueva venta
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 id="pay-title" className="text-xl font-bold">Cobrar venta #{saleId}</h2>
                <p className="text-3xl font-bold text-brand dark:text-brand-3 tabular-nums">{formatMoney(totalCents)}</p>
              </div>
              <button type="button" onClick={() => onClose(false)} className="min-h-11 rounded-lg px-3 py-1 text-sm text-muted hover:text-red-500" disabled={pending}>
                Cancelar
              </button>
            </div>

            {previousCents !== undefined && (
              <p role="alert" className="mt-3 rounded-xl border border-brand-3 bg-brand-3/25 p-3 text-sm">
                ⚠️ Un precio o el IVA cambió mientras la caja estaba abierta. El total pasó de{" "}
                <span className="line-through tabular-nums">{formatMoney(previousCents)}</span> a{" "}
                <strong className="tabular-nums">{formatMoney(totalCents)}</strong>. Confírmalo con el cliente antes de cobrar.
              </p>
            )}

            <div className="mt-5 grid grid-cols-3 gap-2" role="group" aria-label="Forma de pago">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={method === m.id}
                  onClick={() => { setMethod(m.id); setError(null); }}
                  className={`rounded-xl border py-3 text-sm font-semibold transition active:scale-95 ${method === m.id ? "border-brand bg-brand/10 text-brand dark:text-brand-3" : "border-border"}`}
                >
                  <span className="block text-2xl">{m.icon}</span>
                  {m.label}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-3">
              {method === "efectivo" && (
                <>
                  <label className="block text-sm font-medium" htmlFor="received">Monto recibido</label>
                  <input id="received" inputMode="decimal" data-modal-focus value={received} onChange={(e) => setReceived(e.target.value)} placeholder="0.00" className="w-full rounded-xl border border-border bg-background px-4 py-3 text-2xl font-bold tabular-nums focus:border-brand" />
                  <div className="flex flex-wrap gap-2">
                    {quick.map((v) => (
                      <button key={v} type="button" onClick={() => { setReceived((v / 100).toFixed(2)); (document.activeElement as HTMLElement | null)?.blur(); }} className="min-h-11 rounded-lg border border-border px-3 py-1.5 text-sm font-medium tabular-nums hover:border-brand hover:text-brand">
                        {v === totalCents ? "Exacto" : formatMoney(v)}
                      </button>
                    ))}
                  </div>
                  <p className={`rounded-xl p-3 text-center font-semibold tabular-nums ${received === "" ? "bg-surface-2 text-muted" : change >= 0 ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-600"}`}>
                    {received === "" ? "Ingresa el monto para calcular el vuelto" : change >= 0 ? `Vuelto: ${formatMoney(change)}` : `Faltan ${formatMoney(-change)}`}
                  </p>
                </>
              )}
              {method === "tarjeta" && (
                <>
                  <p className="rounded-xl bg-surface-2 p-3 text-xs text-muted">
                    Simulación: no se ingresan datos reales. Usa los últimos 4 dígitos de una tarjeta de prueba.
                    <br />Terminada en <strong>0000</strong> → fondos insuficientes · <strong>1111</strong> → bloqueada · otra → aprobada.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[["4242", "✓ Aprobada"], ["0000", "✗ Sin fondos"], ["1111", "✗ Bloqueada"]].map(([d, l]) => (
                      <button key={d} type="button" onClick={() => setLast4(d)} className="min-h-11 rounded-lg border border-border px-3 py-1.5 text-sm hover:border-brand hover:text-brand">
                        •••• {d} <span className="text-muted">{l}</span>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <input aria-label="Últimos 4 dígitos" inputMode="numeric" maxLength={4} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))} placeholder="Últimos 4 dígitos" className="min-w-0 rounded-xl border border-border bg-background px-4 py-3 text-lg tracking-[0.3em] tabular-nums outline-none focus:border-brand" />
                    <select aria-label="Marca" value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-xl border border-border bg-background px-3">
                      <option>Visa</option><option>Mastercard</option><option>Diners</option>
                    </select>
                  </div>
                </>
              )}
              {method === "transferencia" && (
                <>
                  <label className="block text-sm font-medium" htmlFor="ref">Número de referencia</label>
                  <div className="flex gap-2">
                    <input id="ref" value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="Ej. TRX123456" className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 font-mono outline-none focus:border-brand" />
                  <button type="button" onClick={() => setReference(`TRX${Date.now().toString().slice(-8)}`)} className="min-h-11 shrink-0 rounded-xl border border-border px-3 text-sm hover:border-brand hover:underline">
                      Generar
                    </button>
                  </div>
                  <p className="text-xs text-muted">Simulación: una referencia ya usada en otro pago se rechaza.</p>
                </>
              )}
            </div>

            {error && <p role="alert" className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-400">{error}</p>}

            {attempts.length > 0 && (
              <ul className="mt-4 space-y-1" aria-live="polite" aria-label="Intentos de pago">
                {attempts.map((a, i) => (
                  <li key={i} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${a.ok ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-red-500/10 text-red-600 dark:text-red-400"}`}>
                    <span>{a.ok ? "✓" : "✗"}</span>
                    <span className="font-medium">{a.method}:</span> {a.message}
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={pay}
              disabled={pending}
              className="mt-5 w-full rounded-2xl bg-brand py-4 text-lg font-bold text-white shadow-lg shadow-brand/30 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? "Procesando pago…" : attempts.some((a) => !a.ok) ? "Reintentar pago" : "Confirmar pago"}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
