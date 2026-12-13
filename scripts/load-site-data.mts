/*
 * Carga los datos del local (contacto, redes) y las reseñas reales en la base, SIN borrar
 * nada ni pisar lo que el admin ya editó en el panel.
 *   npm run db:site-data
 */
import { createClient } from "@libsql/client";
import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import * as s from "../src/db/schema.ts";
import { REVIEWS, STORE_SETTINGS } from "./site-data.mts";

config({ path: ".env.local" });
const client = createClient({
  url: process.env.TURSO_DATABASE_URL ?? "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});
const db = drizzle(client, { schema: s });

const added = await db
  .insert(s.settings)
  .values(Object.entries(STORE_SETTINGS).map(([key, value]) => ({ key, value })))
  .onConflictDoNothing()
  .returning({ key: s.settings.key });
console.log(`✓ Ajustes agregados: ${added.length} (${added.map((a) => a.key).join(", ") || "ya estaban"})`);

const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(s.reviews);
if (Number(n) === 0) {
  await db.insert(s.reviews).values(REVIEWS);
  console.log(`✓ Reseñas cargadas: ${REVIEWS.length}`);
} else {
  console.log(`✓ Reseñas: ya hay ${n}, no se tocaron`);
}
client.close();
