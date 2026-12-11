"use server";

import { refresh } from "next/cache";
import { assertUser, AuthError } from "@/lib/auth";
import { SaleError, voidInvoice } from "@/lib/sales";

export type VoidState = { ok?: boolean; error?: string };

export async function voidInvoiceAction(invoiceId: number, _prev: VoidState, formData: FormData): Promise<VoidState> {
  try {
    const user = await assertUser("admin"); // anular es solo para administradores
    await voidInvoice(user, invoiceId, String(formData.get("reason") ?? ""));
    refresh();
    return { ok: true };
  } catch (err) {
    if (err instanceof SaleError || err instanceof AuthError) return { error: err.message };
    console.error(err);
    return { error: "No se pudo anular la factura." };
  }
}
