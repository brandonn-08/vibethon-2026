import "server-only";
import { and, asc, count as countRows, desc, eq, gt, inArray, lt, notExists, type SQL } from "drizzle-orm";
import { categories, creationItems, creations, db, invoices, products, saleItems, sales } from "@/db";
import {
  CREATION_ALPHABET,
  CREATION_LIMITS,
  CREATION_PREFIX,
  CREATION_TTL_DAYS,
  normalizeCreationCode,
  type CreationLine,
  type OrderTracking,
  type PublicCreation,
} from "./creation-rules";
import { computeTotals, priceWithIva } from "./money";
import { assertStock, SaleError, suppliesNeeded } from "./sales";
import { getIvaRateBp } from "./settings";

/*
 * Código de creación: el cliente arma su helado en el sitio, recibe «ROS-7K2M» y su QR,
 * y el cajero lo recupera en el POS. La creación NO guarda precios ni reserva stock:
 * al cobrar, todo se vuelve a leer de la base (como cualquier venta).
 * Un código se cobra una sola vez (índice único parcial `sales_creation_paid_uq`).
 */

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let body = "";
  for (const b of bytes) {
    if (b >= CREATION_ALPHABET.length * 8) continue; // sin sesgo
    body += CREATION_ALPHABET[b % CREATION_ALPHABET.length];
    if (body.length === 4) return `${CREATION_PREFIX}${body}`;
  }
  return randomCode();
}

async function productsOf(ids: number[]) {
  if (ids.length === 0) return new Map<number, { id: number; name: string; price: number; active: boolean; kind: string }>();
  const rows = await db
    .select({ id: products.id, name: products.name, price: products.priceCents, active: products.active, kind: categories.kind })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(inArray(products.id, ids));
  return new Map(rows.map((r) => [r.id, r]));
}

/** Guarda la creación del cliente (sitio público, sin sesión) y devuelve su código. */
export async function createCreation(input: { lines: CreationLine[]; name?: string }) {
  const qty = new Map<number, number>();
  for (const l of input.lines ?? []) {
    const q = Math.trunc(Number(l.quantity));
    if (!Number.isInteger(l.productId) || l.productId <= 0 || q <= 0 || q > CREATION_LIMITS.scoops)
      throw new SaleError("La creación tiene una cantidad no válida.");
    qty.set(l.productId, (qty.get(l.productId) ?? 0) + q);
  }
  if (qty.size === 0 || qty.size > CREATION_LIMITS.lines) throw new SaleError("Arma tu helado antes de pedir el código.");

  // Solo productos del constructor: 1 envase, 1 a 3 bolas y hasta 4 toppings.
  const byId = await productsOf([...qty.keys()]);
  const count = { base: 0, sabor: 0, topping: 0 };
  for (const [id, q] of qty) {
    const p = byId.get(id);
    if (!p || !p.active) throw new SaleError("Algo de tu helado ya no está disponible. Vuelve a armarlo.");
    if (p.kind !== "base" && p.kind !== "sabor" && p.kind !== "topping")
      throw new SaleError("Solo se guardan helados armados con «Arma tu helado».");
    count[p.kind] += q;
  }
  if (count.base !== 1) throw new SaleError("Elige un envase.");
  if (count.sabor < 1 || count.sabor > CREATION_LIMITS.scoops) throw new SaleError(`Elige de 1 a ${CREATION_LIMITS.scoops} bolas.`);
  if (count.topping > CREATION_LIMITS.toppings) throw new SaleError(`Máximo ${CREATION_LIMITS.toppings} toppings.`);

  const lines = [...qty].map(([productId, quantity]) => ({ productId, quantity }));
  await assertStock(db, await suppliesNeeded(db, lines)); // también exige receta

  // Mantenimiento: borra creaciones vencidas que nunca se usaron en una venta (sus ítems
  // se van en cascada) y frena ráfagas: el sitio es público y no pide cuenta.
  await db.delete(creations).where(
    and(lt(creations.expiresAt, new Date()), notExists(db.select({ id: sales.id }).from(sales).where(eq(sales.creationCode, creations.code)))),
  );
  const [{ recent }] = await db
    .select({ recent: countRows() })
    .from(creations)
    .where(gt(creations.createdAt, new Date(Date.now() - 10 * 60_000)));
  if (recent >= 300) throw new SaleError("Estamos recibiendo muchos pedidos. Intenta de nuevo en unos minutos.");

  const name = (input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || "Mi helado Rosinelda";
  const expiresAt = new Date(Date.now() + CREATION_TTL_DAYS * 86_400_000);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    try {
      await db.batch([
        db.insert(creations).values({ code, name, expiresAt }),
        db.insert(creationItems).values(lines.map((l) => ({ creationCode: code, ...l }))),
      ]);
      return { code, expiresAt };
    } catch (err) {
      if (!String(err).includes("UNIQUE")) throw err; // otro error: no reintentar
    }
  }
  throw new SaleError("No se pudo generar el código. Intenta de nuevo.");
}

