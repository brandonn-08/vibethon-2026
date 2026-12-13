"use server";

import { and, eq, exists, gt, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { db, sessions, settings, users } from "@/db";
import { assertUser, AuthError } from "@/lib/auth";
import { parseMoneyToCents } from "@/lib/money";
import { hashPassword } from "@/lib/password";
import { STORE_KEYS, type StoreDetails } from "./fields";

export type SettingsState = { ok?: boolean; error?: string };

function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function actionError(error: unknown, message: string): SettingsState {
  if (error instanceof AuthError) return { error: error.message };
  console.error(message, error instanceof Error ? error.name : "Error desconocido");
  return { error: message };
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validWebUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

export async function saveIva(_prev: SettingsState, data: FormData): Promise<SettingsState> {
  try {
    await assertUser("admin");
    const points = parseMoneyToCents(field(data, "iva"));
    if (points === null || !Number.isSafeInteger(points) || points < 0 || points > 10000) {
      return { error: "Escribe un porcentaje de 0 a 100 con hasta dos decimales." };
    }

    const value = String(points);
    await db
      .insert(settings)
      .values({ key: "iva_rate_bp", value })
      .onConflictDoUpdate({ target: settings.key, set: { value } });

    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudo guardar el IVA.");
  }
}

export async function saveStoreDetails(_prev: SettingsState, data: FormData): Promise<SettingsState> {
  try {
    await assertUser("admin");
    if (STORE_KEYS.some((key) => typeof data.get(key) !== "string")) {
      return { error: "Vuelve a abrir el formulario y guarda los datos del local." };
    }

    const values = Object.fromEntries(STORE_KEYS.map((key) => [key, field(data, key)])) as StoreDetails;
    if (!values.store_name) return { error: "Escribe el nombre del local." };
    const year = Number(values.store_since);
    if (!/^\d{4}$/.test(values.store_since) || year < 1000 || year > new Date().getFullYear()) {
      return { error: "Escribe un año de apertura válido." };
    }
    if (values.store_email && !validEmail(values.store_email)) return { error: "Escribe un correo válido para el local." };
    const socials = [values.store_instagram, values.store_facebook, values.store_tiktok, values.store_youtube, values.store_x, values.store_reviews_url];
    if (!socials.every(validWebUrl)) {
      return { error: "Usa enlaces de redes sociales que empiecen por https:// o http://." };
    }

    await db
      .insert(settings)
      .values(STORE_KEYS.map((key) => ({ key, value: values[key] })))
      .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value` } });

    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudieron guardar los datos del local.");
  }
}

export async function createUser(_prev: SettingsState, data: FormData): Promise<SettingsState> {
  try {
    await assertUser("admin");
    const name = field(data, "name");
    const email = field(data, "email").toLowerCase();
    const role = field(data, "role");
    const password = data.get("password");
    if (!name) return { error: "Escribe el nombre del usuario." };
    if (!validEmail(email)) return { error: "Escribe un correo válido." };
    if (role !== "admin" && role !== "cajero") return { error: "Selecciona un rol válido." };
    if (typeof password !== "string" || password.length < 8) {
      return { error: "La contraseña debe tener al menos 8 caracteres." };
    }

    const [created] = await db
      .insert(users)
      .values({ name, email, role, passwordHash: hashPassword(password) })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!created) return { error: "Ya existe un usuario con ese correo." };

    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudo crear el usuario.");
  }
}

export async function toggleUserActive(id: number): Promise<SettingsState> {
  try {
    const actor = await assertUser("admin");
    if (!Number.isSafeInteger(id) || id < 1) return { error: "Usuario inválido." };
    if (actor.id === id) return { error: "No puedes desactivar tu propia cuenta." };

    const changed = await db.transaction(async (tx) => {
      // La cuenta que ejecuta el cambio debe seguir activa cuando se actualiza el otro usuario.
      const authorized = tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, actor.id), eq(users.active, true), eq(users.role, "admin")));
      const [updated] = await tx
        .update(users)
        .set({ active: sql`not ${users.active}` })
        .where(and(eq(users.id, id), exists(authorized)))
        .returning({ id: users.id });
      if (!updated) return false;

      const now = new Date();
      await tx.update(sessions).set({ expiresAt: now }).where(and(eq(sessions.userId, id), gt(sessions.expiresAt, now)));
      return true;
    });

    if (!changed) return { error: "El usuario ya no existe o tu cuenta perdió el acceso." };
    refresh();
    return { ok: true };
  } catch (error) {
    return actionError(error, "No se pudo cambiar el estado del usuario.");
  }
}
