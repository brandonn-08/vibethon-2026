"use server";

import { eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db, stockMovements, supplies, SUPPLY_UNITS } from "@/db";
import { assertUser, AuthError } from "@/lib/auth";
import { parseInteger } from "./quantity";

export type InventoryState = { ok?: boolean; error?: string };

class InventoryError extends Error {}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function isConstraintError(error: unknown, constraint: string): boolean {
  if (!(error instanceof Error)) return false;
  return error.message.includes(constraint) || isConstraintError(error.cause, constraint);
}

function actionError(error: unknown, fallback: string): InventoryState {
  if (error instanceof AuthError || error instanceof InventoryError) return { error: error.message };
  console.error(error);
  return { error: fallback };
}

async function recordMovement(type: "ingreso" | "ajuste", formData: FormData): Promise<InventoryState> {
  try {
    const user = await assertUser("admin");
    const supplyId = parseInteger(formData.get("supplyId"));
    const quantity = parseInteger(formData.get("quantity"));
    const note = field(formData, "note");
    if (!supplyId || supplyId < 1) return { error: "Selecciona un insumo." };
    if (type === "ingreso" && (quantity === null || quantity <= 0)) {
      return { error: "El ingreso debe ser una cantidad entera mayor que cero." };
    }
    if (quantity === null || quantity === 0) return { error: "Escribe una cantidad entera distinta de cero." };
    if (type === "ajuste" && !note) return { error: "Escribe el motivo del ajuste." };

    await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(supplies)
        .set({ stock: sql`${supplies.stock} + ${quantity}` })
        .where(eq(supplies.id, supplyId))
        .returning({ stock: supplies.stock });

      if (!updated) throw new InventoryError("El insumo ya no existe.");
      if (!Number.isSafeInteger(updated.stock)) throw new InventoryError("La cantidad supera el límite de stock.");
      await tx.insert(stockMovements).values({
        supplyId,
        type,
        quantity,
        stockAfter: updated.stock,
        userId: user.id,
        note: note || null,
      });
    });

    refresh();
    return { ok: true };
  } catch (error) {
    if (isConstraintError(error, "supplies_stock_nonneg")) {
      return { error: "El ajuste supera el stock disponible." };
    }
    return actionError(error, "No se pudo registrar el movimiento.");
  }
}

export async function addStockEntry(_prev: InventoryState, formData: FormData): Promise<InventoryState> {
  return recordMovement("ingreso", formData);
}

export async function adjustStock(_prev: InventoryState, formData: FormData): Promise<InventoryState> {
  return recordMovement("ajuste", formData);
}

export async function saveSupply(
  id: number | null,
  _prev: InventoryState,
  formData: FormData,
): Promise<InventoryState> {
  try {
    await assertUser("admin");
    if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return { error: "Insumo inválido." };

    const name = field(formData, "name");
    const unit = SUPPLY_UNITS.find((option) => option === formData.get("unit"));
    const minStock = parseInteger(formData.get("minStock"));
    if (!name) return { error: "Escribe el nombre del insumo." };
    if (!unit) return { error: "Selecciona una unidad válida." };
    if (minStock === null || minStock < 0) return { error: "El mínimo debe ser un entero mayor o igual a cero." };

    if (id === null) {
      await db.insert(supplies).values({ name, unit, minStock });
    } else {
      const [updated] = await db
        .update(supplies)
        .set({ name, unit, minStock })
        .where(eq(supplies.id, id))
        .returning({ id: supplies.id });
      if (!updated) return { error: "El insumo ya no existe." };
    }
  } catch (error) {
    if (isConstraintError(error, "supplies.name")) return { error: "Ya existe un insumo con ese nombre." };
    return actionError(error, "No se pudo guardar el insumo.");
  }

  refresh();
  if (id === null) redirect("/panel/inventario");
  return { ok: true };
}
