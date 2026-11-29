"use server";

import { eq, not } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, items } from "@/db";

// Server Actions de ejemplo. Nota: son accesibles por POST directo,
// así que si agregan login, validen la sesión dentro de cada acción.

export async function createItem(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  await db.insert(items).values({ title: title.slice(0, 200) });
  refresh();
}

export async function toggleItem(id: number) {
  await db
    .update(items)
    .set({ done: not(items.done) })
    .where(eq(items.id, id));
  refresh();
}

export async function deleteItem(id: number) {
  await db.delete(items).where(eq(items.id, id));
  refresh();
}
