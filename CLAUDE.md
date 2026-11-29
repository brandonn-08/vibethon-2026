@AGENTS.md

# VIBETHON 2026: guía del proyecto

Hackathon de 72 h (11 dic 12:00 PM → 13 dic 11:59 PM). Prioridad: **una demo funcional y desplegada**, no código perfecto. Responder en español.

## Stack (obligatorio por las bases)
- **Next.js 16** (App Router, `src/`, TypeScript) con **Cache Components activado** (`cacheComponents: true`).
  - Las lecturas a la base sin caché deben ir dentro de un `<Suspense>` (ver `ItemList` en `src/app/page.tsx`); si no, sale el error *blocking-route*.
  - Ante dudas de API, leer `node_modules/next/dist/docs/` antes de escribir código: esta versión cambia cosas.
- **Turso** (libSQL) con **Drizzle ORM**: esquema en `src/db/schema.ts`, cliente en `src/db/index.ts` (solo servidor).
- **Tailwind CSS v4**.
- **Vercel** para el despliegue.

## Comandos
- `npm run dev`: servidor local en http://localhost:3000
- `npm run build`: compilar (correrlo antes de cada push importante)
- `npm run typecheck` / `npm run lint`
- `npm run db:push`: aplica `schema.ts` a la base (local o Turso según `.env.local`)
- `npm run db:studio`: explorador visual de la base

## Base de datos
- Sin `.env.local`, se usa `file:local.db` (SQLite local, ignorado por git).
- Con `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` en `.env.local`, se usa Turso.
- Para cambiar el modelo: editar `src/db/schema.ts`, luego `npm run db:push`.

## Convenciones
- Mutaciones con Server Actions en `src/app/actions.ts` (llamar `refresh()` al final).
- API REST en `src/app/api/*/route.ts` cuando haga falta un endpoint (ej. para IA o integraciones).
- Componentes de servidor por defecto; `"use client"` solo cuando haya interactividad.
- Nunca subir `.env*` excepto `.env.example`.

## Entregables (hasta el 13 dic, 11:59 PM)
1. Repositorio público en GitHub.
2. Video: 2 min de pitch + 2 min de demo funcional (confirmar con organizadores si es un solo archivo de 4 min o dos separados).

## Evento
- Organiza IEEE Computer Society (CS Tech Week / TECHX Consejo Andino). 100% virtual.
- La problemática se anuncia por el grupo de WhatsApp oficial y el Discord de CS Tech Week.
- Pitch: problema → solución → demo → impacto. Es un "evento de inteligencia artificial": integrar IA en la solución suma.
