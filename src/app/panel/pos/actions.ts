"use server";

import { refresh } from "next/cache";
import { assertUser, AuthError } from "@/lib/auth";
import type { Discount } from "@/lib/money";
import {
  attemptPayment,
  cancelSale,
  createPendingSale,
  loyaltyByIdNumber,
  type CustomerInput,
  type PaymentInput,
  type PaymentResult,
  SaleError,
} from "@/lib/sales";

type Fail = { ok: false; message: string };

function toFail(err: unknown): Fail {
  if (err instanceof SaleError || err instanceof AuthError) return { ok: false, message: err.message };
  console.error(err);
  return { ok: false, message: "Ocurrió un error inesperado. Intenta de nuevo." };
}

export async function startSaleAction(input: {
  items: { productId: number; quantity: number }[];
  discount: Discount;
  customer: CustomerInput;
  redeemReward?: boolean;
}): Promise<{ ok: true; saleId: number } | Fail> {
  try {
    const user = await assertUser();
    const saleId = await createPendingSale(user, input);
    return { ok: true, saleId };
  } catch (err) {
    return toFail(err);
  }
}

export async function payAction(saleId: number, payment: PaymentInput): Promise<PaymentResult> {
  try {
    const user = await assertUser();
    const result = await attemptPayment(user, saleId, payment);
    if (result.ok) refresh(); // stock y disponibilidad cambiaron
    return result;
  } catch (err) {
    return toFail(err);
  }
}

export async function cancelSaleAction(saleId: number): Promise<{ ok: boolean }> {
  try {
    await assertUser();
    await cancelSale(saleId);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Programa de puntos: compras del cliente y premios disponibles (solo lectura). */
export async function loyaltyLookupAction(idNumber: string) {
  try {
    await assertUser();
    const id = String(idNumber ?? "").trim();
    if (!/^[A-Za-z0-9]{5,20}$/.test(id)) return null;
    return await loyaltyByIdNumber(id);
  } catch {
    return null;
  }
}
