import "server-only";
import { and, eq, gte, inArray, ne, sql } from "drizzle-orm";
import {
  categories,
  creations,
  customers,
  db,
  invoices,
  payments,
  products,
  recipeItems,
  saleItems,
  sales,
  stockMovements,
  supplies,
  type PaymentMethod,
} from "@/db";
import type { SessionUser } from "./auth";
import { normalizeCreationCode } from "./creation-rules";
import { type LoyaltyStatus, loyaltyFrom, rewardCentsFor } from "./loyalty-rules";
import { computeTotals, type Discount, formatMoney } from "./money";
import { getIvaRateBp } from "./settings";

/*
 * Flujo de venta (regla central: "se guarda completa o no se guarda"):
 *
 *  1. createPendingSale  → sale (pendiente) + sale_items, con precios leídos de la base.
 *  2. attemptPayment     → cada intento se guarda en `payments`.
 *       - Rechazado: solo se guarda el intento; la venta sigue pendiente (no se cierra).
 *       - Aprobado: UNA transacción hace todo o nada:
 *           pago aprobado + descuento de insumos (UPDATE ... WHERE stock >= n)
 *           + movimientos + factura con número secuencial + venta "pagada".
 *         Si algo falla (p. ej. falta stock), ROLLBACK: no queda pago aprobado,
 *         ni factura, ni stock descontado.
 *  3. voidInvoice        → factura anulada + venta anulada + stock devuelto (transacción).
 */

export class SaleError extends Error {}

export const CONSUMIDOR_FINAL = {
  idType: "consumidor_final" as const,
  idNumber: "9999999999999",
  name: "CONSUMIDOR FINAL",
};

export type CustomerInput = {
  idType: "consumidor_final" | "cedula" | "ruc" | "pasaporte";
  idNumber?: string;
  name?: string;
  email?: string;
  address?: string;
};

export type SaleInput = {
  items: { productId: number; quantity: number }[];
  discount: Discount;
  customer: CustomerInput;
  /** Canjear el premio de fidelidad (un helado gratis) en esta venta. */
  redeemReward?: boolean;
  /** Código de la creación del cliente recuperada en caja («ROS-7K2M»). */
  creationCode?: string;
};

/** Token aleatorio para el seguimiento público /pedido/[token] (128 bits, URL-safe). */
function randomTrackToken() {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64url");
}

