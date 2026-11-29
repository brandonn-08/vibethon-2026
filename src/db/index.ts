import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

// En local usa un archivo SQLite (file:local.db), así no hace falta Turso para desarrollar.
// En Vercel, define TURSO_DATABASE_URL (libsql://...) y TURSO_AUTH_TOKEN.
const client = createClient({
  url: process.env.TURSO_DATABASE_URL ?? "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
export * from "./schema";
