# VIBETHON 2026

Proyecto para la VIBETHON 2026 (IEEE Computer Society). Stack: **Next.js 16 · Turso · Drizzle ORM · Tailwind CSS · Vercel**.

> El problema se revela el día del reto. Esta es la plantilla base.

## Desarrollo local

```bash
npm install
npm run db:push   # crea las tablas en local.db
npm run dev       # http://localhost:3000
```

Sin configuración extra, la app usa una base SQLite local (`local.db`).

## Conectar Turso

```bash
turso db create vibethon
turso db show vibethon --url        # -> TURSO_DATABASE_URL
turso db tokens create vibethon     # -> TURSO_AUTH_TOKEN
```

Copia `.env.example` a `.env.local`, pega los valores y ejecuta `npm run db:push`.

## Desplegar en Vercel

1. Sube el repo a GitHub (público, es requisito del reto).
2. Impórtalo en Vercel.
3. En *Settings → Environment Variables* agrega `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`.
4. Tras desplegar, abre `/api/health` para comprobar la conexión con la base.

## Estructura

```
src/
  app/
    page.tsx          # página principal (CRUD de ejemplo)
    actions.ts        # Server Actions (crear / editar / borrar)
    api/items/        # API REST de ejemplo
    api/health/       # chequeo de conexión a la base
  db/
    schema.ts         # tablas (Drizzle)
    index.ts          # cliente de Turso
drizzle.config.ts     # config de drizzle-kit
```
