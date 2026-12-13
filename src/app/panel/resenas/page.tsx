import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";
import { db, reviews } from "@/db";
import { requireUser } from "@/lib/auth";
import { ReviewForm, ToggleReview } from "./forms";

export const metadata: Metadata = { title: "Reseñas" };

export default function ReviewsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold tracking-tight">Reseñas</h1>
      <p className="mt-1 text-muted">Las reseñas visibles aparecen en la sección «Lo dicen nuestros clientes» del sitio público.</p>
      <Suspense fallback={<div className="skeleton mt-6 h-72" />}>
        <ReviewList />
      </Suspense>
    </div>
  );
}

async function ReviewList() {
  await requireUser("admin");
  const rows = await db.select().from(reviews).orderBy(desc(reviews.id));
  const visible = rows.filter((r) => r.active).length;

  return (
    <div className="mt-6 grid gap-6">
      <ReviewForm />
      <p className="text-sm text-muted">{visible} de {rows.length} reseñas visibles en el sitio.</p>
      {rows.length === 0 ? (
        <p className="rounded-2xl bg-surface-2 p-8 text-center text-muted">Aún no hay reseñas.</p>
      ) : (
        <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li key={r.id} className={`grid gap-3 rounded-2xl border border-border bg-surface p-4 ${r.active ? "" : "opacity-60"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{r.author}</span>
                <span className="text-brand-3" aria-label={`${r.stars} de 5 estrellas`}>{"★".repeat(r.stars)}<span className="text-muted/40">{"★".repeat(5 - r.stars)}</span></span>
              </div>
              <p className="break-words text-sm text-muted">{r.text}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                <span className={`rounded-full px-2.5 py-1 font-semibold ${r.active ? "bg-brand/10 text-brand dark:text-brand-3" : "bg-surface-2 text-muted"}`}>
                  {r.active ? "Visible en el sitio" : "Oculta"}
                </span>
                {r.whenLabel && <span className="text-muted">{r.whenLabel}</span>}
                <ToggleReview id={r.id} author={r.author} active={r.active} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