async function trackingWhere(where: SQL | undefined): Promise<OrderTracking | null> {
  const [row] = await db
    .select({
      saleId: sales.id,
      status: sales.status,
      kitchenStatus: sales.kitchenStatus,
      paidAt: sales.paidAt,
      updatedAt: sales.kitchenUpdatedAt,
      trackToken: sales.trackToken,
      orderNumber: invoices.number,
    })
    .from(sales)
    .innerJoin(invoices, eq(invoices.saleId, sales.id))
    .where(where)
    .orderBy(desc(sales.paidAt))
    .limit(1);
  if (!row || !row.paidAt || !row.trackToken || (row.status !== "pagada" && row.status !== "anulada")) return null;
  const items = await db
    .select({ name: saleItems.productName, quantity: saleItems.quantity })
    .from(saleItems)
    .where(eq(saleItems.saleId, row.saleId))
    .orderBy(asc(saleItems.id));
  return {
    orderNumber: row.orderNumber,
    status: row.status === "anulada" ? "anulado" : (row.kitchenStatus ?? "en_preparacion"),
    paidAt: row.paidAt,
    updatedAt: row.updatedAt ?? row.paidAt,
    items,
    trackToken: row.trackToken,
  };
}

/** Seguimiento público por token (página /pedido/[token]). null si no existe. */
export async function getOrderTracking(token: string): Promise<OrderTracking | null> {
  const t = token.trim();
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(t)) return null;
  return trackingWhere(eq(sales.trackToken, t));
}

/**
 * Creación con precios ACTUALES, disponibilidad de hoy y, si ya se cobró, el estado
 * del pedido. La usan la página pública /creacion/[code] y el POS. null si no existe.
 */
export async function getCreation(input: string): Promise<PublicCreation | null> {
  const code = normalizeCreationCode(input);
  if (!code) return null;
  const [c] = await db.select().from(creations).where(eq(creations.code, code)).limit(1);
  if (!c) return null;

  const items = await db
    .select({ productId: creationItems.productId, quantity: creationItems.quantity })
    .from(creationItems)
    .where(eq(creationItems.creationCode, code));
  const [byId, ivaRateBp, order] = await Promise.all([
    productsOf(items.map((i) => i.productId)),
    getIvaRateBp(),
    trackingWhere(and(eq(sales.creationCode, code), eq(sales.status, "pagada"))),
  ]);

  const kindOrder = { base: 0, sabor: 1, topping: 2 } as Record<string, number>;
  const lines = items
    .map((i) => {
      const p = byId.get(i.productId);
      return {
        productId: i.productId,
        name: p?.name ?? "Producto retirado",
        kind: p?.kind ?? "",
        quantity: i.quantity,
        unitPriceCents: p?.price ?? 0,
        lineTotalWithIvaCents: priceWithIva(p?.price ?? 0, ivaRateBp) * i.quantity,
      };
    })
    .sort((a, b) => (kindOrder[a.kind] ?? 9) - (kindOrder[b.kind] ?? 9));

  const missing = items.filter((i) => !byId.get(i.productId)?.active).map((i) => byId.get(i.productId)?.name ?? "Producto retirado");
  if (missing.length === 0) {
    try {
      await assertStock(db, await suppliesNeeded(db, items));
    } catch (err) {
      if (!(err instanceof SaleError)) throw err;
      missing.push(err.message.replace(/^Stock insuficiente:\s*/, "Falta stock: "));
    }
  }

  const totals = computeTotals(
    lines.map((l) => ({ unitPriceCents: l.unitPriceCents, quantity: l.quantity })),
    { type: "none" },
    ivaRateBp,
  );
  return {
    code,
    name: c.name,
    createdAt: c.createdAt,
    expiresAt: c.expiresAt,
    expired: c.expiresAt.getTime() < Date.now(),
    lines,
    subtotalCents: totals.subtotalCents,
    ivaRateBp,
    ivaCents: totals.ivaCents,
    totalCents: totals.totalCents,
    available: missing.length === 0,
    missing,
    order,
  };
}
