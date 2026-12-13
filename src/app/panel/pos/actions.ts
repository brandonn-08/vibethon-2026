"use server";

import { refresh } from "next/cache";
import { assertUser, AuthError } from "@/lib/auth";
import type { PublicCreation } from "@/lib/creation-rules";
import { getCreation } from "@/lib/creations";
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
  /** Código de la creación recuperada con «Recuperar creación» (se cobra una sola vez). */
  creationCode?: string;
  /** Total que veía el cajero; si no coincide con el del servidor, se refrescan precios e IVA. */
  expectedTotalCents?: number;
}): Promise<{ ok: true; saleId: number; totalCents: number } | Fail> {
  try {
    const user = await assertUser();
    const { expectedTotalCents, ...saleInput } = input;
    const sale = await createPendingSale(user, saleInput);
    // Un precio o el IVA cambió con la caja abierta: la caja recibe los valores vigentes.
    if (expectedTotalCents !== undefined && expectedTotalCents !== sale.totalCents) refresh();
    return { ok: true, saleId: sale.id, totalCents: sale.totalCents };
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

/**
 * «Recuperar creación»: el cajero escribe o escanea el código del cliente (acepta
 * «ROS-7K2M», «7k2m» o la URL /creacion/ROS-7K2M). Devuelve la creación con precios
 * actuales; si no se puede cobrar, `message` dice por qué y no se agrega nada.
 */
export async function loadCreationAction(code: string): Promise<{ ok: true; creation: PublicCreation } | Fail> {
  try {
    await assertUser();
    const creation = await getCreation(code);
    if (!creation) return { ok: false, message: "No encontramos esa creación. Revisa el código." };
    if (creation.order) return { ok: false, message: `La creación ${creation.code} ya se cobró (pedido #${creation.order.orderNumber}).` };
    if (creation.expired) return { ok: false, message: `La creación ${creation.code} ya venció. Pide al cliente que la arme de nuevo.` };
    if (!creation.available) return { ok: false, message: `No alcanza para preparar ${creation.code}: ${creation.missing.join("; ")}. Sugiere cambiar el sabor.` };
    return { ok: true, creation };
  } catch (err) {
    return toFail(err);
  }
}
