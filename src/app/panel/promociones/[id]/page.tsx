import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db, products, promotions } from "@/db";
import { requireUser } from "@/lib/auth";
import { dateInputValue, parseId } from "../fields";
import { PromotionForm } from "../forms";

export const metadata: Metadata = { title: "Editar promoción" };

export default function PromotionPage({ params }: PageProps<"/panel/promociones/[id]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/panel/promociones" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline dark:text-brand-3">← Promociones</Link>
      <Suspense fallback={<div className="skeleton mt-5 h-96" />}>
        <PromotionEditor params={params} />
      </Suspense>
    </div>
  );
}

async function PromotionEditor({ params }: Pick<PageProps<"/panel/promociones/[id]">, "params">) {
  await requireUser("admin");
  const { id } = await params;
  let promotion: typeof promotions.$inferSelect | undefined;

  if (id !== "nuevo") {
    const promotionId = parseId(id);
    if (!promotionId) notFound();
    [promotion] = await db.select().from(promotions).where(eq(promotions.id, promotionId));
    if (!promotion) notFound();
  }

  const options = await db
    .select({ id: products.id, name: products.name, active: products.active })
    .from(products)
    .orderBy(asc(products.name));
  const initial = promotion && {
    title: promotion.title,
    description: promotion.description,
    badge: promotion.badge ?? "",
    productId: String(promotion.productId ?? ""),
    startsAt: dateInputValue(promotion.startsAt),
    endsAt: dateInputValue(promotion.endsAt),
    active: promotion.active,
  };

  return (
    <>
      <h1 className="mt-2 mb-5 break-words text-3xl font-bold tracking-tight">
        {promotion ? `Editar ${promotion.title}` : "Nueva promoción"}
      </h1>
      <PromotionForm key={id} id={promotion?.id ?? null} initial={initial} imageUrl={promotion?.imageUrl} products={options} />
    </>
  );
}