/** Lanza SaleError si el código no existe, venció o ya se cobró. Devuelve el código normalizado. */
async function assertCreationUsable(q: DbOrTx, input: string, excludeSaleId = 0) {
  const code = normalizeCreationCode(input);
  if (!code) throw new SaleError("Código de creación no válido.");
  const [c] = await q.select({ expiresAt: creations.expiresAt }).from(creations).where(eq(creations.code, code)).limit(1);
  if (!c) throw new SaleError(`No existe la creación ${code}.`);
  if (c.expiresAt.getTime() < Date.now()) throw new SaleError(`La creación ${code} ya venció. Pide al cliente que la arme de nuevo.`);
  const [paid] = await q
    .select({ id: sales.id })
    .from(sales)
    .where(and(eq(sales.creationCode, code), eq(sales.status, "pagada"), ne(sales.id, excludeSaleId)))
    .limit(1);
  if (paid) throw new SaleError(`La creación ${code} ya se cobró.`);
  return code;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbOrTx = typeof db | Tx;

// ───────────────────────── Programa de puntos ─────────────────────────

/** Compras pagadas y premios canjeados de un cliente (las ventas anuladas no cuentan). */
async function loyaltyOf(q: DbOrTx, customerId: number, excludeSaleId = 0): Promise<LoyaltyStatus> {
  const [r] = await q
    .select({
      purchases: sql<number>`count(*)`,
      redeemed: sql<number>`coalesce(sum(case when ${sales.rewardCents} > 0 then 1 else 0 end), 0)`,
    })
    .from(sales)
    .where(and(eq(sales.customerId, customerId), eq(sales.status, "pagada"), ne(sales.id, excludeSaleId)));
  return loyaltyFrom(Number(r?.purchases ?? 0), Number(r?.redeemed ?? 0));
}

/** Estado de puntos por número de identificación (para el POS). */
export async function loyaltyByIdNumber(idNumber: string) {
  const id = idNumber.trim();
  if (!id) return null;
  const [c] = await db.select().from(customers).where(eq(customers.idNumber, id)).limit(1);
  if (!c) return { customer: null, ...loyaltyFrom(0, 0) };
  return {
    customer: { idType: c.idType, name: c.name, email: c.email, address: c.address },
    ...(await loyaltyOf(db, c.id)),
  };
}

/** Insumos que consume una lista de (producto, cantidad), agregados por insumo. */
export async function suppliesNeeded(q: DbOrTx, lines: { productId: number; quantity: number }[]) {
  const ids = [...new Set(lines.map((l) => l.productId))];
  if (ids.length === 0) return new Map<number, number>();
  const recipe = await q
    .select({ productId: recipeItems.productId, supplyId: recipeItems.supplyId, qty: recipeItems.quantity })
    .from(recipeItems)
    .where(inArray(recipeItems.productId, ids));
  // Regla del negocio: todo producto vendido descuenta insumos. Sin receta no se vende.
  const withRecipe = new Set(recipe.map((r) => r.productId));
  if (ids.some((id) => !withRecipe.has(id)))
    throw new SaleError("Un producto del pedido no tiene receta: complétala en Catálogo antes de venderlo.");
  const need = new Map<number, number>();
  for (const line of lines) {
    for (const r of recipe) {
      if (r.productId === line.productId) {
        need.set(r.supplyId, (need.get(r.supplyId) ?? 0) + r.qty * line.quantity);
      }
    }
  }
  return need;
}

/** Lanza SaleError si algún insumo no alcanza. */
export async function assertStock(q: DbOrTx, need: Map<number, number>) {
  if (need.size === 0) return;
  const rows = await q
    .select({ id: supplies.id, name: supplies.name, stock: supplies.stock, unit: supplies.unit })
    .from(supplies)
    .where(inArray(supplies.id, [...need.keys()]));
  const missing = rows
    .filter((s) => s.stock < (need.get(s.id) ?? 0))
    .map((s) => `${s.name} (hay ${s.stock} ${s.unit}, se necesitan ${need.get(s.id)})`);
  if (missing.length) throw new SaleError(`Stock insuficiente: ${missing.join(", ")}`);
}

function normalizeCustomer(c: CustomerInput) {
  if (c.idType === "consumidor_final") return null;
  const idNumber = (c.idNumber ?? "").trim();
  const name = (c.name ?? "").trim();
  if (!name) throw new SaleError("Escribe el nombre del cliente.");
  if (c.idType === "cedula" && !/^\d{10}$/.test(idNumber))
    throw new SaleError("La cédula debe tener 10 dígitos.");
  if (c.idType === "ruc" && !/^\d{13}$/.test(idNumber))
    throw new SaleError("El RUC debe tener 13 dígitos.");
  if (c.idType === "pasaporte" && !/^[A-Za-z0-9]{5,20}$/.test(idNumber))
    throw new SaleError("Pasaporte no válido.");
  return {
    idType: c.idType,
    idNumber,
    name: name.slice(0, 120),
    email: c.email?.trim().slice(0, 120) || null,
    address: c.address?.trim().slice(0, 200) || null,
  };
}

/**
 * Crea la venta pendiente con precios e IVA leídos de la base. Devuelve el total
 * definitivo: es el que la caja debe mostrar y cobrar (puede diferir del que veía
 * el cajero si un precio cambió con la caja abierta).
 */
export async function createPendingSale(user: SessionUser, input: SaleInput): Promise<{ id: number; totalCents: number }> {
  // Agrupa por producto y valida cantidades.
  const qty = new Map<number, number>();
  for (const it of input.items) {
    const q = Math.trunc(Number(it.quantity));
    if (!Number.isInteger(it.productId) || q <= 0 || q > 99) throw new SaleError("Cantidad no válida.");
    qty.set(it.productId, (qty.get(it.productId) ?? 0) + q);
  }
  if (qty.size === 0) throw new SaleError("El pedido está vacío.");

  // Precios SIEMPRE desde la base (nunca del cliente).
  const rows = await db
    .select({ id: products.id, name: products.name, price: products.priceCents, active: products.active, kind: categories.kind })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(inArray(products.id, [...qty.keys()]));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const lines = [...qty].map(([productId, quantity]) => {
    const p = byId.get(productId);
    if (!p || !p.active) throw new SaleError("Un producto del pedido ya no está disponible.");
    return { productId, quantity, name: p.name, unitPriceCents: p.price, kind: p.kind };
  });

  await assertStock(db, await suppliesNeeded(db, lines));

  const customer = normalizeCustomer(input.customer);
  const creationCode = input.creationCode ? await assertCreationUsable(db, input.creationCode) : null;

  // Premio de fidelidad: un helado gratis = descuento por el helado más caro del pedido.
  let rewardCents = 0;
  let discount = input.discount;
  if (input.redeemReward) {
    if (!customer) throw new SaleError("El premio se canjea con la cédula, RUC o pasaporte del cliente.");
    if (discount.type !== "none") throw new SaleError("El premio no se combina con otro descuento.");
    const status = await loyaltyByIdNumber(customer.idNumber);
    if (!status || status.available < 1) throw new SaleError("Este cliente aún no tiene un helado gratis.");
    rewardCents = rewardCentsFor(lines);
    if (rewardCents === 0) throw new SaleError("Agrega una copa, cono o bola para canjear el helado gratis.");
    discount = { type: "amount", cents: rewardCents };
  }
  const totals = computeTotals(lines, discount, await getIvaRateBp());

  return db.transaction(async (tx) => {
    let customerId: number | null = null;
    if (customer) {
      const [c] = await tx
        .insert(customers)
        .values(customer)
        .onConflictDoUpdate({
          target: customers.idNumber,
          set: { name: customer.name, email: customer.email, address: customer.address, idType: customer.idType },
        })
        .returning({ id: customers.id });
      customerId = c.id;
    }
    const [sale] = await tx
      .insert(sales)
      .values({ userId: user.id, customerId, status: "pendiente", rewardCents, creationCode, ...totals })
      .returning({ id: sales.id });
    await tx.insert(saleItems).values(
      lines.map((l) => ({
        saleId: sale.id,
        productId: l.productId,
        productName: l.name,
        unitPriceCents: l.unitPriceCents,
        quantity: l.quantity,
        lineTotalCents: l.unitPriceCents * l.quantity,
      })),
    );
    return { id: sale.id, totalCents: totals.totalCents };
  });
}

// ───────────────────────── Pago simulado ─────────────────────────

export type PaymentInput =
  | { method: "efectivo"; receivedCents: number }
  | { method: "tarjeta"; cardLast4: string; cardBrand?: string }
  | { method: "transferencia"; reference: string };

/** Reglas de prueba documentadas en el README. */
export const CARD_TEST_RULES = [
  { last4: "0000", message: "Rechazada: fondos insuficientes" },
  { last4: "1111", message: "Rechazada: tarjeta bloqueada" },
] as const;

async function simulate(p: PaymentInput, totalCents: number) {
  if (p.method === "efectivo") {
    const received = Math.trunc(p.receivedCents);
    if (!Number.isFinite(received) || received < totalCents) {
      return {
        approved: false,
        message: `Efectivo insuficiente: faltan ${formatMoney(totalCents - (received || 0))}`,
        receivedCents: received || 0,
      };
    }
    return { approved: true, message: "Pago en efectivo recibido", receivedCents: received, changeCents: received - totalCents };
  }
  if (p.method === "tarjeta") {
    const last4 = (p.cardLast4 ?? "").trim();
    if (!/^\d{4}$/.test(last4)) throw new SaleError("Ingresa los últimos 4 dígitos de la tarjeta de prueba.");
    const rule = CARD_TEST_RULES.find((r) => r.last4 === last4);
    return rule
      ? { approved: false, message: rule.message, cardLast4: last4 }
      : { approved: true, message: "Aprobada (simulación)", cardLast4: last4 };
  }
  const reference = (p.reference ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9-]{6,24}$/.test(reference))
    throw new SaleError("La referencia debe tener entre 6 y 24 letras o números.");
  return (await referenceUsed(db, reference))
    ? { approved: false, message: REFERENCE_USED, reference }
    : { approved: true, message: "Transferencia verificada (simulación)", reference };
}

