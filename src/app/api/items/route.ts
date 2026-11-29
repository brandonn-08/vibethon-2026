import { desc } from "drizzle-orm";
import { db, items } from "@/db";

// API REST de ejemplo: GET /api/items y POST /api/items { "title": "..." }

export async function GET() {
  const rows = await db.select().from(items).orderBy(desc(items.id));
  return Response.json(rows);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (!title) {
    return Response.json({ error: "El campo 'title' es obligatorio" }, { status: 400 });
  }
  const [created] = await db
    .insert(items)
    .values({ title: title.slice(0, 200) })
    .returning();
  return Response.json(created, { status: 201 });
}
