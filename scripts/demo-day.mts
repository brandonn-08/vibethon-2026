// Prepara el panel para grabar el video: ventas variadas HOY y una cocina creíble.
// Las ventas son REALES (mismas funciones del POS: pago simulado, factura, descuento de
// stock) y llevan la hora real en que corre el script; no se inventan fechas.
// Úsalo el día de la grabación, idealmente un par de veces separadas por horas, para
// que el gráfico "Ventas por hora" muestre varias barras:
//   npm run db:demo-day
// Después: npm run db:check (auditoría) y npm run db:demo-loyalty (premio de la clienta demo).
import { and, eq, inArray, lt } from "drizzle-orm";
import { db, products, sales, users } from "@/db";
import type { Discount } from "@/lib/money";
import { attemptPayment, type CustomerInput, createPendingSale, type PaymentInput } from "@/lib/sales";

const [u] = await db.select().from(users).where(eq(users.email, "cajero@rosinelda.ec"));
if (!u) throw new Error("No existe el cajero del seed (cajero@rosinelda.ec).");
const user = { id: u.id, name: u.name, email: u.email, role: u.role } as never;

// 1) Cocina: lo pagado hace más de 20 minutos ya se entregó (ensayos y pruebas viejas).
const cutoff = new Date(Date.now() - 20 * 60 * 1000);
const cleaned = await db
  .update(sales)
  .set({ kitchenStatus: "entregado", kitchenUpdatedAt: new Date() })
  .where(and(eq(sales.status, "pagada"), inArray(sales.kitchenStatus, ["en_preparacion", "listo"]), lt(sales.paidAt, cutoff)))
  .returning({ id: sales.id });
console.log(`Cocina: ${cleaned.length} pedido(s) viejo(s) marcados como entregados.`);

// 2) Ventas variadas, como las de una tarde normal en la heladería.
const all = await db.select({ id: products.id, name: products.name }).from(products).where(eq(products.active, true));
const byName = new Map(all.map((p) => [p.name, p.id]));

const cf: CustomerInput = { idType: "consumidor_final" };
const ana: CustomerInput = { idType: "cedula", idNumber: "1003004005", name: "Ana Lucía Terán (demo)", email: "ana.demo@example.com" };
const empresa: CustomerInput = { idType: "ruc", idNumber: "1091112223001", name: "Oficina Andina S.A. (demo)" };
const none: Discount = { type: "none" };

// Referencias únicas por corrida: el pago rechaza una referencia de transferencia repetida.
const run = Date.now().toString(36).toUpperCase();

type Basket = { items: [string, number][]; pay: PaymentInput | "cash"; customer?: CustomerInput; discount?: Discount };
const baskets: Basket[] = [
  { items: [["Copa Rosinelda", 1], ["Latte frío", 1]], pay: { method: "tarjeta", cardLast4: "4242", cardBrand: "Visa" } },
  { items: [["Cono doble", 2]], pay: "cash" },
  { items: [["Banana Split", 1], ["Topping: salsa de chocolate", 1]], pay: { method: "transferencia", reference: `TRX-${run}-1` }, customer: ana },
  { items: [["Crepes", 1], ["Granizado natural", 1]], pay: "cash" },
  { items: [["Copa Tropical", 2], ["Copa Payaso", 1]], pay: { method: "tarjeta", cardLast4: "5454", cardBrand: "Mastercard" } },
  { items: [["Helado de palo", 3]], pay: "cash" },
  { items: [["Desayuno Rosinelda", 2], ["Affogato", 2]], pay: { method: "transferencia", reference: `TRX-${run}-2` }, customer: empresa, discount: { type: "percent", value: 10 } },
  { items: [["Fresas con crema", 1]], pay: "cash" },
  { items: [["Copa Frisky", 1], ["Frozen de sabores", 1]], pay: { method: "tarjeta", cardLast4: "4242", cardBrand: "Visa" } },
  { items: [["Waffles", 1], ["Bola de mora", 1]], pay: "cash" },
  { items: [["Ensalada de frutas", 1], ["Granizado de sabores", 1]], pay: "cash" },
  { items: [["Copa Mix", 1], ["Cono simple", 2]], pay: "cash" },
];

const created: number[] = [];
for (const b of baskets) {
  const items = b.items
    .map(([name, quantity]) => ({ productId: byName.get(name) ?? 0, quantity }))
    .filter((it) => it.productId > 0);
  if (items.length === 0) continue;
  try {
    const { id: saleId } = await createPendingSale(user, { items, discount: b.discount ?? none, customer: b.customer ?? cf });
    let pay = b.pay;
    if (pay === "cash") {
      const [s] = await db.select({ total: sales.totalCents }).from(sales).where(eq(sales.id, saleId));
      // Billete redondo, como paga la gente: el siguiente múltiplo de $5.
      pay = { method: "efectivo", receivedCents: Math.ceil(s.total / 500) * 500 };
    }
    const res = await attemptPayment(user, saleId, pay);
    if (res.ok) created.push(saleId);
    console.log(`Venta ${saleId}: ${res.ok ? `factura ${(res as { invoiceNumber: number }).invoiceNumber}` : res.message}`);
  } catch (e) {
    console.log(`Omitida (${b.items.map(([n]) => n).join(", ")}): ${(e as Error).message}`);
  }
}

// 3) Cocina viva: las 3 últimas en preparación, la anterior lista; el resto, entregadas.
const now = new Date();
const [preparing, ready, delivered] = [created.slice(-3), created.slice(-4, -3), created.slice(0, -4)];
if (delivered.length) await db.update(sales).set({ kitchenStatus: "entregado", kitchenUpdatedAt: now }).where(inArray(sales.id, delivered));
if (ready.length) await db.update(sales).set({ kitchenStatus: "listo", kitchenUpdatedAt: now }).where(inArray(sales.id, ready));
console.log(`Listo: ${created.length} ventas nuevas · cocina con ${preparing.length} en preparación y ${ready.length} lista.`);
