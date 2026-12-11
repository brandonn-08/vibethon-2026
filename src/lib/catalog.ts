import "server-only";
import { asc, eq } from "drizzle-orm";
import { categories, db, products, recipeItems, supplies } from "@/db";

export type PosProduct = {
  id: number;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  categoryId: number;
  categoryName: string;
  categoryKind: string;
  featured: boolean;
  /** Unidades que se pueden preparar con el stock actual (null = sin receta). */
  available: number | null;
};

/** Productos activos con su disponibilidad calculada a partir de la receta. */
export async function getActiveProductsWithAvailability(): Promise<PosProduct[]> {
  const [rows, recipe] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        description: products.description,
        priceCents: products.priceCents,
        imageUrl: products.imageUrl,
        categoryId: products.categoryId,
        categoryName: categories.name,
        categoryKind: categories.kind,
        featured: products.featured,
      })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(eq(products.active, true))
      .orderBy(asc(categories.sortOrder), asc(products.name)),
    db
      .select({ productId: recipeItems.productId, qty: recipeItems.quantity, stock: supplies.stock })
      .from(recipeItems)
      .innerJoin(supplies, eq(supplies.id, recipeItems.supplyId)),
  ]);

  const avail = new Map<number, number>();
  for (const r of recipe) {
    const can = Math.floor(r.stock / r.qty);
    avail.set(r.productId, Math.min(avail.get(r.productId) ?? Infinity, can));
  }
  return rows.map((p) => ({ ...p, available: avail.has(p.id) ? avail.get(p.id)! : null }));
}

export async function getCategories() {
  return db.select().from(categories).orderBy(asc(categories.sortOrder));
}
