import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

// GET /api/health: comprueba que la app llega a la base de datos (útil tras desplegar).
export async function GET() {
  await connection(); // fuerza ejecución en cada request (no prerenderizar en el build)
  try {
    await db.run(sql`select 1`);
    return Response.json({ ok: true, db: "conectada" });
  } catch (error) {
    console.error(error);
    return Response.json({ ok: false, db: "sin conexión" }, { status: 500 });
  }
}
