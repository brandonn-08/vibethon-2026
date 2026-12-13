// Deja a la clienta demo del programa de puntos (cédula ficticia 1002003004) con UN helado
// gratis disponible, completando las compras que falten. Las compras son REALES: usan las
// mismas funciones de venta del POS (pago, factura y descuento de stock).
// Uso: después de `npm run db:seed` o de canjear el premio en un ensayo del pitch:
//   npm run db:demo-loyalty
import { eq } from "drizzle-orm";
import { db, products, sales, users } from "@/db";
import { LOYALTY_EVERY } from "@/lib/loyalty-rules";
import { attemptPayment, createPendingSale, loyaltyByIdNumber } from "@/lib/sales";

const [u] = await db.select().from(users).where(eq(users.email, "cajero@rosinelda.ec"));
const user = { id: u.id, name: u.name, email: u.email, role: u.role } as never;
const [cono] = await db.select().from(products).where(eq(products.name, "Cono simple"));
const customer = { idType: "cedula" as const, idNumber: "1002003004", name: "María Fernanda Pozo (demo)" };
const before = await loyaltyByIdNumber(customer.idNumber);
// Compras necesarias para tener un premio más que los ya canjeados.
const missing = before && before.available > 0 ? 0 : ((before?.redeemed ?? 0) + 1) * LOYALTY_EVERY - (before?.purchases ?? 0);
for (let i = 0; i < missing; i++) {
  const { id: saleId } = await createPendingSale(user, { items: [{ productId: cono.id, quantity: 1 }], discount: { type: "none" }, customer });
  const res = await attemptPayment(user, saleId, { method: "efectivo", receivedCents: 500 });
  // Compras pasadas: ya entregadas, para no llenar la pantalla de cocina.
  await db.update(sales).set({ kitchenStatus: "entregado" }).where(eq(sales.id, saleId));
  console.log(saleId, res.ok ? `factura ${(res as { invoiceNumber: number }).invoiceNumber}` : res.message);
}
console.log(await loyaltyByIdNumber(customer.idNumber));
