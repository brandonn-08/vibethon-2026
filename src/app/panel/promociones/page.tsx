import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductImage } from "@/components/product-image";
import { db, products, promotions } from "@/db";
import { requireUser } from "@/lib/auth";
import { primaryClass, secondaryClass } from "./fields";
import { TogglePromotion } from "./forms";

export const metadata: Metadata = { title: "Promociones" };

const dateDisplay = new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", dateStyle: "medium" });

function visibility({ active, startsAt, endsAt }: typeof promotions.$inferSelect, now: Date) {
  if (!active) return "Inactiva";
  if (startsAt && startsAt > now) return "Programada";
  if (endsAt && endsAt < now) return "Finalizada";
  return "Visible en el sitio";
}

export default function PromotionsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<div className="skeleton h-72" />}>
        <PromotionList />
      </Suspense>
    </div>
  );
}

async function PromotionList() {
  await requireUser("admin");
  const rows = await db
    .select({ promotion: promotions, productName: products.name })
    .from(promotions)
    .leftJoin(products, eq(promotions.productId, products.id))
    .orderBy(desc(promotions.id));
  const now = new Date();
  now.setMilliseconds(0);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Promociones</h1>
        <Link href="/panel/promociones/nuevo" className={`inline-flex items-center ${primaryClass}`}>+ Nueva promoción</Link>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-surface-2 p-8 text-center text-muted">Aún no hay promociones.</p>
      ) : (
        <ul className="mt-6 grid items-start gap-4 sm:grid-cols-2">
          {rows.map(({ promotion, productName }) => {
            const { id, title, description, badge, imageUrl, startsAt, endsAt, active } = promotion;
            const status = visibility(promotion, now);
            return (
              <li key={id} className="grid gap-4 rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-start gap-4">
                  {imageUrl && (
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-xl">
                      <ProductImage src={imageUrl} alt={title} sizes="80px" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words font-semibold">{title}</h2>
                      {badge && <span className="rounded-full bg-brand-3/30 px-2.5 py-0.5 text-xs font-semibold text-foreground">{badge}</span>}
                    </div>
                    {description && <p className="line-clamp-2 break-words text-sm text-muted">{description}</p>}
                    {productName && <p className="break-words text-sm text-muted">Producto: {productName}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full px-2.5 py-1 font-semibold ${status === "Visible en el sitio" ? "bg-brand/10 text-brand dark:text-brand-3" : "bg-surface-2 text-muted"}`}>
                    {status}
                  </span>
                  {startsAt && <span className="text-muted">Desde {dateDisplay.format(startsAt)}</span>}
                  {endsAt && <span className="text-muted">Hasta {dateDisplay.format(endsAt)}</span>}
                </div>
                <div className="flex flex-wrap items-start gap-2 border-t border-border pt-3 text-sm">
                  <Link href={`/panel/promociones/${id}`} aria-label={`Editar ${title}`} className={`inline-flex items-center ${secondaryClass}`}>Editar</Link>
                  <TogglePromotion id={id} title={title} active={active} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
