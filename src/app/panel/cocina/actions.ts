"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, KITCHEN_STATUSES, sales, type KitchenStatus } from "@/db";
import { assertUser, AuthError } from "@/lib/auth";

export async function setKitchenStatus(saleId: number, status: KitchenStatus): Promise<{ error?: string }> {
  try {
    await assertUser();
    if (!Number.isSafeInteger(saleId) || saleId < 1 || !KITCHEN_STATUSES.includes(status)) {
      return { error: "El pedido o el estado no es válido." };
    }
    const [updated] = await db
      .update(sales)
      .set({ kitchenStatus: status, kitchenUpdatedAt: new Date() })
      .where(and(eq(sales.id, saleId), eq(sales.status, "pagada")))
      .returning({ id: sales.id });
    if (!updated) return { error: "El pedido ya no está disponible en cocina." };

    refresh();
    return {};
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    console.error(error);
    return { error: "No se pudo actualizar el pedido." };
  }
}
