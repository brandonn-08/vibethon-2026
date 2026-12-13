import { asc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductImage } from "@/components/product-image";
import { categories, db, products, recipeItems } from "@/db";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { ToggleProduct } from "./controls";
import { fieldClass, positiveInteger, primaryClass, secondaryClass } from "./fields";

export const metadata: Metadata = { title: "Catálogo" };

export default function CatalogPage({ searchParams }: PageProps<"/panel/catalogo">) {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Catálogo</h1>
        <Link href="/panel/catalogo/nuevo" className={`inline-flex items-center ${primaryClass}`}>+ Nuevo producto</Link>
      </div>
      <Suspense fallback={<div className="skeleton mt-6 h-96" />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function searchText(value: string) {
  return value.toLocaleLowerCase("es-EC").normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

async function Catalog({ searchParams }: Pick<PageProps<"/panel/catalogo">, "searchParams">) {
  await requireUser("admin");
  const { cat, q } = await searchParams;
  const categoryId = positiveInteger(cat);
  const query = typeof q === "string" ? q.trim() : "";
  const needle = searchText(query);
  const [categoryOptions, rows] = await Promise.all([
    getCategories(),
    db
      .select({
        product: products,
        category: categories.name,
        recipeSize: sql<number>`(select count(*) from ${recipeItems} where ${recipeItems.productId} = ${products.id})`,
      })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(categoryId ? eq(products.categoryId, categoryId) : undefined)
      .orderBy(asc(categories.sortOrder), asc(products.name)),
  ]);
  const items = rows.filter(({ product }) =>
    searchText(`${product.name} ${product.description}`).includes(needle),
  );

  return (
    <>
      <form role="search" className="mt-5 grid gap-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
        <label className="grid gap-1.5 text-sm font-medium">
          Buscar producto
          <input name="q" type="search" defaultValue={query} placeholder="Nombre o descripción" className={fieldClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Categoría
          <select name="cat" defaultValue={categoryId ?? ""} className={fieldClass}>
            <option value="">Todas</option>
            {categoryOptions.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <button className={secondaryClass}>Buscar</button>
      </form>

      {items.length === 0 && (
        <p className="mt-6 rounded-2xl bg-surface-2 p-8 text-center text-muted">
          {categoryId || query ? "No hay productos que coincidan con estos filtros." : "Aún no hay productos."}
        </p>
      )}
      {items.length > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ product, category, recipeSize }) => (
            <li key={product.id} className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-start gap-4">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl">
                  <ProductImage src={product.imageUrl} category={category} alt={product.name} sizes="80px" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="break-words font-semibold">{product.name}</h2>
                  <p className="text-sm text-muted">{category}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="font-semibold tabular-nums">{formatMoney(product.priceCents)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${product.active ? "bg-brand/10 text-brand dark:text-brand-3" : "bg-surface-2 text-muted"}`}>
                      {product.active ? "Activo" : "Inactivo"}
                    </span>
                    {Number(recipeSize) === 0 && (
                      <span className="rounded-full bg-brand-3/30 px-2 py-0.5 text-xs font-medium">Receta incompleta</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-start gap-2 border-t border-border pt-3 text-sm">
                <Link href={`/panel/catalogo/${product.id}`} className={`inline-flex items-center ${secondaryClass}`} aria-label={`Editar ${product.name}`}>Editar</Link>
                <ToggleProduct id={product.id} name={product.name} active={product.active} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
