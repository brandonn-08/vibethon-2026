"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { categories, db, products, recipeItems, supplies } from "@/db";
import { assertUser, AuthError } from "@/lib/auth";
import { ImageUploadError, verifyImageUrl } from "@/lib/blob";
import { parseMoneyToCents } from "@/lib/money";
import { positiveInteger } from "./fields";

export type CatalogState = { error?: string; ok?: boolean };

function textField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

const NO_RECIPE = "Agrega al menos un insumo a la receta antes de activar el producto.";

/** Un producto sin receta no descuenta inventario: no puede estar activo ni venderse. */
async function hasRecipe(productId: number) {
  const [row] = await db
    .select({ id: recipeItems.productId })
    .from(recipeItems)
    .where(eq(recipeItems.productId, productId))
    .limit(1);
  return Boolean(row);
}

function actionError(error: unknown, fallback: string): CatalogState {
  if (error instanceof AuthError || error instanceof ImageUploadError) return { error: error.message };
  console.error(error);
  return { error: fallback };
}

export async function saveProduct(
  id: number | null,
  _prev: CatalogState,
  formData: FormData,
): Promise<CatalogState> {
  let productId = id;

  try {
    await assertUser("admin");
    if (id !== null && !positiveInteger(id)) return { error: "Producto inválido." };

    const name = textField(formData, "name");
    const description = textField(formData, "description");
    const categoryId = positiveInteger(textField(formData, "categoryId"));
    const priceCents = parseMoneyToCents(textField(formData, "price"));
    if (!name) return { error: "Escribe el nombre del producto." };
    if (!categoryId) return { error: "Selecciona una categoría." };
    if (priceCents === null || !Number.isSafeInteger(priceCents)) {
      return { error: "Escribe un precio válido con hasta dos decimales." };
    }

    const [category] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, categoryId));
    if (!category) return { error: "Esa categoría ya no existe." };

    const reference = textField(formData, "imageReference");
    const imageUrl = reference ? verifyImageUrl(reference) : null;
    if (reference && !imageUrl) return { error: "Vuelve a seleccionar la imagen." };

    const values = {
      name,
      description,
      categoryId,
      priceCents,
      featured: formData.get("featured") === "on",
      active: formData.get("active") === "on",
    };

    if (id === null) {
      // Un producto nuevo aún no tiene receta: nace inactivo y se activa al completarla.
      const [created] = await db
        .insert(products)
        .values({ ...values, active: false, imageUrl })
        .returning({ id: products.id });
      productId = created.id;
    } else {
      if (values.active && !(await hasRecipe(id))) return { error: NO_RECIPE };
      const [updated] = await db
        .update(products)
        .set({ ...values, ...(imageUrl ? { imageUrl } : {}), updatedAt: new Date() })
        .where(eq(products.id, id))
        .returning({ id: products.id });
      if (!updated) return { error: "Ese producto ya no existe." };
    }
  } catch (error) {
    return actionError(error, "No se pudo guardar el producto.");
  }

  refresh();
  if (id === null) redirect(`/panel/catalogo/${productId}`);
  return { ok: true };
}

export async function toggleProductActive(id: number): Promise<CatalogState> {
  try {
    await assertUser("admin");
    if (!positiveInteger(id)) return { error: "Producto inválido." };

    const [current] = await db.select({ active: products.active }).from(products).where(eq(products.id, id));
    if (!current) return { error: "Ese producto ya no existe." };
    if (!current.active && !(await hasRecipe(id))) return { error: NO_RECIPE };

    const [updated] = await db
      .update(products)
      .set({ active: sql`not ${products.active}`, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning({ id: products.id });
    if (!updated) return { error: "Ese producto ya no existe." };

    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudo cambiar el estado del producto.");
  }
}

export async function upsertRecipeItem(
  productId: number,
  supplyId: number | null,
  quantity: number | null,
): Promise<CatalogState> {
  try {
    await assertUser("admin");
    if (!positiveInteger(productId)) return { error: "Producto inválido." };
    if (supplyId === null || !positiveInteger(supplyId)) return { error: "Selecciona un insumo." };
    if (quantity === null || !positiveInteger(quantity)) return { error: "Escribe una cantidad entera mayor que cero." };

    const saved = await db.transaction(async (tx) => {
      const [supply] = await tx
        .select({ id: supplies.id })
        .from(supplies)
        .where(and(eq(supplies.id, supplyId), eq(supplies.active, true)));
      if (!supply) return false;

      await tx
        .insert(recipeItems)
        .values({ productId, supplyId, quantity })
        .onConflictDoUpdate({ target: [recipeItems.productId, recipeItems.supplyId], set: { quantity } });
      // updated_at marca también el último cambio de receta (lo usa `npm run db:check`).
      await tx.update(products).set({ updatedAt: new Date() }).where(eq(products.id, productId));
      return true;
    });
    if (!saved) return { error: "Selecciona un insumo activo." };

    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudo guardar el insumo en la receta.");
  }
}

export async function removeRecipeItem(productId: number, supplyId: number): Promise<CatalogState> {
  try {
    await assertUser("admin");
    if (!positiveInteger(productId) || !positiveInteger(supplyId)) {
      return { error: "El insumo de la receta es inválido." };
    }

    const result = await db.transaction(async (tx) => {
      const [product] = await tx.select({ active: products.active }).from(products).where(eq(products.id, productId));
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)` })
        .from(recipeItems)
        .where(eq(recipeItems.productId, productId));
      if (product?.active && Number(n) <= 1) return false;
      await tx.delete(recipeItems).where(and(eq(recipeItems.productId, productId), eq(recipeItems.supplyId, supplyId)));
      await tx.update(products).set({ updatedAt: new Date() }).where(eq(products.id, productId));
      return true;
    });
    if (!result) return { error: "Es el último insumo de un producto activo: desactívalo antes de vaciar la receta." };
    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudo quitar el insumo de la receta.");
  }
}
