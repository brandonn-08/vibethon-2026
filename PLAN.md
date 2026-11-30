# PLAN.md: tablero de trabajo VIBETHON 2026

> Fuente única de verdad del trabajo. **Claude** (líder) escribe y prioriza las tareas; **Codex** las implementa en orden.
> Reglas completas en `AGENTS.md` → "Roles y coordinación".

**Estados:** `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada (explicar en Notas para Claude)

---

## 🎯 El reto

_(Se completa el vie 11 dic, 12:00 PM, cuando se publique la problemática.)_

- **Problemática:** —
- **Nuestra solución (1 frase):** —
- **Usuario objetivo:** —
- **Función estrella para la demo:** —
- **¿Usa IA dentro de la app?:** — (solo si encaja con el problema)

## 🧱 Decisiones técnicas

_(Las toma Claude. Codex no las cambia; si no está de acuerdo, lo anota en "Notas para Claude".)_

- Esquema de la base: ver `src/db/schema.ts`
- —

---

## ✅ Tareas

<!--
Formato de cada tarea (Claude):

### T-XX · Título corto
- **Estado:** [ ]
- **Asignada a:** Codex | Claude | Cualquiera
- **Prioridad:** P0 (demo no funciona sin esto) | P1 (importante) | P2 (si sobra tiempo)
- **Archivos:** rutas que se pueden tocar
- **Qué hacer:** pasos concretos y comportamiento esperado
- **Cómo verificar:** comandos / qué ver en el navegador (siempre incluye `npm run build`)
-->

### T-00 · Preparación antes del evento
- **Estado:** [x]
- **Asignada a:** Claude
- **Prioridad:** P0
- **Qué se hizo:** plantilla Next.js 16 + Turso + Drizzle + Tailwind, repo público en GitHub, despliegue en Vercel con `/api/health` conectada.

_(Las tareas del reto se agregan aquí el viernes.)_

---

## 🔄 En curso

| Tarea | Quién | Desde |
|---|---|---|
| — | — | — |

## 📝 Notas para Claude

_(Codex escribe aquí dudas, bloqueos o desacuerdos con el plan.)_

- —

## 📜 Registro

_(1-2 líneas por tarea terminada: fecha/hora, quién, qué se hizo, archivos tocados.)_

- 2026-11-29 · Claude · T-00 plantilla, GitHub y Vercel listos.

---

## 🗓️ Plan de 72 h (guía)

| Bloque | Objetivo |
|---|---|
| **Vie 12:00–14:00** | Leer el reto, elegir **una** idea, definir esquema y tareas en este archivo |
| **Vie 14:00–24:00** | MVP funcional y **desplegado** (flujo principal de punta a punta) |
| **Sáb** | Función estrella (IA si aplica), pulir UI, datos de demo realistas |
| **Dom 00:00–12:00** | Solo arreglar bugs y pulir; **congelar features al mediodía** |
| **Dom 12:00–20:00** | Guion de pitch, grabar demo y pitch, README final |
| **Dom 20:00–23:59** | Entregar con margen (no esperar al último minuto) |

## 📋 Checklist de entrega

- [ ] App desplegada y funcionando en https://vibethon-2026.vercel.app
- [ ] Datos de demo cargados (sin registros de prueba tipo "Hola desde Turso")
- [ ] README actualizado: problema, solución, cómo correrlo, link a la demo
- [ ] Repo público con el último commit subido
- [ ] Video pitch (2 min) grabado
- [ ] Video demo (2 min) grabado
- [ ] Formulario de entrega enviado
