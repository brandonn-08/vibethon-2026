import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, sessions, users } from "@/db";

/*
 * Sesiones en base de datos (tabla `sessions`).
 * - La cookie guarda un token aleatorio; la base guarda solo su SHA-256.
 * - Cada Server Action vuelve a validar sesión y rol (no basta con ocultar botones).
 */

export const SESSION_COOKIE = "rosinelda_session";
const SESSION_DAYS = 7;

export type Role = "admin" | "cajero";
export type SessionUser = { id: number; name: string; email: string; role: Role };

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

/** Usuario actual o null. Deduplicado por request con React cache(). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, sql`(unixepoch())`), eq(users.active, true)),
    )
    .limit(1);
  return row ?? null;
});

/** Para páginas: redirige a /login si no hay sesión, o al panel si el rol no alcanza. */
export async function requireUser(role?: Role): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (role === "admin" && user.role !== "admin") redirect("/panel?error=permiso");
  return user;
}

export class AuthError extends Error {}

/** Para Server Actions / API: lanza error en vez de redirigir. */
export async function assertUser(role?: Role): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Tu sesión expiró. Vuelve a iniciar sesión.");
  if (role === "admin" && user.role !== "admin") {
    throw new AuthError("Solo un administrador puede hacer esto.");
  }
  return user;
}
