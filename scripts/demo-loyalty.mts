// Crea la clienta demo del programa de puntos (cédula ficticia 1002003004) con 10 compras
// REALES: usa las mismas funciones de venta del POS (pago, factura y descuento de stock).
// Uso, después de `npm run db:seed`:  npm run db:demo-loyalty
import { eq } from "drizzle-orm";
import { db, products, sales, users } from "@/db";
import { attemptPayment, createPendingSale, loyaltyByIdNumber } from "@/lib/sales";

const [u] = await db.select().from(users).where(eq(users.email, "cajero@rosinelda.ec"));
const user = { id: u.id, name: u.name, email: u.email, role: u.role } as never;
const [cono] = await db.select().from(products).where(eq(products.name, "Cono simple"));
const customer = { idType: "cedula" as const, idNumber: "1002003004", name: "María Fernanda Pozo (demo)" };
const before = await loyaltyByIdNumber(customer.idNumber);
const missing = 10 - (before?.purchases ?? 0);
for (let i = 0; i < missing; i++) {
  const saleId = await createPendingSale(user, { items: [{ productId: cono.id, quantity: 1 }], discount: { type: "none" }, customer });
  const res = await attemptPayment(user, saleId, { method: "efectivo", receivedCents: 500 });
  // Compras pasadas: ya entregadas, para no llenar la pantalla de cocina.
  await db.update(sales).set({ kitchenStatus: "entregado" }).where(eq(sales.id, saleId));
  console.log(saleId, res.ok ? `factura ${(res as { invoiceNumber: number }).invoiceNumber}` : res.message);
}
console.log(await loyaltyByIdNumber(customer.idNumber));