const REFERENCE_USED = "Rechazada: la referencia ya fue usada en otro pago";

/** ¿Ya hay un pago APROBADO con esta referencia de transferencia? */
async function referenceUsed(q: DbOrTx, reference: string) {
  const [dup] = await q
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.method, "transferencia"), eq(payments.reference, reference), eq(payments.status, "aprobado")))
    .limit(1);
  return Boolean(dup);
}

/**
 * Guarda un intento rechazado. Si la base está ocupada (otra caja cobrando a la vez),
 * reintenta: cada intento de pago debe quedar registrado.
 */
async function recordRejected(values: Omit<typeof payments.$inferInsert, "status">) {
  for (let attempt = 1; ; attempt++) {
    try {
      await db.insert(payments).values({ ...values, status: "rechazado" });
      return;
    } catch (err) {
      if (attempt >= 3) {
        console.error("No se pudo registrar el intento de pago rechazado", err);
        return;
      }
      await new Promise((r) => setTimeout(r, 150 * attempt));
    }
  }
}

export type PaymentResult =
  | { ok: true; invoiceId: number; invoiceNumber: number; trackToken: string; changeCents?: number; message: string }
  | { ok: false; message: string };

export async function attemptPayment(user: SessionUser, saleId: number, input: PaymentInput): Promise<PaymentResult> {
  const [sale] = await db.select().from(sales).where(eq(sales.id, saleId)).limit(1);
  if (!sale) throw new SaleError("La venta no existe.");
  if (sale.status !== "pendiente") throw new SaleError("Esta venta ya no está pendiente de pago.");

  const method: PaymentMethod = input.method;
  const sim = await simulate(input, sale.totalCents);
  const base = {
    saleId,
    method,
    amountCents: sale.totalCents,
    receivedCents: "receivedCents" in sim ? sim.receivedCents : null,
    changeCents: "changeCents" in sim ? (sim.changeCents ?? null) : null,
    cardLast4: "cardLast4" in sim ? sim.cardLast4 : null,
    cardBrand: input.method === "tarjeta" ? (input.cardBrand?.slice(0, 20) ?? "Visa") : null,
    reference: "reference" in sim ? sim.reference : null,
    userId: user.id,
  };

  if (!sim.approved) {
    await recordRejected({ ...base, message: sim.message });
    return { ok: false, message: sim.message };
  }

  try {
    const result = await db.transaction(async (tx) => {
      // 0) Código de creación: se cobra una sola vez (además lo garantiza el índice
      //    único parcial sales_creation_paid_uq).
      if (sale.creationCode) await assertCreationUsable(tx, sale.creationCode, saleId);

      // 1) La venta debe seguir pendiente (evita doble cobro si se pulsa dos veces).
      const closed = await tx
        .update(sales)
        .set({
          status: "pagada",
          paidAt: new Date(),
          kitchenStatus: "en_preparacion",
          kitchenUpdatedAt: new Date(),
          trackToken: randomTrackToken(),
        })
        .where(and(eq(sales.id, saleId), eq(sales.status, "pendiente")))
        .returning({ id: sales.id, trackToken: sales.trackToken });
      if (closed.length === 0) throw new SaleError("Esta venta ya fue cobrada.");

      // 1b) Canje de premio: se vuelve a validar DENTRO de la transacción, para que
      //     dos ventas pendientes no usen el mismo helado gratis.
      if (sale.rewardCents > 0) {
        if (!sale.customerId) throw new SaleError("El premio necesita un cliente identificado.");
        if ((await loyaltyOf(tx, sale.customerId, saleId)).available < 1)
          throw new SaleError("El helado gratis de este cliente ya fue canjeado. No se cobró.");
      }

      // 1c) Transferencia: la referencia se vuelve a comprobar DENTRO de la transacción
      //     (de escritura, serializada), para que dos cobros simultáneos con la misma
      //     referencia no se aprueben los dos.
      if (base.reference && (await referenceUsed(tx, base.reference))) throw new SaleError(REFERENCE_USED);

      // 2) Pago aprobado.
      const [pay] = await tx
        .insert(payments)
        .values({ ...base, status: "aprobado", message: sim.message })
        .returning({ id: payments.id });

      // 3) Descuento de insumos según receta. El WHERE stock >= n impide stock negativo
      //    aunque dos cajas vendan a la vez; si no alcanza, se revierte todo.
      const items = await tx
        .select({ productId: saleItems.productId, quantity: saleItems.quantity })
        .from(saleItems)
        .where(eq(saleItems.saleId, saleId));
      const need = await suppliesNeeded(tx, items);
      for (const [supplyId, n] of need) {
        const upd = await tx
          .update(supplies)
          .set({ stock: sql`${supplies.stock} - ${n}` })
          .where(and(eq(supplies.id, supplyId), gte(supplies.stock, n)))
          .returning({ stock: supplies.stock, name: supplies.name });
        if (upd.length === 0) {
          const [s] = await tx.select({ name: supplies.name }).from(supplies).where(eq(supplies.id, supplyId));
          throw new SaleError(`Stock insuficiente de ${s?.name ?? "un insumo"}. No se cobró.`);
        }
        await tx.insert(stockMovements).values({
          supplyId,
          type: "venta",
          quantity: -n,
          stockAfter: upd[0].stock,
          saleId,
          userId: user.id,
          note: `Venta #${saleId}`,
        });
      }

      // 4) Factura con número secuencial (UNIQUE en la base: nunca se repite).
      const [{ next }] = await tx
        .select({ next: sql<number>`coalesce(max(${invoices.number}), 0) + 1` })
        .from(invoices);
      let cust: { idType: typeof CONSUMIDOR_FINAL.idType | "cedula" | "ruc" | "pasaporte"; idNumber: string; name: string; email: string | null; address: string | null } = {
        ...CONSUMIDOR_FINAL,
        email: null,
        address: null,
      };
      if (sale.customerId) {
        const [c] = await tx.select().from(customers).where(eq(customers.id, sale.customerId));
        if (c) cust = { idType: c.idType, idNumber: c.idNumber, name: c.name, email: c.email, address: c.address };
      }
      const [inv] = await tx
        .insert(invoices)
        .values({
          number: Number(next),
          saleId,
          paymentId: pay.id,
          customerIdType: cust.idType,
          customerIdNumber: cust.idNumber,
          customerName: cust.name,
          customerEmail: cust.email,
          customerAddress: cust.address,
          subtotalCents: sale.subtotalCents,
          discountCents: sale.discountCents,
          taxableCents: sale.taxableCents,
          ivaRateBp: sale.ivaRateBp,
          ivaCents: sale.ivaCents,
          totalCents: sale.totalCents,
          paymentMethod: method,
          issuedBy: user.id,
        })
        .returning({ id: invoices.id, number: invoices.number });
      return { ...inv, trackToken: closed[0].trackToken! };
    });
    return {
      ok: true,
      invoiceId: result.id,
      invoiceNumber: result.number,
      trackToken: result.trackToken,
      changeCents: base.changeCents ?? undefined,
      message: sim.message,
    };
  } catch (err) {
    // Rollback hecho. Dejamos constancia del intento como rechazado (sin tocar stock ni factura).
    const message = err instanceof SaleError ? err.message : "Error al cerrar la venta. No se cobró nada.";
    if (!(err instanceof SaleError)) console.error(err);
    await recordRejected({ ...base, message });
    return { ok: false, message };
  }
}

