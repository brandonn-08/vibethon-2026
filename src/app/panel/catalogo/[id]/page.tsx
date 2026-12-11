import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db, products, recipeItems, supplies } from "@/db";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { RecipeForm, RemoveRecipeItem } from "../controls";
import { positiveInteger } from "../fields";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Editar producto" };

export default function EditProductPage({ params }: PageProps<"/panel/catalogo/[id]">) {
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/panel/catalogo" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline dark:text-brand-3">← Catálogo</Link>
      <Suspense fallback={<div className="skeleton mt-5 h-96" />}>
        <EditProduct params={params} />
      </Suspense>
    </div>
  );
}

async function EditProduct({ params }: Pick<PageProps<"/panel/catalogo/[id]">, "params">) {
  await requireUser("admin");
  const id = positiveInteger((await params).id);
  if (!id) notFound();

  const [product] = await db.select().from(products).where(eq(products.id, id));
  if (!product) notFound();

  const [categories, recipe, activeSupplies] = await Promise.all([
    getCategories(),
    db
      .select({ id: supplies.id, name: supplies.name, unit: supplies.unit, quantity: recipeItems.quantity })
      .from(recipeItems)
      .innerJoin(supplies, eq(supplies.id, recipeItems.supplyId))
      .where(eq(recipeItems.productId, id))
      .orderBy(asc(supplies.name)),
    db
      .select({ id: supplies.id, name: supplies.name, unit: supplies.unit })
      .from(supplies)
      .where(eq(supplies.active, true))
      .orderBy(asc(supplies.name)),
  ]);

  return (
    <>
      <h1 className="mt-2 break-words text-3xl font-bold tracking-tight">Editar {product.name}</h1>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <ProductForm key={id} product={product} categories={categories} />

        <section className="grid gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-6">
          <div>
            <h2 className="text-xl font-semibold">Receta</h2>
            <p className="mt-1 text-sm text-muted">Insumos consumidos por cada unidad vendida.</p>
          </div>
          {recipe.length === 0 ? (
            <p className="rounded-xl bg-surface-2 p-4 text-sm text-muted">Este producto aún no tiene insumos.</p>
          ) : (
            <ul className="divide-y divide-border">
              {recipe.map(({ id: supplyId, name, quantity, unit }) => (
                <li key={supplyId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium">{name}</p>
                    <p className="text-sm text-muted">{quantity} {unit}</p>
                  </div>
                  <RemoveRecipeItem productId={id} supplyId={supplyId} name={name} />
                </li>
              ))}
            </ul>
          )}
          <RecipeForm productId={id} supplies={activeSupplies} />
        </section>
      </div>
    </>
  );
}
