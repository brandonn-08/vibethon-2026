import "server-only";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db, invoices, saleItems, sales, supplies } from "@/db";

// Ecuador continental: UTC-5 todo el año (sin horario de verano).
const EC_OFFSET_MS = 5 * 3600 * 1000;

/** Inicio del día (00:00 hora de Ecuador) hace `daysAgo` días, como Date UTC. */
export function startOfDayEc(daysAgo = 0): Date {
  const ec = new Date(Date.now() - EC_OFFSET_MS);
  ec.setUTCHours(0, 0, 0, 0);
  return new Date(ec.getTime() + EC_OFFSET_MS - daysAgo * 86400000);
}

export type Range = "hoy" | "7d" | "30d";
export const rangeStart = (r: Range) => startOfDayEc(r === "hoy" ? 0 : r === "7d" ? 6 : 29);

/*
 * Todas las cifras salen de ventas PAGADAS (las anuladas y pendientes no cuentan),
 * para que coincidan con las facturas emitidas.
 */

export async function salesSummary(from: Date) {
  const [row] = await db
    .select({
      count: sql<number>`count(*)`,
      total: sql<number>`coalesce(sum(${sales.totalCents}), 0)`,
      iva: sql<number>`coalesce(sum(${sales.ivaCents}), 0)`,
      discount: sql<number>`coalesce(sum(${sales.discountCents}), 0)`,
    })
    .from(sales)
    .where(and(eq(sales.status, "pagada"), gte(sales.paidAt, from)));
  const [voided] = await db
    .select({ count: sql<number>`count(*)` })
    .from(invoices)
    .where(and(eq(invoices.status, "anulada"), gte(invoices.voidedAt, from)));
  const count = Number(row.count);
  const total = Number(row.total);
  return {
    count,
    totalCents: total,
    ivaCents: Number(row.iva),
    discountCents: Number(row.discount),
    avgTicketCents: count ? Math.round(total / count) : 0,
    voidedCount: Number(voided.count),
  };
}

export async function totalsByPaymentMethod(from: Date) {
  const rows = await db
    .select({
      method: invoices.paymentMethod,
      count: sql<number>`count(*)`,
      total: sql<number>`sum(${invoices.totalCents})`,
    })
    .from(invoices)
    .where(and(eq(invoices.status, "emitida"), gte(invoices.createdAt, from)))
    .groupBy(invoices.paymentMethod);
  const out = { efectivo: { count: 0, totalCents: 0 }, tarjeta: { count: 0, totalCents: 0 }, transferencia: { count: 0, totalCents: 0 } };
  for (const r of rows) out[r.method] = { count: Number(r.count), totalCents: Number(r.total) };
  return out;
}

export async function topProducts(from: Date, limit = 5) {
  const rows = await db
    .select({
      productId: saleItems.productId,
      name: saleItems.productName,
      qty: sql<number>`sum(${saleItems.quantity})`,
      total: sql<number>`sum(${saleItems.lineTotalCents})`,
    })
    .from(saleItems)
    .innerJoin(sales, eq(sales.id, saleItems.saleId))
    .where(and(eq(sales.status, "pagada"), gte(sales.paidAt, from)))
    .groupBy(saleItems.productId, saleItems.productName)
    .orderBy(desc(sql`sum(${saleItems.quantity})`))
    .limit(limit);
  return rows.map((r) => ({ ...r, qty: Number(r.qty), totalCents: Number(r.total) }));
}

export async function lowStockSupplies() {
  return db
    .select()
    .from(supplies)
    .where(and(eq(supplies.active, true), lte(supplies.stock, supplies.minStock)))
    .orderBy(sql`cast(${supplies.stock} as real) / max(${supplies.minStock}, 1)`);
}

/** Ventas pagadas por hora (hora de Ecuador) desde `from`. */
export async function salesByHour(from: Date) {
  const rows = await db
    .select({
      hour: sql<number>`cast(strftime('%H', ${sales.paidAt} - 18000, 'unixepoch') as integer)`,
      total: sql<number>`sum(${sales.totalCents})`,
      count: sql<number>`count(*)`,
    })
    .from(sales)
    .where(and(eq(sales.status, "pagada"), gte(sales.paidAt, from)))
    .groupBy(sql`1`);
  const byHour = new Map(rows.map((r) => [Number(r.hour), { totalCents: Number(r.total), count: Number(r.count) }]));
  return Array.from({ length: 24 }, (_, h) => ({ hour: h, ...(byHour.get(h) ?? { totalCents: 0, count: 0 }) }));
}
