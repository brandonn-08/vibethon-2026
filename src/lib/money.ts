// Utilidades de dinero. Todo el cálculo se hace en centavos enteros.
// Este archivo NO importa nada del servidor: se usa también en el cliente (POS).

/** Redondeo "half up" de a*b/c para enteros no negativos, sin floats. */
export function mulDivRound(a: number, b: number, c: number): number {
  return Math.floor((a * b + Math.floor(c / 2)) / c);
}

export type CartLine = { unitPriceCents: number; quantity: number };

export type Discount =
  | { type: "none" }
  | { type: "percent"; value: number } // 0..100 (entero)
  | { type: "amount"; cents: number };

export type Totals = {
  subtotalCents: number;
  discountCents: number;
  taxableCents: number;
  ivaRateBp: number;
  ivaCents: number;
  totalCents: number;
};

/**
 * Calcula los totales de un pedido. Es la ÚNICA fórmula del sistema:
 * el POS la usa para mostrar y el servidor la vuelve a ejecutar con precios
 * de la base antes de guardar, así nunca difieren.
 *   subtotal = Σ precio × cantidad
 *   descuento = % del subtotal (redondeado) o monto fijo (máx. el subtotal)
 *   base imponible = subtotal − descuento
 *   IVA = base × tarifa (redondeado al centavo)
 *   total = base + IVA
 */
export function computeTotals(lines: CartLine[], discount: Discount, ivaRateBp: number): Totals {
  const subtotalCents = lines.reduce((s, l) => s + l.unitPriceCents * l.quantity, 0);
  let discountCents = 0;
  if (discount.type === "percent") {
    const pct = Math.min(100, Math.max(0, Math.trunc(discount.value)));
    discountCents = mulDivRound(subtotalCents, pct, 100);
  } else if (discount.type === "amount") {
    discountCents = Math.min(subtotalCents, Math.max(0, Math.trunc(discount.cents)));
  }
  const taxableCents = subtotalCents - discountCents;
  const ivaCents = mulDivRound(taxableCents, ivaRateBp, 10000);
  return {
    subtotalCents,
    discountCents,
    taxableCents,
    ivaRateBp,
    ivaCents,
    totalCents: taxableCents + ivaCents,
  };
}

/** Precio final para el público (con IVA) de una unidad. */
export function priceWithIva(priceCents: number, ivaRateBp: number): number {
  return priceCents + mulDivRound(priceCents, ivaRateBp, 10000);
}

const usd = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });

export function formatMoney(cents: number): string {
  return usd.format(cents / 100);
}

/** "12.5" | "12,50" -> 1250. Devuelve null si no es válido. */
export function parseMoneyToCents(input: string): number | null {
  const s = input.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [int, dec = ""] = s.split(".");
  return Number(int) * 100 + Number(dec.padEnd(2, "0"));
}

export function formatRate(bp: number): string {
  return `${(bp / 100).toLocaleString("es-EC", { maximumFractionDigits: 2 })} %`;
}

export function formatInvoiceNumber(n: number): string {
  return `001-001-${String(n).padStart(9, "0")}`;
}
