<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# VIBETHON 2026: reglas del proyecto (para todos los agentes)

Este archivo lo leen **Claude Code** (vía `CLAUDE.md`) y **Codex**. Responder siempre en español.

Hackathon de 72 h: **vie 11 dic 00:00 (según WhatsApp; el afiche decía 12:00 PM) → dom 13 dic 11:59 PM**. Prioridad: **una demo funcional y desplegada**, no código perfecto.

## Roles y coordinación (OBLIGATORIO)

- **Claude es el líder técnico.** Decide la arquitectura, el esquema de la base y el orden de las tareas, y revisa el trabajo.
- **Codex implementa tareas del `PLAN.md`** y continúa cuando Claude no está disponible.
- **`PLAN.md` es la única fuente de verdad** del trabajo pendiente. Antes de empezar, léelo completo.

### Si eres Codex
1. Lee `PLAN.md`. Toma **solo** la primera tarea con estado `[ ]` asignada a `Codex` (o a `Cualquiera`).
2. Cámbiala a `[~]` y pon tu nombre en "En curso" antes de empezar.
3. Haz **exactamente** lo que dice la tarea. No cambies la arquitectura, el esquema de la base ni archivos fuera del alcance de la tarea. Si crees que algo del plan está mal, **no lo cambies**: anótalo en la sección "Notas para Claude" del `PLAN.md`.
4. Verifica con los comandos de la sección "Cómo verificar" de la tarea (como mínimo `npm run build`).
5. Márcala `[x]`, escribe 1-2 líneas en "Registro" (qué hiciste, qué archivos tocaste) y haz commit con un mensaje claro.
6. Sigue con la siguiente tarea. Si no quedan tareas para ti, detente y avísale al usuario.

### Si eres Claude
- Al volver a la sesión: lee `PLAN.md` (Registro y Notas para Claude) y `git log`/`git diff` para revisar lo que hizo Codex antes de seguir.
- Escribe tareas **pequeñas y concretas** (≤ 1 h): archivos a tocar, comportamiento esperado y cómo verificarlo.

## Stack (obligatorio por las bases del evento)
- **Next.js 16** (App Router, `src/`, TypeScript) con **Cache Components activado** (`cacheComponents: true`).
  - Las lecturas a la base sin caché deben ir dentro de `<Suspense>` (ver `ItemList` en `src/app/page.tsx`); si no, sale el error *blocking-route*.
  - Los Route Handlers `GET` que leen la base deben llamar `await connection()` (de `next/server`) para no prerenderizarse en el build (ver `src/app/api/health/route.ts`).
  - Ante dudas de API, leer `node_modules/next/dist/docs/` antes de escribir código.
- **Turso** (libSQL) + **Drizzle ORM**: esquema en `src/db/schema.ts`, cliente en `src/db/index.ts` (solo servidor, usa `server-only`).
- **Tailwind CSS v4**.
- **Vercel**: cada push a `main` despliega a producción (https://vibethon-2026.vercel.app).

## Comandos
- `npm run dev`: servidor local en http://localhost:3000
- `npm run build`: compilar (**obligatorio antes de cada commit**)
- `npm run typecheck` / `npm run lint`
- `npm run db:push`: aplica `src/db/schema.ts` a la base indicada en `.env.local` (Turso)
- `npm run db:studio`: explorador visual de la base

## Base de datos
- `.env.local` apunta a Turso (producción). **Cuidado:** local y producción comparten la misma base.
- Para cambiar el modelo: editar `src/db/schema.ts` → `npm run db:push` → luego commit/push. **Solo Claude cambia el esquema** salvo que una tarea del plan lo indique.
- Nunca borrar tablas ni datos sin que el usuario lo pida.

## Convenciones
- Mutaciones con Server Actions (`"use server"`) y `refresh()` al final.
- Endpoints REST en `src/app/api/*/route.ts` cuando hagan falta (IA, integraciones).
- Componentes de servidor por defecto; `"use client"` solo para interactividad.
- Si se usa IA en la app: la API key va en `ANTHROPIC_API_KEY` (servidor), **nunca** en componentes cliente.
- Nunca subir `.env*` excepto `.env.example`. Nunca escribir tokens o keys en el código ni en el `PLAN.md`.
- Commits pequeños, en inglés o español, describiendo el cambio.

## Entregables (hasta el dom 13 dic, 11:59 PM)
1. Repositorio público en GitHub: https://github.com/brandonn-08/vibethon-2026
2. Video: 2 min de pitch + 2 min de demo funcional (confirmar si es un solo archivo de 4 min o dos).
