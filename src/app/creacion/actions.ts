"use server";

import type { CreationLine } from "@/lib/creation-rules";
import { createCreation } from "@/lib/creations";
import { SaleError } from "@/lib/sales";

/**
 * Sitio público (sin sesión): guarda el helado armado en «Arma tu helado» y devuelve su
 * código. La validación completa (productos del constructor, límites, receta y stock)
 * está en `createCreation`. Al terminar, llevar al cliente a /creacion/[code].
 */
export async function createCreationAction(
  lines: CreationLine[],
  name: string,
): Promise<{ ok: true; code: string } | { ok: false; message: string }> {
  try {
    const { code } = await createCreation({ lines, name });
    return { ok: true, code };
  } catch (err) {
    if (err instanceof SaleError) return { ok: false, message: err.message };
    console.error(err);
    return { ok: false, message: "No se pudo guardar tu helado. Intenta de nuevo." };
  }
}
