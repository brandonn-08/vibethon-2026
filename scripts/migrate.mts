/*
 * Cambios de esquema aplicados a mano (drizzle-kit push falla con las tablas que tienen CHECK).
 * Idempotente: se puede correr varias veces.
 *   npm run db:migrate-manual            → base de .env.local (Turso)
 *   npm run db:migrate-manual -- --local → local.db
 */
import { createClient } from "@libsql/client";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
const local = process.argv.includes("--local");
const client = createClient(
  local
    ? { url: "file:local.db" }
    : { url: process.env.TURSO_DATABASE_URL ?? "file:local.db", authToken: process.env.TURSO_AUTH_TOKEN },
);

async function hasColumn(table: string, column: string) {
  const r = await client.execute(`select 1 from pragma_table_info('${table}') where name = '${column}'`);
  return r.rows.length > 0;
}

const ready = await client.execute(`select 1 from sqlite_master where type = 'table' and name = 'sales'`);
if (ready.rows.length === 0) {
  console.log("Base vacía: usa npm run db:push y npm run db:seed (ya incluyen estos cambios).");
  process.exit(0);
}

// 2026-12-12 · Código de creación + seguimiento del pedido.
await client.execute(`create table if not exists creations (
  code text primary key not null,
  name text not null,
  created_at integer not null default (unixepoch()),
  expires_at integer not null
)`);
await client.execute(`create index if not exists creations_expires_idx on creations (expires_at)`);
await client.execute(`create table if not exists creation_items (
  creation_code text not null references creations(code) on delete cascade,
  product_id integer not null references products(id),
  quantity integer not null,
  primary key (creation_code, product_id),
  constraint creation_items_qty_pos check (quantity > 0)
)`);
if (!(await hasColumn("sales", "track_token"))) await client.execute(`alter table sales add column track_token text`);
if (!(await hasColumn("sales", "creation_code")))
  await client.execute(`alter table sales add column creation_code text references creations(code)`);
await client.execute(`create unique index if not exists sales_track_token_uq on sales (track_token)`);
await client.execute(
  `create unique index if not exists sales_creation_paid_uq on sales (creation_code) where status = 'pagada'`,
);

console.log(`✓ Esquema al día (${local ? "local.db" : "base de .env.local"})`);