export async function cancelSale(saleId: number) {
  await db
    .update(sales)
    .set({ status: "cancelada" })
    .where(and(eq(sales.id, saleId), eq(sales.status, "pendiente")));
}

// ───────────────────────── Anulación ─────────────────────────

export async function voidInvoice(user: SessionUser, invoiceId: number, reason: string) {
  const why = reason.trim();
  if (why.length < 5) throw new SaleError("Escribe el motivo de la anulación (mínimo 5 caracteres).");
  await db.transaction(async (tx) => {
    const [inv] = await tx
      .update(invoices)
      .set({ status: "anulada", voidReason: why.slice(0, 300), voidedAt: new Date(), voidedBy: user.id })
      .where(and(eq(invoices.id, invoiceId), eq(invoices.status, "emitida")))
      .returning({ saleId: invoices.saleId, number: invoices.number });
    if (!inv) throw new SaleError("La factura no existe o ya está anulada.");

    await tx.update(sales).set({ status: "anulada" }).where(eq(sales.id, inv.saleId));

    // Devuelve exactamente lo que salió por esa venta.
    const out = await tx
      .select({ supplyId: stockMovements.supplyId, quantity: stockMovements.quantity })
      .from(stockMovements)
      .where(and(eq(stockMovements.saleId, inv.saleId), eq(stockMovements.type, "venta")));
    for (const m of out) {
      const back = -m.quantity;
      const [s] = await tx
        .update(supplies)
        .set({ stock: sql`${supplies.stock} + ${back}` })
        .where(eq(supplies.id, m.supplyId))
        .returning({ stock: supplies.stock });
      await tx.insert(stockMovements).values({
        supplyId: m.supplyId,
        type: "anulacion",
        quantity: back,
        stockAfter: s.stock,
        saleId: inv.saleId,
        userId: user.id,
        note: `Anulación factura ${inv.number}: ${why.slice(0, 120)}`,
      });
    }
  });
}
