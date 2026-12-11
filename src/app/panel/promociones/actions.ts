"use server";

import { eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db, products, promotions } from "@/db";
import { assertUser, AuthError } from "@/lib/auth";
import { ImageUploadError, verifyImageUrl } from "@/lib/blob";
import { BADGE_MAX_LENGTH, parseId, promotionDate } from "./fields";

export type PromotionState = { ok?: boolean; error?: string };

function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function actionError(error: unknown, message: string): PromotionState {
  if (error instanceof AuthError || error instanceof ImageUploadError) return { error: error.message };
  console.error(error);
  return { error: message };
}

export async function savePromotion(
  id: number | null,
  _prev: PromotionState,
  data: FormData,
): Promise<PromotionState> {
  try {
    await assertUser("admin");
    if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return { error: "Promoción inválida." };

    const title = field(data, "title");
    const description = field(data, "description");
    const badge = field(data, "badge");
    if (!title) return { error: "Escribe el título de la promoción." };
    if (badge.length > BADGE_MAX_LENGTH) return { error: `La etiqueta admite hasta ${BADGE_MAX_LENGTH} caracteres.` };

    const start = field(data, "startsAt");
    const end = field(data, "endsAt");
    const startsAt = start ? promotionDate(start) : null;
    const endsAt = end ? promotionDate(end, true) : null;
    if ((start && !startsAt) || (end && !endsAt)) return { error: "Ingresa fechas válidas." };
    if (startsAt && endsAt && startsAt > endsAt) {
      return { error: "La fecha de fin debe ser igual o posterior a la fecha de inicio." };
    }

    const product = field(data, "productId");
    const productId = product ? parseId(product) : null;
    if (product && productId === null) return { error: "Selecciona un producto válido." };
    if (productId !== null) {
      const [related] = await db.select({ id: products.id }).from(products).where(eq(products.id, productId));
      if (!related) return { error: "Ese producto ya no existe." };
    }

    const reference = field(data, "imageReference");
    const imageUrl = reference ? verifyImageUrl(reference) : null;
    if (reference && !imageUrl) return { error: "Vuelve a seleccionar la imagen." };

    const values = {
      title, description, badge: badge || null, productId, startsAt, endsAt,
      active: data.get("active") === "on",
    };

    if (id === null) {
      await db.insert(promotions).values({ ...values, imageUrl });
    } else {
      const [updated] = await db
        .update(promotions)
        .set({ ...values, ...(imageUrl ? { imageUrl } : {}) })
        .where(eq(promotions.id, id))
        .returning({ id: promotions.id });
      if (!updated) return { error: "Esa promoción ya no existe." };
    }
  } catch (error) {
    return actionError(error, "No se pudo guardar la promoción.");
  }

  refresh();
  if (id === null) redirect("/panel/promociones");
  return { ok: true };
}

export async function togglePromotionActive(id: number): Promise<PromotionState> {
  try {
    await assertUser("admin");
    if (!Number.isSafeInteger(id) || id < 1) return { error: "Promoción inválida." };

    const [updated] = await db
      .update(promotions)
      .set({ active: sql`not ${promotions.active}` })
      .where(eq(promotions.id, id))
      .returning({ id: promotions.id });
    if (!updated) return { error: "Esa promoción ya no existe." };

    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudo cambiar el estado de la promoción.");
  }
}
