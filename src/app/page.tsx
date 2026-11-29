import { desc } from "drizzle-orm";
import { Suspense } from "react";
import { db, items } from "@/db";
import { createItem, deleteItem, toggleItem } from "./actions";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-amber-500">
        VIBETHON 2026
      </p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Plantilla lista</h1>
      <p className="mt-3 text-zinc-500 dark:text-zinc-400">
        Next.js + Turso + Drizzle + Tailwind. Este CRUD es solo un ejemplo:
        reemplázalo por la solución al reto.
      </p>

      <form action={createItem} className="mt-10 flex gap-2">
        <input
          name="title"
          required
          maxLength={200}
          placeholder="Nuevo elemento..."
          className="flex-1 rounded-lg border border-zinc-300 bg-transparent px-4 py-2 outline-none focus:border-amber-500 dark:border-zinc-700"
        />
        <button
          type="submit"
          className="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-black hover:bg-amber-400"
        >
          Agregar
        </button>
      </form>

      <Suspense fallback={<p className="mt-6 text-zinc-500">Cargando…</p>}>
        <ItemList />
      </Suspense>
    </main>
  );
}

async function ItemList() {
  const rows = await db.select().from(items).orderBy(desc(items.id));

  if (rows.length === 0) {
    return <p className="mt-6 text-zinc-500">Todavía no hay elementos.</p>;
  }

  return (
    <ul className="mt-6 divide-y divide-zinc-200 dark:divide-zinc-800">
      {rows.map((item) => (
        <li key={item.id} className="flex items-center gap-3 py-3">
          <form action={toggleItem.bind(null, item.id)}>
            <button
              type="submit"
              aria-label={item.done ? "Marcar como pendiente" : "Marcar como hecho"}
              className={`size-5 rounded border ${
                item.done
                  ? "border-amber-500 bg-amber-500"
                  : "border-zinc-400 dark:border-zinc-600"
              }`}
            />
          </form>
          <span className={`flex-1 ${item.done ? "text-zinc-400 line-through" : ""}`}>
            {item.title}
          </span>
          <form action={deleteItem.bind(null, item.id)}>
            <button type="submit" className="text-sm text-zinc-400 hover:text-red-500">
              Eliminar
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
