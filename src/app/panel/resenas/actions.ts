"use server";

import { eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, reviews } from "@/db";
import { assertUser, AuthError } from "@/lib/auth";

export type ReviewState = { ok?: boolean; error?: string };

function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function actionError(error: unknown, message: string): ReviewState {
  if (error instanceof AuthError) return { error: error.message };
  console.error(error);
  return { error: message };
}

/** Agrega una reseña real copiada del perfil público de Google Maps. */
export async function addReview(_prev: ReviewState, data: FormData): Promise<ReviewState> {
  try {
    await assertUser("admin");
    // Sin datos de personas reales (bases del evento): el autor va anónimo por defecto.
    const author = field(data, "author") || "Cliente de Google";
    const text = field(data, "text");
    const whenLabel = field(data, "whenLabel");
    const stars = Number(field(data, "stars"));
    if (author.length > 40) return { error: "El nombre admite hasta 40 caracteres." };
    if (!text) return { error: "Pega el texto de la reseña." };
    if (text.length > 400) return { error: "La reseña admite hasta 400 caracteres." };
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { error: "Elige de 1 a 5 estrellas." };
    if (whenLabel.length > 30) return { error: "La fecha admite hasta 30 caracteres." };

    await db.insert(reviews).values({ author, text, stars, whenLabel: whenLabel || null });
  } catch (error) {
    return actionError(error, "No se pudo guardar la reseña.");
  }
  refresh();
  return { ok: true };
}

/** Muestra u oculta una reseña en el sitio (nunca se borra). */
export async function toggleReviewActive(id: number): Promise<ReviewState> {
  try {
    await assertUser("admin");
    if (!Number.isSafeInteger(id) || id < 1) return { error: "Reseña inválida." };
    const [updated] = await db
      .update(reviews)
      .set({ active: sql`not ${reviews.active}` })
      .where(eq(reviews.id, id))
      .returning({ id: reviews.id });
    if (!updated) return { error: "Esa reseña ya no existe." };
  } catch (error) {
    return actionError(error, "No se pudo cambiar la reseña.");
  }
  refresh();
  return { ok: true };
}
