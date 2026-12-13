# PLAN.md: tablero de trabajo VIBETHON 2026

> Fuente única de verdad del trabajo. **Claude** (líder) escribe y prioriza las tareas; **Codex** las implementa en orden.
> Reglas completas en `AGENTS.md` → "Roles y coordinación".

## 🙋 Pendientes del usuario (no de los agentes)

1. [ ] **Hoy:** hacer una venta completa desde https://vibethon-2026.vercel.app (filtro de admisión). Entrar como Cajero (las cuentas demo se llenan con un toque), cobrar y abrir la factura. Fijarse cuánto tarda «Procesando pago…».
2. [ ] **Día de la grabación:** correr `npm run db:demo-day` dos veces separadas por unas horas, luego `npm run db:check` (debe decir 13/13). Si se ensaya el canje, correr `npm run db:demo-loyalty`.
3. [ ] **Grabar el video** (2 a 4 min) sobre la URL de producción, siguiendo `docs/pitch.md`. Ensayar una vez con cronómetro antes.
4. [ ] **Enviar el formulario de entrega** cuando lo habiliten (cierra el dom 13 dic, 11:59 PM).

### 🗓️ Horario del domingo 13 dic (acordado con el usuario)
| Hora | Qué |
|---|---|
| 5:00–6:00 AM | Retomar con Claude: revisar producción, `npm run db:demo-day` (1.ª vez), lista de arreglos para el video. |
| hasta 12:00 PM | **Congelamiento**: última línea de código con funciones nuevas. |
| hasta 2:00 PM | **Correcciones de la evaluación simulada** (PDF del jurado, 86/100): errores de caja confirmados en el código. Acordado con el usuario. |
| ~3:00 PM | `npm run db:demo-day` (2.ª vez) → `npm run db:check` (13/13) → `npm run db:demo-loyalty` si se muestra el canje. |
| 3:00–6:00 PM | Ensayo con cronómetro y grabación en la URL de producción (2:00–4:00). Antes de grabar solo arreglos de errores visibles. |
| ~6:00 PM | Subir a YouTube como **no listado**, esperar el HD y comprobar duración en incógnito. Después de grabar solo README/`docs/`. |
| 7:00–9:00 PM | **Enviar formulario**: repo GitHub + URL Vercel + enlace YouTube. Después de enviarlo, ningún commit. |

**Estados:** `[ ]` pendiente · `[~]` en curso · `[x]` hecha · `[!]` bloqueada (explicar en Notas para Claude)

---

## 🎯 El reto: «Reto Rosinelda» (bases oficiales en el PDF del evento)

- **Problemática:** La Rosinelda (heladería de Ibarra, desde 1988) necesita administrar su local y darse a conocer.
- **Nuestra solución:** una sola app web responsiva con **gestión** (vender, cobrar, facturar, inventario) y **sitio promocional** público.
- **Usuarios:** administrador (acceso total) y cajero (vender y consultar).
- **Regla central:** todo contra Turso; una venta se guarda completa o no se guarda.
- **8 módulos obligatorios:** 1 Catálogo · 2 Punto de venta · 3 Pago simulado · 4 Facturación · 5 Inventario con recetas · 6 Panel de gestión · 7 Acceso por rol · 8 Sitio promocional.
- **Vibe Pack confirmado y recibido (11 dic).** Adrián confirmó que es el Drive de La Rosinelda y completó los recursos por WhatsApp. El ZIP contiene el SVG oficial. La guía visual pide aplicar los siete HEX exactos del logo. La interacción sigue siendo obligatoria según las bases. Ver «Notas para Claude».
- **IA:** se usa durante el desarrollo (Claude + Codex) y se cuenta en el pitch. La app NO consume APIs externas (lo prohíben las bases).

## 🧱 Decisiones técnicas (Claude)

- **Esquema:** `src/db/schema.ts` (comentado). Dinero en **centavos enteros**; cantidades de insumos en unidad base (g, ml, unidad).
- **Fórmula de totales única:** `computeTotals()` en `src/lib/money.ts` (la usan el POS y el servidor). IVA en puntos básicos (`1500` = 15 %) en `settings.iva_rate_bp`.
- **Venta atómica:** `src/lib/sales.ts` (`createPendingSale` → `attemptPayment` → `voidInvoice`). **No tocar sin hablar con Claude.**
- **Auth:** sesiones en tabla `sessions` + cookie httpOnly. `requireUser(role?)` en páginas, `assertUser(role?)` en Server Actions (`src/lib/auth.ts`). **Toda acción de admin llama `assertUser("admin")`.**
- **Rutas:** `/` sitio público · `/login` · `/panel` (dashboard) · `/panel/pos` · `/panel/facturas` · `/panel/inventario` · `/panel/catalogo` · `/panel/promociones` · `/panel/ajustes`.
- **Tema:** colores SOLO con tokens Tailwind `brand`, `brand-2`, `brand-3`, `surface`, `surface-2`, `border`, `muted`, `foreground`, `background` (definidos en `globals.css`). Nada de colores hex sueltos: así el Vibe Pack se aplica cambiando 3 valores.
- **Imágenes:** Vercel Blob (`@vercel/blob`, variable `BLOB_READ_WRITE_TOKEN`). El seed sube las fotos de `scripts/seed-images/`.
- **Datos de demo:** `npm run db:seed` (⚠️ borra y recarga todas las tablas). Usuarios: `admin@rosinelda.ec / Admin2026!` y `cajero@rosinelda.ec / Cajero2026!`.

### Patrones a copiar (Codex)
- ⚠️ **Seguridad:** en Next 16 el layout y la página se renderizan EN PARALELO. Cada componente que lee datos del panel debe llamar `await requireUser()` (o `requireUser("admin")`) ANTES de consultar la base. El layout no protege los datos de la página.
- Página con datos: componente que lee la base **dentro de `<Suspense>`** (ver `src/app/panel/facturas/page.tsx`).
- Formulario con errores: Client Component + `useActionState` (ver `src/app/panel/facturas/[id]/client.tsx` + `../actions.ts`).
- Server Action: `"use server"`, validar sesión/rol con `assertUser`, devolver `{ error }` legible, `refresh()` al final.
- Dinero desde inputs: `parseMoneyToCents("4.50")` → `450`. Mostrar: `formatMoney(450)`.
- Estados de carga: clase `.skeleton`; vacíos: caja `bg-surface-2` con texto `text-muted`.

---

## ✅ Tareas

### T-00 · Preparación antes del evento
- **Estado:** [x] · **Asignada a:** Claude

### T-01 · Núcleo: esquema, seed, auth, POS, pago, factura, dashboard, sitio público
- **Estado:** [x] · **Asignada a:** Claude
- **Qué se hizo:** venta completa probada de punta a punta (tarjeta rechazada → efectivo aprobado → factura 001-001-000000001 → stock descontado → anulación devuelve stock).

### T-02 · Catálogo (CRUD de productos + receta) — módulo 1
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos:** `src/app/panel/catalogo/**` (nuevos), `src/lib/blob.ts` (nuevo).
- **Qué hacer:**
  1. `/panel/catalogo/page.tsx`: `await requireUser("admin")` dentro del componente con Suspense. Tabla/grilla de TODOS los productos (activos e inactivos) con imagen (`ProductImage`), nombre, categoría, precio (`formatMoney`), estado (badge Activo/Inactivo) y botón «Editar». Filtros por categoría y búsqueda (searchParams `?cat=&q=`). Botón «+ Nuevo producto».
  2. `/panel/catalogo/nuevo/page.tsx` y `/panel/catalogo/[id]/page.tsx`: formulario (Client Component + `useActionState`) con nombre, descripción, categoría (select desde `categories`), precio en dólares (input texto → `parseMoneyToCents`; rechazar inválido), destacado (checkbox), activo (checkbox) e imagen (`<input type="file" accept="image/*">`, máx. 4 MB).
  3. `src/lib/blob.ts`: `uploadImage(file: File, folder: string): Promise<string>` con `put(\`${folder}/${Date.now()}-${nombre-seguro}\`, file, { access: "public", addRandomSuffix: true })`. Si falta `process.env.BLOB_READ_WRITE_TOKEN`, lanzar error con mensaje claro «Configura Vercel Blob».
  4. `actions.ts`: `saveProduct(id | null, prev, formData)` (insert o update; en update poner `updatedAt: new Date()`), `toggleProductActive(id)`. Todas con `assertUser("admin")` y `refresh()`. **Desactivar, nunca borrar** (hay ventas que referencian productos).
  5. **Editor de receta** en la página de edición: lista de `recipe_items` del producto (insumo, cantidad + unidad) con botón quitar, y formulario para agregar (select de `supplies` activos + cantidad entera > 0). Acciones `upsertRecipeItem(productId, supplyId, quantity)` y `removeRecipeItem(productId, supplyId)` (usar `onConflictDoUpdate` sobre la PK compuesta).
- **Cómo verificar:** `npm run build`. Como admin: cambiar el precio de «Copa Mix» → abrir `/panel/pos` y ver el precio nuevo; desactivarla → desaparece del POS y del sitio `/`. Como cajero: `/panel/catalogo` redirige a `/panel?error=permiso`.

### T-03 · Inventario — módulo 5
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos:** `src/app/panel/inventario/**` (nuevos).
- **Qué hacer:**
  1. `/panel/inventario/page.tsx` (`requireUser()`, cajero y admin pueden VER): tabla de insumos con nombre, stock actual + unidad, mínimo, barra de nivel (stock/mínimo) y badge «Stock bajo» (rojo si 0, ámbar si `stock <= minStock`). Ordenar con los bajos primero. Mostrar «Sugerencia de reposición: N unidad» = `max(0, 2*minStock - stock)` para los bajos.
  2. Solo **admin** ve: formulario «Ingreso de mercadería» (insumo, cantidad > 0, nota) y botón «Nuevo insumo» / «Editar» (nombre, unidad g|ml|unidad, mínimo). Cajero NO ve formularios.
  3. `actions.ts` (todas `assertUser("admin")`): `addStockEntry(prev, formData)` en **`db.transaction`**: `UPDATE supplies SET stock = stock + n ... RETURNING stock` + insertar `stock_movements` tipo `ingreso` con `stockAfter`, `userId` y `note`. `saveSupply(id | null, prev, formData)`. `adjustStock(prev, formData)` tipo `ajuste` con cantidad con signo y nota obligatoria (no puede dejar stock < 0: el CHECK de la base lo impide; capturar y mostrar error).
  4. `/panel/inventario/movimientos/page.tsx`: historial (últimos 200) con fecha (zona `America/Guayaquil`), insumo, tipo (badge), cantidad (+ verde / − rojo), stock resultante, usuario, nota y enlace a la factura si `saleId` (buscar la factura por `invoices.saleId`). Filtro `?insumo=ID`.
- **Cómo verificar:** `npm run build`. Ingresar 300 g de «Frutos secos» → sale de «stock bajo» en `/panel` y aparece el movimiento `ingreso`. Como cajero se ve la tabla pero no los formularios, y las acciones devuelven error si se llaman.

### T-04 · Promociones (CRUD) — módulo 8
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `src/app/panel/promociones/**` (nuevos).
- **Qué hacer:** lista + formulario (título, descripción, badge corto ej. «2x1», producto relacionado opcional, imagen con `uploadImage` de T-02, activa, fechas inicio/fin opcionales `<input type="date">`). Activar/desactivar. Solo admin. `refresh()` al guardar.
- **Cómo verificar:** `npm run build`. Crear una promo → aparece en `/` sección Promociones; desactivarla → desaparece.

### T-05 · Ajustes y usuarios — IVA configurable + módulo 7
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `src/app/panel/ajustes/**` (nuevos).
- **Qué hacer:**
  1. Formulario de **IVA** en porcentaje (ej. `15` o `12.5`) → guardar como puntos básicos en `settings` (`iva_rate_bp`, upsert con `onConflictDoUpdate`). Validar 0–100.
  2. Datos del local (todas las claves de `DEFAULT_SETTINGS` en `src/lib/settings.ts` excepto `iva_rate_bp`, `hero_image_url`, `logo_url`): nombre, eslogan, RUC, dirección, teléfono, WhatsApp, correo, horario, Instagram, Facebook.
  3. **Usuarios:** lista (nombre, correo, rol, activo), crear usuario (nombre, correo, rol, contraseña ≥ 8 → `hashPassword` de `src/lib/password.ts`), activar/desactivar (no permitir desactivarse a sí mismo).
- **Cómo verificar:** `npm run build`. Cambiar IVA a 12 → el POS muestra «IVA 12 %» y el total cambia; volver a 15. Los datos de contacto cambian en `/`.

### T-06 · README completo (entregable obligatorio)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos:** `README.md`.
- **Qué hacer:** reescribir con: descripción del reto y la solución; URL de producción; **credenciales de demo**; stack (Next.js 16, Turso/libSQL, Drizzle, Tailwind v4, Vercel, Vercel Blob); **mapa de la base de datos** como diagrama Mermaid `erDiagram` con TODAS las tablas de `schema.ts` y sus relaciones + 1 línea de por qué de cada tabla; explicación de la venta atómica (copiar el comentario de `src/lib/sales.ts`); reglas de pago de prueba (tarjeta 0000 sin fondos, 1111 bloqueada, otra aprobada; transferencia con referencia única; efectivo calcula vuelto); cómo correrlo local (`npm i`, `.env.local`, `npm run db:push`, `npm run db:seed`, `npm run dev`); sección «Uso de IA» (Claude Code como líder técnico: esquema, transacciones, revisión; Codex: módulos CRUD siguiendo `PLAN.md`; coordinación con `AGENTS.md`/`PLAN.md`).
- **Cómo verificar:** el Mermaid se ve en la vista previa de GitHub.

### T-10 · Pantalla de cocina (anexo)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `src/app/panel/cocina/**` (nuevos), `src/app/panel/sidebar.tsx` (solo agregar el ítem al `NAV`).
- **Contexto (ya hecho por Claude):** `sales.kitchenStatus` (`en_preparacion` | `listo` | `entregado`, null si no está pagada) y `sales.kitchenUpdatedAt`. `attemptPayment` deja cada venta pagada en `en_preparacion`. Constante `KITCHEN_STATUSES` en `schema.ts`.
- **Qué hacer:**
  1. `/panel/cocina/page.tsx` (`await requireUser()` dentro del componente con Suspense; admin y cajero): tablero de 3 columnas (En preparación · Listo · Entregado). Mostrar ventas `status = "pagada"` con `kitchenStatus` no nulo; «Entregado» solo las de hoy (`startOfDayEc()` de `src/lib/reports.ts`, comparar con `kitchenUpdatedAt`), máx. 20. Cada tarjeta: n.º de factura (`invoices.number`, formatear como en facturas), hora de pago (`America/Guayaquil`), minutos transcurridos, y líneas `cantidad × productName` de `sale_items`. Orden: más antiguas primero.
  2. `actions.ts`: `setKitchenStatus(saleId: number, status: KitchenStatus)` con `assertUser()`; validar que `status` esté en `KITCHEN_STATUSES`; `UPDATE sales SET kitchen_status, kitchen_updated_at = now WHERE id = ? AND status = 'pagada'`; si no actualiza filas, devolver `{ error }`. `refresh()` al final.
  3. Botones grandes (táctiles, ≥ 44 px) en cada tarjeta: «Listo →» en preparación, «Entregado ✓» en listo, y «↺ Volver» para deshacer un paso.
  4. Client Component pequeño `auto-refresh.tsx` que llame `router.refresh()` cada 10 s (limpiar el intervalo al desmontar) para que la pantalla de cocina se actualice sola.
  5. Agregar `{ href: "/panel/cocina", label: "Cocina", icon: ... }` al `NAV` (después de «Punto de venta», sin `adminOnly`).
- **Cómo verificar:** `npm run build`. Hacer una venta en `/panel/pos` → aparece en «En preparación» en ≤ 10 s sin recargar. Pasarla a Listo y Entregado. Una venta anulada no aparece (filtrar `status = "pagada"`).

### T-11 · Ticket imprimible con QR (anexo)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `package.json` (agregar `qrcode` + `@types/qrcode`), `src/app/panel/facturas/[id]/page.tsx`.
- **Qué hacer:** en el detalle de la factura, generar en el servidor un SVG con `QRCode.toString(texto, { type: "svg", margin: 0 })` y mostrarlo (con `dangerouslySetInnerHTML`, el SVG lo genera la librería) al pie de la factura, visible también al imprimir. Texto del QR: `ROSINELDA|FACTURA 001-001-000000123|TOTAL 8.97|2026-12-11|DEMO SIN VALOR TRIBUTARIO` (número con el mismo formato que la factura, total en dólares con punto). **Sin URLs públicas ni datos del cliente.** Leyenda bajo el QR: «Código de demostración · sin validez tributaria». Si la factura está anulada, el QR lleva `ANULADA` en vez del total.
- **Cómo verificar:** `npm run build`. Abrir una factura → se ve el QR; vista de impresión (Ctrl+P) lo incluye; escanear con el celular muestra el texto.

### T-12 · Gráfico de ventas por sabor + «Helado del día» (anexo)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `src/lib/reports.ts` (agregar funciones, **no cambiar las existentes**), `src/app/panel/page.tsx`, `src/app/page.tsx` + componente nuevo en `src/app/_home/`.
- **Qué hacer:**
  1. `salesByCategory(from)`: suma de `quantity` y `lineTotalCents` agrupada por `categories.name` (join `sale_items → products → categories`), solo ventas `pagada` desde `from`.
  2. En `/panel` agregar tarjeta «Ventas por categoría» con barras horizontales en CSS (mismo estilo que «Ventas por hora», sin librerías de gráficos), con el mismo rango que el resto del panel.
  3. `heladoDelDia()`: producto activo más vendido de los últimos 7 días cuya categoría tenga `kind` `sabor` o `copa`; si no hay ventas, el primer producto `featured` activo. Devuelve el producto (nombre, precio, imagen, descripción) y cuántas unidades se vendieron.
  4. En la portada `/`, una franja «🍨 Helado del día» entre el hero y «Los más pedidos»: imagen (`ProductImage`), nombre, precio con IVA (como el resto de la portada) y texto «El más pedido esta semana · N vendidos» (o «Recomendado de la casa» en el respaldo). Envolver la lectura en `<Suspense>` con skeleton.
- **Cómo verificar:** `npm run build`. Vender 3 «Copa Tropical» → al recargar `/` es el helado del día y en `/panel` sube la barra de «Copas».

### T-14 · README: constructor de helado
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `README.md`.
- **Qué hacer:** agregar una sección corta «Constructor de helado» (qué hace, dónde está: POS y portada) y explicar el modelo: los envases son productos de la categoría `Arma tu helado` (kind `base`) y cada bola descuenta solo su sabor, así el inventario baja exactamente lo elegido. Agregar `base` donde el README enumere los tipos de categoría.
- **Cómo verificar:** vista previa de Markdown.

### T-15 · Puntos visibles en la factura y en el README
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `src/app/panel/facturas/[id]/page.tsx`, `README.md`.
- **Qué hacer:**
  1. En el detalle de la factura, si la venta tiene `sales.rewardCents > 0`, mostrar bajo la fila de descuento: «🎁 Incluye helado gratis (programa de puntos): − $X». Leer `rewardCents` con el join a `sales` que ya existe o con una consulta por `invoices.saleId`. No cambiar los totales (el premio ya está dentro de `discountCents`).
  2. README: sección «Programa de puntos» (regla, cómo se canjea en el POS, clienta demo cédula `1002003004`, comando `npm run db:demo-loyalty`) y agregar `reward_cents` (y `kitchen_status`) a la tabla `sales` del diagrama Mermaid.
- **Cómo verificar:** `npm run build`; abrir `/panel/facturas/14` y ver la línea del premio.

### T-13 · POS táctil para tablet (anexo, UI)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `src/app/panel/pos/pos-client.tsx` (solo estilos/marcado, **no tocar la lógica de cobro ni las llamadas a acciones**).
- **Qué hacer:** probar en 768×1024 y 1024×768. Botones de producto y de cantidad ≥ 48 px de alto, categorías como pestañas con scroll horizontal, en ≥ 768 px el pedido fijo a la derecha (sin cajón), feedback visual al tocar un producto (escala breve + contador en la tarjeta). Respetar `prefers-reduced-motion`.
- **Cómo verificar:** `npm run build` y capturas en tablet vertical/horizontal; una venta sigue funcionando igual.

### T-16 · Estados de error y 404 (criterio del jurado: «manejo de estados de carga y error»)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos (nuevos):** `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/panel/error.tsx`, `src/app/panel/not-found.tsx`, `src/app/global-error.tsx`.
- **Qué hacer:** leer antes `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md` y `not-found.md`. **En esta versión el botón usa `retry()`** (no `reset`). Los `error.tsx` son Client Components: mensaje claro en español («No pudimos cargar esta sección»), botón «Reintentar» (`retry()`), enlace a `/panel` o `/`, y `console.error(error)` en un `useEffect`. Nunca mostrar `error.message` al usuario. 404: ilustración simple (emoji 🍦 derretido), «Esta página no existe» y enlaces útiles. `global-error.tsx` debe incluir `<html>` y `<body>`. Usar solo tokens de color.
- **Cómo verificar:** `npm run build`. `/no-existe` y `/panel/facturas/999999` muestran el 404 con estilo (la factura ya llama `notFound()`). Para probar el error: lanzar temporalmente un `throw` en una página, ver el estado y **quitarlo antes del commit**.

### T-17 · Auditoría responsive en celular (375 px) y tablet
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos:** solo clases/marcado de las páginas con problemas (`src/app/**`). **No tocar lógica, acciones ni `src/lib/**`.**
- **Qué hacer:** recorrer en 375×812 y 768×1024 (modo claro y oscuro): `/`, `/login`, `/panel`, `/panel/pos` (incluido el modal «Arma tu helado» y el modal de cobro), `/panel/cocina`, `/panel/facturas`, `/panel/facturas/[id]`, `/panel/inventario`, `/panel/inventario/movimientos`, `/panel/catalogo` + editar, `/panel/promociones`, `/panel/ajustes`. Corregir: scroll horizontal de la página (las tablas anchas van dentro de `overflow-x-auto`), textos cortados, botones < 44 px, contraste bajo en modo oscuro, modales que no caben (deben hacer scroll interno). Anotar en «Registro» qué se corrigió en cada página.
- **Cómo verificar:** `npm run build`; en cada página `document.documentElement.scrollWidth <= window.innerWidth` a 375 px.

### T-18 · Guion del pitch (borrador para el usuario)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `docs/pitch.md` (nuevo).
- **Qué hacer:** guion de **3:40 min** (margen dentro de 2:00–4:00) con los bloques y tiempos obligatorios de las bases: 0:00–0:20 La Rosinelda y el problema · 0:20–1:00 frontend en celular y computador (mostrar parallax del hero = interacción del Vibe Pack, modo oscuro, «Arma tu helado») · 1:00–1:40 mapa de la BD (diagrama del README; explicar centavos enteros, venta atómica, `stock_movements` como historial, `reward_cents` y `kitchen_status`) · 1:40–3:20 venta completa EN PRODUCCIÓN (POS → tarjeta `0000` rechazada → efectivo aprobado → factura con QR → stock descontado en inventario → cocina → panel de gestión; y canje de puntos con la cédula `1002003004`) · 3:20–3:40 uso de IA (Claude Code como líder técnico, Codex implementando tareas del `PLAN.md`, coordinación por `AGENTS.md`). Para cada bloque: texto a decir (frases cortas), qué se ve en pantalla y clics exactos. Al final, una **lista de preparación** antes de grabar (sesiones abiertas en dos pestañas admin/cajero, stock suficiente, IVA en 15 %, ventana a 1280×720, celular emulado en DevTools 390×844).
- **Cómo verificar:** leer en voz alta con cronómetro: cada bloque cabe en su tiempo.

### T-19 · Accesibilidad (WCAG AA básico)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** solo marcado/clases en `src/app/**` y `src/components/**`. **No tocar lógica ni `src/lib/**`.**
- **Qué hacer:** correr Lighthouse (Accesibilidad) en modo claro y oscuro sobre `/`, `/login`, `/panel`, `/panel/pos`, `/panel/facturas/[id]` y `/panel/cocina`, y llevar cada una a ≥ 95. Revisar en especial: contraste de `text-muted` y de textos sobre `brand-3` (amarillo) en modo oscuro; `focus-visible` visible en botones, enlaces y pestañas (anillo `ring-brand`); `aria-label` en botones de solo ícono; un solo `<h1>` por página; imágenes decorativas con `alt=""`; el modal «Arma tu helado» y el de cobro devuelven el foco al botón que los abrió al cerrarse y se cierran con Escape. Anotar los puntajes antes/después en «Registro».
- **Cómo verificar:** `npm run build` y puntajes de Lighthouse ≥ 95 en las 6 páginas.

### T-20 · Vista para compartir y limpieza de `public/`
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `src/app/layout.tsx`, `src/app/opengraph-image.tsx` (nuevo), `public/`.
- **Qué hacer:** (1) leer `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/opengraph-image.md` y crear una imagen OG 1200×630 con `ImageResponse`: fondo marrón de la marca, logo (`/logo-rosinelda.png`), «Heladería · Frutería · Cafetería — Ibarra desde 1988» en blanco y amarillo. (2) En `metadata` del layout: `metadataBase` = `https://vibethon-2026.vercel.app`, `description` en español, `openGraph` (`locale: "es_EC"`, `type: "website"`) y `apple-touch-icon` con el PNG del logo. (3) Borrar de `public/` los restos de la plantilla: `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` (antes, `grep` para confirmar que nada los usa).
- **Cómo verificar:** `npm run build`; abrir `/opengraph-image` en local y ver la imagen.

### T-21 · README final para el jurado
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `README.md`, `docs/img/*` (capturas nuevas).
- **Qué hacer:** al inicio del README, un bloque «Pruébalo en 5 minutos» con la URL de producción, las dos cuentas y un recorrido numerado (venta con tarjeta `0000` rechazada → efectivo → factura con QR → movimiento de inventario → cocina → panel; canje de puntos con la cédula `1002003004`; constructor «Arma tu helado»). Debajo, 4 a 6 capturas (portada escritorio, portada celular, POS, factura con QR, cocina, panel) tomadas en **local** y guardadas en `docs/img/` como `.webp` o `.png` (< 300 KB cada una). Agregar la lista de extras del anexo implementados con dónde verlos. Revisar que todos los comandos del README existan en `package.json` y que no quede ninguna mención a `npm run db:push` como paso obligatorio sobre una base que ya existe (para una base nueva y vacía sí sirve: aclararlo).
- **Cómo verificar:** vista previa de GitHub: las imágenes cargan y los enlaces funcionan.

### T-22 · Recapturar `docs/img/pos.webp` con fotos reales
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `docs/img/pos.webp` (y cualquier otra captura de `docs/img/` donde un producto salga sin foto).
- **Qué hacer:** la captura actual se tomó con `local.db` y «Banana Split» y «Copa Payaso» salen con el ícono de respaldo; en Turso sí tienen foto. Volver a capturar el POS (1440×900, una Copa Mix en el pedido) con el `.env.local` normal (Turso). **Solo mirar: no cobrar ni crear ventas** en esa base. Mismo formato y peso (< 300 KB).
- **Cómo verificar:** abrir la imagen: todas las tarjetas visibles tienen foto.

### 🏆 Función estrella: «Crea tu helado, llévalo a caja y síguelo» (12 dic)

Flujo de la demo: el cliente arma su helado en el celular → «Obtener mi código» → `/creacion/ROS-7K2M` (código + QR) → el cajero lo recupera en el POS → tarjeta 0000 rechazada → efectivo → factura y stock → cocina → cocina marca «Listo» → **el celular, que sigue en `/creacion/ROS-7K2M`, se actualiza solo: «¡Tu helado está listo!»**.

**Backend hecho por Claude (ya aplicado en Turso). Codex NO toca:** `src/db/schema.ts`, `src/lib/sales.ts`, `src/lib/creations.ts`, `src/lib/creation-rules.ts`, `scripts/migrate.mts`. Si algo del contrato no alcanza, anotarlo en «Notas para Claude».

#### Contrato de datos (usar exactamente esto)
- **Tablas nuevas:** `creations` (code PK «ROS-XXXX», name, created_at, expires_at = +7 días) y `creation_items` (creation_code, product_id, quantity). En `sales`: `track_token` (aleatorio, se asigna al cobrar) y `creation_code`. Índice único parcial: un código se cobra una sola vez (si se anula la venta, queda libre).
- **Tipos** (`src/lib/creation-rules.ts`, se pueden importar en componentes cliente): `CreationLine`, `PublicCreation`, `OrderTracking`, `KITCHEN_STEPS`, `normalizeCreationCode(texto)` (acepta «ros7k2m», «ROS-7K2M», «7K2M» o la URL completa).
- **Sitio público (sin sesión):** `createCreationAction(lines: CreationLine[], name: string)` en `src/app/creacion/actions.ts` → `{ ok: true, code } | { ok: false, message }`. `lines` = las mismas `BuilderLine[]` que el constructor entrega al POS (1 envase, 1–3 bolas, toppings). Valida productos, receta y stock en el servidor.
- **Lecturas para páginas públicas** (`src/lib/creations.ts`, solo servidor): `getCreation(code)` → `PublicCreation | null` (precios ACTUALES con IVA, `expired`, `available` + `missing`, y `order: OrderTracking | null` cuando ya se cobró). `getOrderTracking(token)` → `OrderTracking | null` (número de pedido = número de factura, estado `en_preparacion | listo | entregado | anulado`, `paidAt`, `updatedAt`, ítems; **sin montos ni datos del cliente**).
- **POS:** `loadCreationAction(code)` en `src/app/panel/pos/actions.ts` → `{ ok: true, creation } | { ok: false, message }` (el mensaje ya explica: no existe, vencido, ya cobrado o falta stock con sugerencia). `startSaleAction({ ..., creationCode })` acepta el código. `payAction` ahora devuelve también `trackToken` cuando el pago sale aprobado.
- **URLs públicas:** `/creacion/[code]` y `/pedido/[token]`. Para el QR usar la URL absoluta con el host de la petición (`headers()`: `x-forwarded-proto` + `host`), así funciona en local y en Vercel.
- **Producto sin receta (Fase 1, hecho):** ya no se lista en POS ni portada, no se puede vender (servidor) y nace inactivo en Catálogo.

### T-23 · Sitio: «Obtener mi código» + página `/creacion/[code]`
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos:** `src/components/ice-cream-builder.tsx` (solo el modo vitrina, sin `onAdd`), `src/app/creacion/[code]/page.tsx` (nuevo), `src/components/auto-refresh.tsx` (nuevo).
- **Qué hacer:** (1) En el constructor del sitio, cuando la creación está lista, botón principal rojo «🎟️ Obtener mi código para caja» (WhatsApp pasa a secundario). Llama `createCreationAction(lines, nombreDivertido)`; si sale bien, `router.push("/creacion/" + code)`; si no, muestra `message`. Estado «Guardando…» y botón deshabilitado mientras espera. **No cambiar el modo POS.** (2) Página pública `/creacion/[code]`: lectura con `getCreation` dentro de `<Suspense>`; `notFound()` si es null; `metadata` con `robots: { index: false }`. Muestra el nombre de la creación, el código en grande y con espacio entre letras, un QR (`qrcode` → SVG, como en la factura) con la URL absoluta de esta misma página, la lista (envase, bolas, toppings) con precio con IVA, el total y «Válido hasta …» (hora de Ecuador). Texto: «Muestra este código en caja: el cajero carga tu helado tal cual». Casos: `expired` → aviso + «Armar otro» (`/#arma-tu-helado`); `!available` → lista `missing` + «Armar otro»; `order` ≠ null → mostrar `<OrderTrackingView>` de T-25 arriba de todo (si T-25 aún no existe, un texto simple con el estado). (3) `AutoRefresh` compartido con prop `seconds` (copiar `src/app/panel/cocina/auto-refresh.tsx`): en esta página cada 5 s mientras `order` sea null o esté en `en_preparacion`/`listo`.
- **Cómo verificar:** `npm run build`; en local, armar un helado en el celular (375 px) → código → página con QR legible (leerlo con el celular).

### T-24 · POS: «Recuperar creación»
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos:** `src/app/panel/pos/pos-client.tsx` (y un componente nuevo en `src/app/panel/pos/` si hace falta).
- **Qué hacer:** botón «🎟️ Recuperar creación» junto a «🍦 Arma tu helado». Abre un `<dialog>` (mismo estilo que el del constructor) con un campo grande (autofocus, mayúsculas, placeholder «ROS-7K2M», también acepta pegar la URL). Al enviar llama `loadCreationAction(code)`. Si sale bien: agrega `creation.lines` al pedido por el MISMO camino que usa el constructor (`onAdd`, con sus validaciones de stock), guarda `creationCode` en el estado y muestra en el pedido una etiqueta «🎟️ ROS-7K2M · Mora andina doble» con ✕ para desvincular (no borra las líneas). Si falla: mostrar `message` en el diálogo. Una sola creación por pedido (si ya hay una, el botón dice «Cambiar creación»). Enviar `creationCode` en `startSaleAction`. Limpiar al hacer «Nueva venta». Si el servidor responde «ya se cobró», mostrarlo tal cual.
- **Cómo verificar:** `npm run build`; en local: código creado en T-23 → recuperar → tarjeta 0000 rechazada → efectivo → factura. Repetir con el mismo código: debe decir que ya se cobró.

### T-25 · Seguimiento del pedido: `/pedido/[token]` + QR en factura y POS
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P0
- **Archivos:** `src/components/order-tracking.tsx` (nuevo), `src/app/pedido/[token]/page.tsx` (nuevo), `src/app/panel/facturas/[id]/page.tsx`, `src/app/panel/pos/pos-client.tsx` (pantalla de venta exitosa).
- **Qué hacer:** (1) `OrderTrackingView({ order }: { order: OrderTracking })`: «Pedido #028» (3 dígitos), pasos ✅ Pago confirmado (hora de `paidAt`) → 🟡 Preparando tu helado → 🎉 ¡Listo para retirar! → Entregado, usando `KITCHEN_STEPS`; ítems con cantidad. Cuando `status === "listo"`: tarjeta grande amarilla «¡Tu helado está listo! Retíralo en el mostrador», con una animación corta (rebote del ícono) que se desactiva con `prefers-reduced-motion`. `anulado`: aviso neutro «Este pedido fue anulado». Texto «Esta pantalla se actualiza sola». (2) Página pública `/pedido/[token]` con `getOrderTracking` dentro de `<Suspense>`, `notFound()` si es null, `robots: { index: false }`, `AutoRefresh` de 5 s salvo en `entregado`/`anulado`. (3) Factura: leer `sales.trackToken`; si existe, el QR lleva la URL absoluta `/pedido/<token>` y debajo el texto «Escanea para seguir tu pedido · DEMO SIN VALOR TRIBUTARIO»; si no (ventas viejas), dejar el QR actual. (4) POS, pantalla de pago aprobado: QR pequeño con la misma URL usando el `trackToken` que devuelve `payAction`, con «El cliente puede escanearlo para seguir su pedido».
- **Cómo verificar:** `npm run build`; venta en local → escanear el QR con el celular → cocina «Listo» → el celular cambia solo en ≤ 5 s.

### T-26 · Cocina: tiempo de espera por pedido
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `src/app/panel/cocina/page.tsx`, `src/app/panel/cocina/order-controls.tsx`.
- **Qué hacer:** en cada pedido pendiente, insignia con los minutos desde `paidAt`: 🟢 0–5 min «A tiempo», 🟡 5–10 «Demorado», 🔴 más de 10 «Prioritario» (con texto, no solo color). Los pedidos pagados en un día anterior van en una sección plegada «Pendientes de días anteriores». Si la venta tiene `creationCode`, mostrar la etiqueta «🎟️ ROS-XXXX» (leerla en la consulta de la página; no tocar `sales.ts`).
- **Cómo verificar:** `npm run build`; en local con ventas de distintas horas.

### T-27 · Panel: «Sabores más vendidos» (último punto del anexo)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `src/lib/reports.ts` (función nueva), `src/app/panel/page.tsx`.
- **Qué hacer:** `flavorUsage(from: Date)`: suma de gramos que salieron de cada insumo cuyo nombre empieza por «Helado de» en `stock_movements` con tipo `venta` menos los devueltos por `anulacion`, desde `from` (mismo rango que el resto del panel). Así cuenta tanto las bolas sueltas como las copas (salen de las recetas reales). En el panel: barras horizontales con el nombre del sabor, el % del total y el equivalente en bolas (80 g = 1 bola, redondeado). Estado vacío si no hay ventas en el rango. Solo tokens de color.
- **Cómo verificar:** `npm run build`; comparar a mano un sabor con los movimientos de `/panel/inventario/movimientos`.

### T-28 · Factura: línea de tiempo de la venta
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `src/app/panel/facturas/[id]/page.tsx`.
- **Qué hacer:** una sección «Línea de tiempo» (no se imprime) que ordena por hora los hechos YA registrados: venta creada (`sales.createdAt`), cada intento de pago con su resultado, factura emitida, «N insumos descontados» (movimientos de esa venta), estado de cocina actual (`kitchenUpdatedAt`) y anulación si la hay. Solo hechos con hora real en la base; no inventar pasos.
- **Cómo verificar:** `npm run build`; abrir una factura con un rechazo y un pago aprobado.

### T-29 · README y guion con el flujo nuevo
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1 (hacer después de T-23..T-25)
- **Archivos:** `README.md`, `docs/pitch.md`, `docs/img/` (2 capturas nuevas: `/creacion/...` en celular y `/pedido/...` en «Listo»).
- **Qué hacer:** documentar el código de creación y el seguimiento (con las tablas nuevas en el mapa de la base y `npm run db:migrate-manual` para bases ya existentes). En el guion, la demo sigue el flujo de arriba (celular → código → caja → rechazo → efectivo → factura → cocina → celular «¡Listo!») sin pasar de 4:00.
- **Cómo verificar:** vista previa de Markdown; enlaces y comandos existen.

### Pulido final (12 dic, noche) · Claude hace en paralelo: panel sin ventas hoy, Helado del día, «Los más pedidos» y limpieza de códigos. **Codex no toca:** `src/app/page.tsx` (bloque «Los más pedidos» y consultas de `HomeContent`), `src/app/_home/daily-ice-cream.tsx`, `src/app/panel/page.tsx`, `src/lib/reports.ts`, `src/lib/creations.ts`.

### T-30 · Portada: «Abierto ahora / Cerrado»
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `src/app/_home/open-status.tsx` (nuevo, `"use client"`), y solo la línea donde se inserta dentro de `HeroText` en `src/app/page.tsx`.
- **Qué hacer:** componente que recibe `hours` (`settings.store_hours`, hoy «Lunes a domingo · 9:00 – 19:00»), extrae con regex la primera pareja `H:MM – H:MM` y, con la hora de Ecuador (`Intl.DateTimeFormat` con `timeZone: "America/Guayaquil"`), muestra una píldora «🟢 Abierto ahora · cierra a las 19:00» o «🔴 Cerrado · abrimos a las 9:00». Se recalcula cada minuto. Si el texto no trae horas, no muestra nada. Calcularlo en el cliente (después de montar, para no tener error de hidratación: mientras tanto, nada o un placeholder del mismo alto).
- **Cómo verificar:** `npm run build`; cambiar la hora del sistema o probar con un horario distinto en Ajustes.

### T-31 · Portada en laptop (1366×768 y 1280×720)
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1
- **Archivos:** `src/app/_home/hero-stage.tsx` y estilos del bloque `HeroText` en `src/app/page.tsx`.
- **Qué hacer:** a 1366×768 y 1280×720 el título completo y los botones principales («Arma tu helado» en primer lugar) deben verse sin desplazarse. Ajustar alturas con `min-h-[...]`/`max-h` o `clamp()` según la altura de la ventana (`@media (max-height: 800px)`), sin cambiar el diseño en celular ni en pantallas grandes.
- **Cómo verificar:** capturas a 1280×720, 1366×768, 1920×1080 y 390×844; `npm run build`.

### T-32 · Menú público: buscador y «solo disponibles»
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `src/app/_home/menu-filter.tsx` (nuevo, cliente) y la sección `#menu` de `src/app/page.tsx` (solo esa sección).
- **Qué hacer:** arriba de las categorías (que ya son fijas al desplazarse), un campo «Buscar en el menú» y un interruptor «Solo disponibles». Filtra en el navegador sobre los productos que ya llegan del servidor (nombre y descripción, sin tildes); oculta las categorías que quedan vacías y muestra «No encontramos “…”» con un botón para limpiar. Accesible con teclado y lector de pantalla.
- **Cómo verificar:** `npm run build`; a 375 px buscar «mora», «cafe» y una palabra que no exista.

### T-33 · «Arma tu helado»: animación al agregar una bola
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2
- **Archivos:** `src/components/ice-cream-builder.tsx` (solo lo visual) y `src/app/globals.css`.
- **Qué hacer:** cuando se agrega una bola, la nueva cae sobre el helado del escenario con un rebote corto (≤ 400 ms); al completar cada paso, el círculo del paso hace un «pop». Todo dentro de `motion-safe:` / `@media (prefers-reduced-motion: no-preference)`. No cambiar la lógica de precios, stock ni lo que se envía al servidor.
- **Cómo verificar:** `npm run build`; probar en el celular con y sin «reducir movimiento».

### Auditoría final (12 dic, Claude) · resumen
Contra las bases oficiales: 8/8 módulos operativos, Vibe Pack visible, venta completa probada en producción con celular real (factura 40), `db:check` 12/12, guardas de rol en todas las acciones del panel (el cajero no edita catálogo, precios, inventario, promociones ni reseñas), sin APIs externas, imágenes en Blob, README con lo pedido y guion de 3:45 con las 5 partes. **No hay incumplimientos.** Lo que queda suma puntos de UI/UX y del filtro de admisión: T-34..T-36.

### T-34 · Ilustración para los productos sin foto
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1 (las bases piden «imagen» en el catálogo; 18 productos muestran un emoji)
- **Contexto:** las fotos oficiales del Drive solo cubren copas, frutas, cafetería y paletas. No hay fotos de bolas sueltas, conos simple/doble, toppings ni envases. Sin foto, `ProductImage` muestra un emoji sobre un degradado.
- **Archivos:** nuevo `src/lib/flavors.ts` (puro, sin `server-only`), `src/components/product-image.tsx` y `src/components/ice-cream-builder.tsx` (solo para importar el mapa de colores desde el nuevo archivo; no cambiar su lógica).
- **Qué hacer:**
  1. Mover `FLAVORS`, `flavorOf` y `flavorColor` de `ice-cream-builder.tsx` a `src/lib/flavors.ts` y exportarlos. El constructor los importa de ahí (mismo comportamiento).
  2. En `ProductImage`, cuando no hay `src`, dibujar un SVG en lugar del emoji según `category` y `alt` (nombre del producto):
     - **Sabores** («Bola de …»): una bola con el color de `flavorColor(alt)`, con el mismo dibujo de `ScoopBall` (círculo + borde ondulado + brillo).
     - **Conos y paletas** sin foto («Cono simple», «Cono doble»): cono de galleta con 1 o 2 bolas de vainilla.
     - **Arma tu helado** («Base: vaso / cono de galleta / copa con crema y wafer»): el envase vacío.
     - **Toppings**: un dibujo simple por topping (chispas, crema, salsa, frutos secos, wafer). Si es difícil, un tazón con el color del topping.
     - Resto: dejar el emoji actual.
  3. Fondo: el mismo degradado actual. Mantener `role="img"` y `aria-label={alt}`. El SVG lleva `aria-hidden`.
  4. Solo colores de ilustración (los de `FLAVORS`) dentro del SVG; los colores de interfaz siguen siendo tokens.
- **No tocar:** precios, stock, lo que se envía al servidor ni los datos de la base.
- **Cómo verificar:** `npm run build` y `npm run lint`. Revisar a 375 px y en escritorio, con modo claro y oscuro: menú público (Sabores, Conos y paletas, Toppings), Caja (cuadrícula de productos) y Catálogo. Ningún producto sin foto debe mostrar un emoji salvo los de categorías no listadas.

### T-35 · README: tabla «Los 8 módulos, dónde verlos»
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1 (el filtro de admisión revisa que los 8 módulos estén presentes y operativos)
- **Archivos:** `README.md` (y `docs/img/` si se reemplazan capturas).
- **Qué hacer:**
  1. Después de «Pruébalo en 5 minutos», agregar la sección **«Los 8 módulos obligatorios»**: una tabla con columnas *Módulo · Dónde (enlace a la ruta de producción) · Rol · Cómo comprobarlo*. Usar exactamente la columna «Qué se debe demostrar» de las bases: (1) cambio de precio en Catálogo → se ve en Caja; (2) totales al centavo en Caja; (3) tarjeta `0000` rechazada no cierra la venta, efectivo calcula vuelto, transferencia pide referencia; (4) facturas secuenciales, imprimir y anular con motivo devuelve stock; (5) receta por producto, ingreso de mercadería, alerta de stock bajo, historial, y venta bloqueada sin stock; (6) Panel: ventas del día, más vendidos, stock bajo, total por forma de pago; (7) el cajero no ve ni puede usar Catálogo, Inventario, Promociones ni Ajustes; (8) sitio público sin sesión, y un producto o promoción editado en el panel aparece en la portada.
  2. Comprobar cada fila en producción antes de escribirla (rutas y nombres de botones reales). No modificar datos de producción más allá de lo que la fila exige; si se cambia un precio para probar, devolverlo a su valor.
  3. Quitar la frase «Las capturas muestran una prueba local» si se reemplazan `docs/img/creacion.webp` y `docs/img/pedido-listo.webp` por capturas de producción (opcional).
- **Cómo verificar:** cada enlace abre la ruta correcta en Vercel; vista previa del Markdown en GitHub sin tablas rotas.

### T-36 · Accesibilidad: revisión con Lighthouse
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P2 (el jurado evalúa accesibilidad dentro de UI/UX)
- **Archivos:** solo los componentes donde aparezca un problema (clases, `aria-*`, `alt`, etiquetas). No cambiar lógica.
- **Qué hacer:** correr Lighthouse (Accesibilidad y Buenas prácticas, modo móvil) sobre producción en `/`, `/login`, `/creacion/<un código vigente>` y `/pedido/<token>`, y con sesión de cajero en `/panel/pos` y `/panel/cocina`. Corregir lo que baje el puntaje (contraste, nombres accesibles, orden de encabezados, objetivos táctiles < 24 px). Meta: Accesibilidad ≥ 95 en todas. Si Lighthouse no está disponible, usar axe DevTools.
- **Cómo verificar:** `npm run build`; anotar en Registro los puntajes antes y después por ruta.

### T-37 · «Compartir mi creación» en `/creacion/[code]`
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1 (suma a la función estrella; debe estar antes del congelamiento del dom 13, 12:00)
- **Archivos:** nuevo `src/components/share-creation.tsx` (`"use client"`) y `src/app/creacion/[code]/page.tsx` (solo para insertar el botón). **No tocar** `src/lib/creations.ts`, `src/app/creacion/actions.ts`, el esquema ni la base.
- **Qué hacer:**
  1. Componente `ShareCreation({ url, name })`. Botón principal «Compartir mi helado»: si existe `navigator.share`, llamar `navigator.share({ title: "Mi helado en La Rosinelda", text: \`Mira el helado que armé: ${name}\`, url })`. Ignorar el `AbortError` (el usuario cerró la hoja).
  2. Si no existe `navigator.share` (escritorio), mostrar dos acciones: «Copiar enlace» (`navigator.clipboard.writeText(url)`, luego el texto cambia 2 s a «¡Copiado!» con `aria-live="polite"`) y un enlace «WhatsApp» a `https://wa.me/?text=` + `encodeURIComponent(texto + " " + url)` con `target="_blank" rel="noopener"`. Decidir esto después de montar (`useEffect`) para no romper la hidratación.
  3. En la página, renderizarlo **solo** en el estado «disponible» (no vencido, no `missing`, sin `order`), debajo de «Válido hasta…». Pasar la misma `url` que ya se usa para el QR.
  4. Estilo: botón secundario con tokens (`border-border`, `bg-surface-2`, texto `foreground`), objetivo táctil ≥ 44 px, ícono opcional como emoji `🔗`. Nada de hex sueltos.
- **No hacer:** no generar ventas ni datos en la base (local y producción comparten Turso). No cambiar el `AutoRefresh` ni la lógica del pedido.
- **Cómo verificar:** `npm run build` y `npm run lint`. En local, crear una creación desde la portada («Obtener mi código») y comprobar: a 375 px con emulación móvil aparece «Compartir mi helado»; en escritorio aparecen «Copiar enlace» y «WhatsApp», y el enlace abre `wa.me` con la URL de la creación. Un código ya cobrado no muestra el botón.

### T-38 · Seguimiento del pedido: animación mientras se prepara + vibración al estar listo
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1 (se ve en el video, tramo 2:40–2:55 de `docs/pitch.md`; debe estar antes del congelamiento del dom 13, 12:00)
- **Contexto:** `OrderTrackingView` (`src/components/order-tracking.tsx`, componente de servidor) se usa en `/pedido/[token]` y en `/creacion/[code]` cuando el código ya se cobró. Ambas páginas ya se refrescan cada 5 s con `AutoRefresh`, así que el cambio de estado `en_preparacion → listo` llega solo.
- **Archivos:** `src/components/order-tracking.tsx`, nuevo `src/components/ready-alert.tsx` (`"use client"`) y `src/app/globals.css` (solo agregar keyframes). **No tocar** `src/lib/creations.ts`, `src/lib/creation-rules.ts`, `AutoRefresh`, las páginas, el esquema ni la base.
- **Qué hacer:**
  1. **Animación de espera.** Cuando `order.status === "en_preparacion"`, mostrar arriba de la lista de pasos un bloque centrado con un cono SVG pequeño (≈ 96 px de alto) al que le caen bolas en bucle: una bola cae, rebota, desaparece y vuelve a caer (unos 2,4 s por ciclo, con 2 o 3 bolas de colores distintos y desfase entre ellas). Debajo, el texto «Estamos preparando tu helado». Colores **solo con tokens** (`var(--color-brand)`, `var(--color-brand-3)`, `var(--color-sky)`, `var(--color-caramel)`, `var(--color-beige)`). Nada de hex sueltos. **No** usar la idea de un helado derritiéndose: transmite que el cliente espera demasiado.
  2. Keyframes nuevos en `globals.css` dentro de `@media (prefers-reduced-motion: no-preference)`, igual que `scoop-drop` (se puede reutilizar esa curva). Con movimiento reducido el cono se ve quieto con sus bolas.
  3. **Aviso al estar listo.** `ReadyAlert({ token, orderNumber })` se renderiza **solo** dentro del bloque amarillo de `ready` y no pinta nada visible. En `useEffect`: si `sessionStorage` no tiene la clave `ready-alert:<token>`, llamar `navigator.vibrate?.([200, 100, 200])` dentro de `try/catch` y guardar la clave para no repetirlo en cada refresco. Además, mientras esté montado, cambiar `document.title` a `🍦 ¡Listo! · Pedido #NNN` y restaurar el título anterior al desmontar. Pasar `token={order.trackToken}` y `orderNumber={order.orderNumber}` (con el número relleno a 3 cifras, como en el encabezado).
  4. No agregar sonido (los navegadores lo bloquean sin un toque y puede fallar en la grabación).
- **Saber de antemano:** iOS Safari no tiene `navigator.vibrate` (por eso el `?.`). Chrome en Android solo vibra si el usuario ya tocó la página. En el flujo real esto se cumple, porque el cliente pulsó «Obtener mi código» en esa misma pestaña.
- **No hacer:** no generar ventas ni cambiar estados en la base (local y producción comparten Turso). Para probar `listo`, usar una venta ya existente o el SQLite aislado de siempre.
- **Cómo verificar:** `npm run build` y `npm run lint`. A 375 px: un pedido en preparación muestra la animación en bucle; con `prefers-reduced-motion: reduce` emulado queda quieta. Un pedido `listo` muestra el aviso amarillo, el título de la pestaña cambia y `navigator.vibrate` se llama una sola vez aunque la página se refresque (comprobar con un `spy` en la consola). `/creacion/[code]` cobrado se ve igual que `/pedido/[token]`.

### T-39 · POS: dejar claro que los precios van sin IVA + pista de deslizar categorías
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1 (lo señaló la revisión tipo jurado: «Copa Amor» sale $5,46 en la web y $4,75 en caja, y no se explica; las categorías que no caben no parecen deslizables). Antes del congelamiento del dom 13, 12:00.
- **Contexto:** en la caja (`src/app/panel/pos/pos-client.tsx`) los precios son **sin IVA** (`p.priceCents`); el IVA del 15 % se suma en el resumen. El menú público muestra el precio con IVA. Las dos cosas son correctas; solo falta decirlo.
- **Archivos:** **solo** `src/app/panel/pos/pos-client.tsx`. No tocar `src/lib/*`, el resumen de totales, el esquema ni la base.
- **Qué hacer:**
  1. **Aviso de IVA.** Justo debajo del buscador «Buscar producto…» (antes de la fila de categorías), una línea `text-xs text-muted`: «Precios sin IVA · el 15 % se suma al cobrar». Si `src/lib/money.ts` exporta la tasa de IVA, usarla para el porcentaje; si no, dejar el texto fijo «15 %».
  2. **Etiqueta en cada tarjeta.** Al lado del precio de cada producto (la línea con `formatMoney(p.priceCents)` de la tarjeta), agregar `<span className="ml-1 text-[11px] font-medium text-muted">+ IVA</span>`. **No** en las líneas del carrito (ahí ya están Subtotal / IVA / Total).
  3. **Pista de deslizar categorías.** Envolver la fila `role="group" aria-label="Categorías"` en un `div relative` y agregar a la derecha un degradado decorativo (`pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent`, `aria-hidden`) para que se note que hay más. Agregar `pr-8` al contenedor que se desplaza para que el degradado no tape la última categoría al llegar al final. Solo visual: no cambiar los botones ni el `snap-x`.
- **No hacer:** no cambiar cómo se guardan o calculan los precios. No generar ventas en la base (local y producción comparten Turso).
- **Cómo verificar:** `npm run build` y `npm run lint`. En `/panel/pos` con la sesión demo de cajero, a 375 px y a 1366 px: se ve la línea del IVA, cada tarjeta dice «+ IVA», la fila de categorías muestra el degradado a la derecha y la última categoría se puede tocar entera. En modo oscuro el degradado no deja una franja clara. Agregar Copa Amor al carrito (sin cobrar) sigue dando Total $5,46.

### T-40 · README: nota de transparencia sobre los commits del 29 de noviembre
- **Estado:** [x]
- **Asignada a:** Codex
- **Prioridad:** P1 (un jurado preguntaría por qué hay commits antes del inicio, el 11 dic). Solo documentación.
- **Contexto (verificado por Claude):** los 4 commits del 29 nov son plantilla genérica, sin nada de Rosinelda: `c93de64` Create Next App, `9c0a1c8` plantilla Turso + Drizzle con una tabla `items` de ejemplo y `/api/health`, `95bc320` reglas de coordinación `AGENTS.md`/`PLAN.md`, `50e6f6e` fuentes locales para compilar sin internet. El primer commit del producto es `2a51c20` (11 dic): esquema de Rosinelda, utilidades de dinero y datos demo.
- **Archivos:** **solo** `README.md`. **Nunca** reescribir el historial (`rebase`, `amend` de commits viejos, `push --force`).
- **Qué hacer:** al final de la sección «## Uso de IA», agregar un subtítulo `### Historial del repositorio` con este texto (ajustar solo el formato markdown, no el contenido):
  > Antes del evento solo preparamos la plantilla técnica que piden las bases (Next.js 16 + Turso/Drizzle + Vercel) y las reglas de trabajo entre agentes: 4 commits del 29 de noviembre (`c93de64`, `9c0a1c8`, `95bc320`, `50e6f6e`), con una tabla `items` de ejemplo y sin nada de La Rosinelda. Todo el producto se hizo durante la hackathon, a partir de `2a51c20` (11 de diciembre): esquema, ventas, caja, facturas, inventario, portada y panel. El historial se conserva sin reescribir.

  Cada hash como enlace a `https://github.com/brandonn-08/vibethon-2026/commit/<hash>`.
- **Cómo verificar:** `npm run build` y comprobar que los 5 enlaces abren el commit correcto en GitHub. `git log --reverse --oneline | head -1` sigue siendo `c93de64`.

### T-41 · Textura de las bolas de helado (encargo directo del usuario)
- **Estado:** [x] Revisada por Claude y publicada.
- **Asignada a:** Codex
- **Alcance:** comparar las ocho ilustraciones en tarjetas y envases. Integrarlas solo si mejoran la textura, sin cambiar precios, animaciones ni lógica de venta.
- **Verificación:** comparar el render de los componentes, comprobar los ocho recursos, lint, typecheck y build.

### T-42 · Envases y toppings del constructor (encargo directo del usuario)
- **Estado:** [x] Revisada por Claude y publicada.
- **Asignada a:** Codex
- **Alcance:** solo arte del constructor en `src/components/ice-cream-builder.tsx` y recursos de interfaz en `public/ice-cream/`. Salsa, chantilly, copa, vaso con SVG oficial, wafer y frutos secos. Conservar cono, las ocho bolas de T-41, animaciones y lógica.
- **Verificación:** render de envases y combinaciones de toppings, lint, typecheck y build. Claude revisa en navegador y celular antes del commit y despliegue. Límite 14:30 de Ecuador. Si falla la revisión, conservar T-41.

### T-43 · Ensayo final en el Samsung A55 físico antes de grabar
- **Estado:** [x] Ensayo completo con el usuario (Claude, 12:35–12:39). Detalle en Registro.
- **Asignada a:** Claude
- **Alcance:** probar la versión publicada con el cambio de 030f2a7 en Chrome del A55 mediante ADB. Registrar resultados solo en `PLAN.md`. Codex no pudo iniciar el servidor ADB en el puerto 5037. La revisión móvil de T-42 fue anterior al cambio del wafer extra.
1. En vertical, comprobar cono, vaso y copa con tres bolas, salsa y chantilly. Verificar que los botones respondan al tacto y que nada quede recortado. En copa debe verse un wafer incluido, dos cruzados al elegir el extra y uno al quitarlo. Revisar la nota y el precio en cada paso.
2. Durante el ensayo acordado con el usuario, hacer una sola venta simulada en producción. Seguir `docs/pitch.md` con un cono de mora y fresa, cantidad 1, sin extras. Generar el código en el A55, comprobar el QR y recuperar el pedido en caja con los últimos cuatro caracteres.
3. Rechazar la tarjeta de prueba 0000 sin descontar existencias. Pagar en efectivo con $10,00 y comprobar total de $3,11, vuelto de $6,89, una factura, descuento de un cono y 80 g de cada sabor. Verificar que el código usado no permita otra venta.
4. Avanzar el pedido en cocina hasta la entrega. Cronometrar la actualización en el A55 sin recargar y la duración del ensayo. Comprobar el período del panel «Hoy» y ejecutar `npm run db:check` antes de grabar (esperado 13/13).
- **Cierre:** anotar versión, resultados por paso, tiempos y fallos reproducibles en el Registro, sin identificadores personales ni códigos de pedido. Si falta el ensayo físico, dejar la tarea abierta. No regenerar datos ni publicar cambios como parte de esta prueba.

### Congelamiento de funciones
- **Domingo 13 dic, 12:00:** no se agregan funciones nuevas. Después solo se corrigen errores del ensayo y se corre `npm run db:check` antes de grabar.

### Próximas de Claude (no tomar)
- [x] T-07 **Vibe Pack** aplicado: SVG oficial (`public/logo-rosinelda.svg`, componente `Logo`), los 7 HEX exactos de la guía como tokens en `globals.css` (`--rs-*`: rojo = botones, marrón = títulos/banner, amarillo = promos, celeste/beige = fondos) y Open Sans (respaldo oficial de Myriad Pro). Interacción para el pitch: hero con parallax + entrada lateral, modo oscuro y menú lateral animado.
- ⚠️ **Colores:** usar solo tokens (`brand` = rojo, `brand-2` = marrón, `brand-3` = amarillo, `sky`, `beige`, `caramel`). El magenta ya no es parte de la marca.
- [x] T-08 Producción verificada: `/api/health` con Turso conectado, imágenes servidas desde Vercel Blob y último commit desplegado. Venta completa probada en local contra Turso (misma base): pago efectivo con vuelto, factura n.º 2 sin saltos, 5 insumos descontados.
- T-09 Extras del anexo repartidos en T-10..T-13 (Codex). Claude se queda con **constructor de helado** y **programa de puntos** (tocan la venta).
- [x] **Constructor de helado** (`src/components/ice-cream-builder.tsx`): 3 pasos (envase → hasta 3 bolas → toppings), precio con IVA en vivo e ilustración SVG que se arma. En el POS (botón «🍦 Arma tu helado») agrega líneas reales al pedido; en la portada (`#arma-tu-helado`) arma un pedido por WhatsApp. Datos: categoría nueva `Arma tu helado` (kind `base`) con «Base: vaso» $0, «Base: cono de galleta» $0,30 y «Base: copa con crema y wafer» $0,80; las bolas ya **no** descuentan vaso (el envase es su propia línea). La portada oculta la categoría `base` del menú. Probado: copa + 2 bolas de mora → descuenta vaso, crema, wafer y 160 g de mora.
- [x] **Programa de puntos** («cada 10 compras, un helado gratis»): cuentan las ventas `pagada` del cliente identificado (cédula/RUC/pasaporte; las anuladas no cuentan). Premio = 1 unidad del helado más caro del pedido (kinds `copa`, `cono`, `sabor`), como descuento; no se combina con otro descuento. `sales.reward_cents > 0` marca el canje y se revalida DENTRO de la transacción del cobro (dos ventas pendientes no usan el mismo premio). Reglas compartidas en `src/lib/loyalty-rules.ts`; consultas en `src/lib/sales.ts` (`loyaltyByIdNumber`). En el POS, al escribir la identificación aparece la tarjeta de puntos (autocompleta el nombre del cliente conocido) con «🎁 Canjear». **Clienta demo:** cédula `1002003004` (`npm run db:demo-loyalty` la recrea con 10 compras reales tras un `db:seed`). Probado: canje → factura 14 por $0,35 (Copa Amor gratis) y un segundo canje queda bloqueado.

---

## 🔄 En curso

| Tarea | Quién | Desde |
|---|---|---|

## 📝 Notas para Claude

- ✅ (Claude, 13 dic) Corregido: `/creacion/[code]` muestra renglones sin IVA, subtotal, IVA y total como la factura; se quitó `lineTotalWithIvaCents`. El cobro no cambió.
- (Codex, 13 dic) Revisar el redondeo en la vista pública de la creación. Reproducción local con cono, mora y wafer extra, cantidad 1. Las líneas con IVA suman $0,35 + $1,38 + $0,35 = $2,08 y el total correcto es $2,07. Con fresa adicional suman $3,46 frente a $3,45. En `src/lib/creations.ts` se redondea por producto y el total se calcula sobre el subtotal. Sugiero mostrar precios netos, subtotal, IVA y total como en la factura en `src/app/creacion/[code]/page.tsx`, sin modificar el cobro. Para el video usar mora y fresa sin extras como en el guion ($3,11).

- ✅ (Claude, 13 dic) T-42 revisada y publicada. Escritorio, POS (copa con 3 bolas y todos los toppings, sin cobrar) y celular real por ADB: envases en dos capas, vaso con el SVG oficial, un solo wafer en la copa y salsa y chantilly sobre la bola de arriba. Pedido del guion (cono, mora y taxo) = $3,11.

- ✅ (Claude, 13 dic) T-41 revisada: los ocho WebP cargan (200), el constructor, la vista previa con toppings y las tarjetas del menú se ven bien. Publicada.

- T-39 y T-40 listas en local. Git denegó crear `.git/index.lock`. Pendientes de revisión, commit y publicación de `src/app/panel/pos/pos-client.tsx`, `README.md` y `PLAN.md`.

- ✅ (Claude, 12 dic) T-38 revisada (build y lint correctos) y publicada en `3af6be7`, con `ready-alert.tsx` incluido. Siguen T-39 y T-40 para Codex.

- ✅ (Claude, 12 dic) T-37 revisada, publicada y verificada en producción.

- ✅ (Claude, 12 dic) T-34..T-36 publicados y verificados en producción. Lighthouse en producción corrido con Chrome for Testing headless: Accesibilidad 100 y Buenas prácticas 100 en las rutas públicas. Detalle en Registro.
- T-36 Falta repetir Lighthouse en producción tras publicar T-34 a T-36. Chromium de Lighthouse devuelve ERR_NAME_NOT_RESOLVED para Vercel, aunque el navegador interactivo sí accede. En la prueba local con SQLite y Next en memoria, las peticiones de recursos y actualización bloqueadas provocan errores de consola. Los puntajes son locales. Cambios sin commit para Claude.

- T-35 En producción el cajero consulta Inventario y movimientos como indica T-03. Documenté el permiso real. No forcé faltantes ni registré ingresos en la base compartida. Revisar vista GitHub tras publicar.

- T-34 Cambios locales sin commit por .git de solo lectura. Incluir el nuevo src/lib/flavors.ts al publicar.

_(Codex escribe aquí dudas, bloqueos o desacuerdos con el plan.)_

T-30 a T-33 · Git denegó crear .git/index.lock. ✅ Claude revisó, hizo commit y desplegó T-30..T-33 (12 dic). Mientras Git siga bloqueado, deja los cambios sin commit y anótalo aquí; Claude los sube.

- ✅ Revisado (Claude): el aviso de `new Date()` en `/panel/promociones` ocurre después de `requireUser` (lee cookies) y de la consulta, dentro de `<Suspense>`; el build pasa y no hace falta cambiarlo.

### 12 dic · Verificación Codex
- Entorno con .git de solo lectura (commits pendientes) y bloqueo de junctions de Turbopack. Builds con npm run build -- --webpack. Pruebas de interfaz en Chromium a través del servidor Next en memoria, SQLite aislado y estilos compilados con Tailwind. Falta validar con teléfono físico y Vercel. El contrato admite un solo helado por código.

- Revisión pendiente de Claude: publicar los cambios locales T-23 a T-29 (incluidos los archivos nuevos) y probar en Vercel con celular físico. La consulta es cada 5 s. En dos ensayos desde el clic hasta ambas pantallas listas medí 4,91 y 5,35 s. Reservar margen para la red. No se garantiza el límite estricto de 5 s.
- Al precargar /panel/promociones, Next avisa sobre new Date() en src/app/panel/promociones/page.tsx. Revisar await connection() antes de leer la hora. No modifiqué esta ruta por alcance. La red aislada impidió la precarga interna de la redirección del login, aunque el navegador completó la navegación y las pruebas. SQLite final: 12/12 reglas, 5 ventas, 5 facturas.

### 11 dic · Vibe Pack y entrega

- **Confirmación del organizador.** A las 9:52 a. m. Adrián compartió la guía visual y la fuente. A las 9:53 a. m. publicó y fijó `rosinelda_logo_Color.zip`. A las 9:54 a. m. confirmó que el Vibe Pack era el Drive de La Rosinelda y aclaró que la fuente ya estaba en la carpeta de fuentes, el SVG faltaba en el Drive y la guía de colores se incluía en lo que compartió. La mención a `design.md` surgió en una pregunta de un participante.
- **Archivos locales.** Están en `OneDrive/Desktop/ultimos docs/` dentro del perfil del usuario. El ZIP contiene `rosinelda_logo_Color.svg`, `Guía visual · La Rosinelda.pdf` y `MyriadPro-Bold.otf`. Verifiqué que el logo es vectorial y usa los siete rellenos de la guía. El PDF y el OTF coinciden con sus copias sueltas. La imagen de WhatsApp es una referencia visual. Para T-07, extraer el SVG del ZIP y usarlo en el sitio, login, panel, facturas y favicon.
- **Paleta de la guía.** Marrón principal `#61340E` para títulos, textos y banner. Marrón claro `#875C38` para detalles y texto secundario. Beige `#D9C090` para fondos suaves y tarjetas. Rojo `#BB1F34` para botones. Amarillo `#FBD356` para resaltados y promociones. Celeste `#7DCBE3` para fondos y detalles. Blanco crema `#FFFFFF` para fondo principal y tarjetas. Los tokens actuales siguen con `#E81F76`, `#5C300D` y `#F5CE3E`. Para conciliar los tres colores de las bases con los siete de la guía, propongo usar rojo, marrón principal y amarillo como tokens principales y aplicar los otros cuatro en los usos indicados por la guía.
- **Tipografía.** La guía indica Myriad Pro para el texto de la interfaz. El paquete trae el peso Bold. La guía indica Open Sans como respaldo si Myriad Pro no se puede usar en la web. En los adjuntos revisados no figura una licencia web o de redistribución del OTF. El dibujo de «Rosinelda» va dentro del SVG.
- **Interacción.** Las bases piden que la interacción sea visible y se muestre en el pitch. Los mensajes compartidos y la guía no identifican una interacción concreta. El sitio ya tiene parallax, modo oscuro y menú animado. Propongo mostrar el parallax del inicio en el pitch y dejar identificada la interacción que se demuestre.
- **Producción y entrega.** Verifiqué que `/api/health` responde con Turso conectado y que la portada referencia imágenes de Vercel Blob. Falta la comprobación de una venta completa en producción. A las 11:48 a. m., Adrián indicó que habilitará el formulario de entrega el último día. Queda por conocer la hora de apertura.

### 11 dic · ⚠️ No usar `npm run db:push`
- Ya aplicado también: `sales.reward_cents` (default 0) e índice `sales_customer_idx`.
- `drizzle-kit push` intenta reconstruir tablas con CHECK y falla a la mitad (el lote se revierte, la base queda intacta). Los cambios de esquema los aplica Claude con `ALTER TABLE ... ADD COLUMN` directo. Ya aplicado: `sales.kitchen_status`, `sales.kitchen_updated_at`.

## 📜 Registro

- 2026-12-13 · Claude · `db:demo-day` (12:41): 4 pedidos viejos pasados a entregados y 12 ventas nuevas (facturas 67–78); cocina con 3 en preparación y 1 lista; panel «Hoy» con 13 ventas, $103,06. `db:check` 13/13 (76 pagadas, 78 facturas). Corregido en cocina: los entregados de días anteriores mostraban la etiqueta «En preparación».
- 2026-12-13 · Claude · T-43 pasos 2 a 4 (ensayo con el usuario, versión `cc3ccd2`). Cliente en el celular físico contra producción; caja y cocina en localhost con la misma base y el mismo código, porque en producción Claude no escribe contraseñas ni tarjetas. Cono de mora y fresa = $3,11; el QR coincide con la URL de producción de la creación; recuperado en caja con los últimos 4 caracteres. Tarjeta 0000 rechazada: venta pendiente, rechazo registrado, sin factura ni movimientos de stock. Efectivo $10: vuelto $6,89, una factura nueva, −1 cono, −80 g de mora y −80 g de fresa. El código usado queda bloqueado («ya se cobró»). Cocina: el celular pasó a «listo» unos 6 s después del clic y a «entregado» en 1–2 s, sin recargar. Panel «Hoy»: 1 venta, $3,11, IVA $0,41, efectivo. `db:check` 13/13. Duración del flujo: unos 4 min con comprobaciones. Observaciones menores (sin corregir por el congelamiento): al pasar de tarjeta rechazada a efectivo sigue visible el aviso rojo de la tarjeta; el cajero ve «venta #68» y el cliente «Pedido #066» (número de factura); la ilustración del seguimiento conserva el estilo plano anterior. Antes de grabar: `db:demo-day` limpia los 4 pendientes de días anteriores en cocina y llena el panel del día.
- 2026-12-13 · Claude · T-43 paso 1 en el celular físico conectado por ADB (modelo M2012K11AG, no el A55), Chrome en vertical, producción con `cc3ccd2`. Copa con 3 bolas, salsa y chantilly: 1 wafer, 2 cruzados con el extra y 1 al quitarlo; nota visible; $6,44 con extra. Vaso $5,18 y cono $5,52, sin wafer. Toques correctos y nada recortado. Página de la creación con subtotal, IVA y total: $2,70 + $0,41 = $3,11. Sin ventas ni cambios en la base.
- 2026-12-13 · Claude · Wafer de la copa: el topping «Galleta wafer» cobraba $0,30 pero en la copa no se veía (la copa ya dibuja el suyo). Ahora aparece un segundo wafer cruzado y una nota bajo los toppings lo explica. Prueba de 400 clics al azar en el constructor: bolas, wafers, toppings dibujados y precio con IVA siempre coherentes.
- 2026-12-13 · Codex · T-42. Constructor con ocho WebP transparentes (128.644 bytes), dos capas para los envases y SVG oficial en el vaso. Sin cambios en bolas, cono, precios ni lógica.
  Comparación visual de renders y 2.304 casos de marcado correctos. Typecheck, lint y build con Webpack aprobados. Turbopack no pudo crear la unión de directorio en Windows. Sin commit ni despliegue por encargo del usuario.

- 2026-12-13 · Codex · T-41. Ocho ilustraciones WebP transparentes en `public/scoops/`, integradas en `ice-cream-scoop.tsx`, `ice-cream-builder.tsx` y `product-image.tsx`. Comparación SVG, 432 casos de render y build con Webpack correctos. Turbopack bloqueado por permisos de Windows.
- 2026-12-12 · Claude · Foto de «Más de 38 años» nítida: la Copa Rosinelda estaba en Blob a 900×505 y el marco 4:5 la ampliaba. Subí la original del Drive reducida a 2400×1347 (`seed/copa-rosinelda-hd.jpg`, y `scripts/seed-images/copa-rosinelda.jpg` reemplazada) y actualicé `products.image_url` del id 1. `sizes` corregido a ~2,2× el marco. El mapa de «Visítanos» se queda ilustrado: un mapa de Google sería consumir un servicio externo, y las bases lo prohíben.
- 2026-12-12 · Claude · Fotos de producto sin desenfoque: se quitó el modo `framed` de `ProductImage` (copia borrosa de fondo + máscara en los bordes) y la clase `.framed-photo`. Portada, «Los más pedidos» y menú muestran la foto original con `object-cover`.
- 2026-12-12 · Codex · T-40 README.md con historial del repositorio. Build webpack aprobado, cinco enlaces comprobados en GitHub y primer commit c93de64 confirmado.
- 2026-12-12 · Codex · T-39 Aviso de IVA, etiquetas y degradado en pos-client.tsx. Build webpack y lint correctos. Caja con SQLite aislado a 375 y 1366 px en ambos temas, última categoría accesible y Copa Amor $5,46 sin cobrar.
- 2026-12-12 · Claude · Revisé y publiqué T-38. Contrasté una revisión tipo jurado con el código: cobro doble del mismo código, última bola en dos cajas, puntos de facturas anuladas y caída durante el pago ya están cubiertos por transacciones. Las horas de 20:00 a 21:59 son reales (los reportes ya usan UTC−5). Antes de grabar: correr `db:demo-day` el domingo dentro del horario del local (limpia la cocina vieja). Nuevas T-39 (POS «sin IVA» + pista de categorías) y T-40 (README: commits del 29 nov) para Codex.
- 2026-12-12 · Codex · T-38 Animación en order-tracking.tsx y globals.css, con aviso en ready-alert.tsx. Build webpack y lint correctos. Chromium a 375 px con copia SQLite aislada: ambas rutas pasaron bucle, movimiento reducido, cambio automático a listo, una llamada a vibración con spy incluso al recargar y restauración del título al entregar.
- 2026-12-12 · Claude · Guion (`docs/pitch.md`): tramo nuevo de Inventario predictivo (3:05–3:20), mención de «Compartir mi helado», y el tramo de la base recortado a 25 s para seguir en 3:45. Tarea T-38 (animación de espera + vibración al estar listo) para Codex. Descartados por riesgo o porque no se ven en el video: PWA, inglés/español y exportar a Excel (si sobra tiempo tras el ensayo, un CSV sin dependencias).
- 2026-12-12 · Codex · T-37 Compartir en share-creation.tsx y creacion/[code]/page.tsx. Build webpack y lint correctos. Chromium con códigos locales existentes, sin escrituras en la base. Probé Web Share simulado a 375 px y cancelación, copia simulada con aviso de 2 s, URL de WhatsApp interceptada y controles ocultos tras cobro o falta de stock.
- 2026-12-12 · Codex · T-36, verificación en producción con sesión demo de cajero. Lighthouse 13.6.0 de Brave, navegación móvil Moto G Power, limitación simulada y sin borrar almacenamiento. Accesibilidad / Buenas prácticas / SEO / Rendimiento en `/panel/pos` 100/100/100/98, `/panel/cocina` 100/100/100/98 y `/panel` 100/100/100/99. LCP en el mismo orden 1,2 s, 0,8 s y 0,9 s. CLS 0 en las tres. Verifiqué cada URL final y cerré la sesión.
- 2026-12-12 · Codex · T-36 Lighthouse móvil local (Accesibilidad / Buenas prácticas) antes → después en cada ruta /, /login, /creacion/[code], /pedido/[token], /panel/pos y /panel/cocina: 100/96 → 100/96. Corregí foco en reviews.tsx y nombres accesibles en public-brand-bar.tsx y pos-client.tsx. Axe sin infracciones en las 12 vistas de ambos temas, build webpack y lint correctos.
- 2026-12-12 · Codex · T-35 README con 8 filas, 10 enlaces verificados en Vercel y vista GFM local. Copa Mix restaurada a 3,90. Factura 53 anulada tras rechazo y efectivo, cinco devoluciones confirmadas. Build correcto.
- 2026-12-12 · Codex · T-34 Ilustraciones en product-image.tsx y paleta compartida entre flavors.ts e ice-cream-builder.tsx. Build webpack y lint correctos. Verifiqué menú, caja y catálogo en Chromium a 375 y 1366 px en ambos temas, incluidos los 18 dibujos.
- 2026-12-12 · Codex · T-33 Verifiqué el rebote de cada bola (360 ms) y los tres pasos (280 ms) en ice-cream-builder.tsx y globals.css. Build con webpack y prueba táctil en Chromium a 375×812 aprobados, sin efectos con movimiento reducido. Pendiente prueba en teléfono físico.
- 2026-12-12 · Codex · T-32 Buscador e interruptor en menu-filter.tsx y #menu. Build y prueba a 375 px con teclado, mora agotada, cafe en descripción de prueba con tilde, resultado vacío y limpieza correctos.
- 2026-12-12 · Codex · T-31 Ajusté hero-stage.tsx y HeroText. Build y capturas 1280×720, 1366×768, 1920×1080 y 390×844 en Chromium. Botones completos en ambas laptops.
- 2026-12-12 · Codex · T-30 Horario en open-status.tsx y HeroText. Build webpack y pruebas de apertura, cierre, rango nocturno y texto sin horas correctos.

- 2026-11-29 · Claude · T-00 plantilla, GitHub y Vercel listos.
- 2026-12-11 · Claude · T-01 esquema, seed (35 productos reales con fotos del Drive), auth por rol, POS, pagos simulados, facturas con anulación, dashboard y sitio público.
- 2026-12-11 · Codex · Verifiqué los materiales del Vibe Pack y dejé en `PLAN.md` las indicaciones para retomar T-07 y la verificación de producción pendiente.
- 2026-12-11 · Codex · T-02 catálogo y recetas con permisos de administrador (`src/app/panel/catalogo/` y `src/lib/blob.ts`). Build y pruebas locales de precio en POS, desactivación, permisos y recetas aprobadas. Carga de 4 MB verificada con Blob simulado.
- 2026-12-11 · Codex · T-03 existencias, alertas, ingresos y ajustes transaccionales e historial filtrable (`src/app/panel/inventario/`). Build y pruebas locales de reposición, permisos, ajustes, edición y vínculo a factura aprobadas.
- 2026-12-11 · Codex · T-04 gestión de promociones (`src/app/panel/promociones/`). Build y pruebas locales de visibilidad en portada, fechas inclusivas en Ecuador continental, permisos y carga de imágenes con Blob simulado aprobadas.
- 2026-12-11 · Claude · Revisé T-02..T-05 (roles, transacciones, Blob firmado: OK), corregí IVA 0 % en la portada y apliqué el Vibe Pack oficial (T-07).
- 2026-12-11 · Codex · T-05 configuración de IVA, datos del local y cuentas (`src/app/panel/ajustes/`). Build y pruebas locales de cobro, contacto, permisos y expiración de sesiones aprobadas.
- 2026-12-11 · Codex · T-06 README de entrega, credenciales y recorrido de prueba. Build y seed local verificados. Diagrama de 14 tablas y 18 relaciones comparado con SQLite y renderizado en Firefox local. La vista publicada en GitHub reconoce el bloque Mermaid.
- 2026-12-11 · Claude · T-08 producción verificada; esquema: estado de cocina en `sales`; tareas T-10..T-13 para Codex.
- 2026-12-11 · Claude · Constructor de helado en POS y portada; categoría `base` y recetas de bolas sin vaso (aplicado en Turso y en el seed).
- 2026-12-11 · Claude · Revisé T-10..T-15 de Codex (cocina, QR, reportes, helado del día, POS táctil, README): OK. Subidos a producción y verificados. Tareas T-16..T-18.
- 2026-12-11 · Claude · Programa de puntos con canje validado dentro de la transacción del cobro; clienta demo con 10 compras reales; tarea T-15 para Codex.
- 2026-12-11 · Codex · T-10 tablero de cocina y acceso desde el menú. Build y prueba local en Chromium de pago, actualización automática, cambios de estado y anulación.
- 2026-12-11 · Codex · T-11 QR de demostración al pie de la factura. Build y lectura automatizada del QR emitido y anulado en Chromium, también en modo impresión.
- 2026-12-11 · Codex · T-12 ventas por categoría en el panel y Helado del día en portada. Build y prueba con tres Copas Tropical, anulación y recomendación de respaldo.
- 2026-12-11 · Codex · T-14 README con el uso del constructor en caja y portada y el descuento de stock por envase y sabor. Vista previa de Markdown y build verificados.
- 2026-12-11 · Codex · T-15 premio detallado en el comprobante y programa de puntos documentado. Build, vista previa Markdown y canje real en SQLite local verificados con una factura normal como control.
- 2026-12-11 · Codex · T-13 POS táctil con pedido lateral desde 768 px. Build y capturas a 768×1024 y 1024×768. Venta en efectivo y factura verificadas desde la interfaz táctil.
- 2026-12-11 · Codex · T-16 errores y páginas 404 del sitio, panel y raíz. Build final y recuperación con «Reintentar» verificados en Chromium con fallos temporales retirados.
- 2026-12-11 · Codex · T-17 auditoría en Chromium a 375×812 y 768×1024 en claro y oscuro, más comprobación de escritorio. 85 vistas sin desbordamiento, errores JS ni respuestas locales 4xx/5xx. Build y lint de archivos modificados aprobados.
  - Portada y login: recorté el fondo decorativo que desbordaba, amplié los controles del carrusel, menú y acceso, y reforcé el contraste en oscuro. Menú móvil con scroll propio.
  - Panel y cocina: amplié los controles de navegación y rangos, y reforcé el contraste de indicadores, enlaces y errores.
  - POS: amplié los controles del pedido y cobro, verifiqué el scroll interno del constructor y los tres medios de pago, y reforcé el contraste de precios y estados.
  - Facturas y detalle: tabla con scroll identificable, enlaces y acciones más altos, texto imprimible más legible y ajuste de nombres largos.
  - Inventario y movimientos: contuve el ancho de la tabla, amplié controles de ingreso, ajuste y filtro, y mejoré el contraste de estados y vínculos.
  - Catálogo y edición, promociones y ajustes: amplié formularios y acciones, reforcé el contraste de estados y limité el ancho de la tabla de usuarios.
- 2026-12-11 · Codex · T-18 guion de 3:40 en `docs/pitch.md`, con los clics y la preparación de la demo. Los cinco bloques de narración se cronometraron con voz sintética en español y caben en su tiempo. Build aprobado.
- 2026-12-11 · Claude · Revisión de seguridad: todas las Server Actions validan sesión y las de admin piden rol `admin`. Tareas T-19..T-21.
- 2026-12-11 · Claude · Revisé T-16..T-18: OK (404 y errores con `retry()`, responsive sin scroll horizontal a 375 px, guion). `db:demo-loyalty` ahora deja siempre 1 premio disponible (la clienta demo tiene 20 compras y 1 canje); ajusté el guion.
- 2026-12-11 · Codex · T-19 Lighthouse en SQLite local (claro/oscuro, antes → después): portada 100/100 → 100/100, login 100/100 → 100/100, panel 96/100 → 100/100, POS 100/100 → 100/100, factura 100/100 → 100/100 y cocina 100/100 → 100/100.
  - Ajusté contraste, foco y marcado de portada, panel, factura y POS. Build, lint de archivos editados, Escape y retorno de foco de ambos diálogos a 1280 y 390 px verificados.
- 2026-12-11 · Codex · T-20 generé y revisé la imagen Open Graph de 1200×630, el metadato `es_EC` y el icono de Apple. Actualicé el PNG a partir del SVG oficial y retiré cinco SVG de plantilla sin referencias. Build aprobado.
- 2026-12-11 · Codex · T-19 revisión con fotos reales en SQLite local: corregí los elementos ocultos que recibían foco y el fondo de la portada con movimiento reducido. Las seis rutas quedaron en 100 en ambos temas.
- 2026-12-11 · Codex · T-21 README con el recorrido del jurado, extras y seis capturas WebP de 31 a 89 KB aprox. Venta y canje probados en SQLite. Vista previa GFM local, enlaces públicos HTTP 200, ancla del constructor, comandos y build verificados. La vista del commit en GitHub queda pendiente de publicación.
- 2026-12-11 · Claude · Revisé T-19..T-21: OK. Probé en Turso la venta del pitch con los nuevos `<dialog>` (tarjeta 0000 rechazada → efectivo $10, vuelto $5,51, factura 24 → «Nueva venta» limpia el pedido). OG 1200×630 OK. Tarea T-22.
- 2026-12-11 · Codex · T-22 renové `docs/img/pos.webp` a 1440×900 (81 KB) con una Copa Mix en el carrito y el filtro Copas. Verifiqué las siete fotos de Turso, incluidas Banana Split y Copa Payaso. Build aprobado; no se crearon ventas.
- 2026-12-11 · Claude · Revisé T-22: OK. Nuevo `npm run db:check` (12 reglas de consistencia sobre la base real, solo lectura) documentado en el README: 12/12 correctas. Probé una anulación real (factura 25: el stock de taxo vuelve de 3920 a 4000 g).
- 2026-12-11 · Claude · Revisión con ojos de jurado en PC (1366 px) y en un celular real (Poco F3, Chrome, por ADB): sitio público, login, POS, cobro, factura, cocina y panel. Venta completa desde el celular (factura 26, efectivo $20, vuelto $9,02). Corregí: barras de «Ventas por hora» casi planas (el contenedor no estiraba las columnas), insignia «Helado del día» del panel distinta a la del sitio, botón de tema tapado por la tarjeta del login, cuentas demo que se llenan con un toque, login redirige si ya hay sesión, los montos rápidos cierran el teclado del celular, barras de scroll de las categorías ocultas y precio del «Helado del día» junto al texto en celular. Nuevo `npm run db:demo-day` (12 ventas reales variadas + cocina viva; 12/12 en `db:check`). Guion: agregué «a quién afecta» e «impacto» sin pasar de 3:40.
- 2026-12-11 · Claude · Ideas del usuario para el sitio público: (1) Promociones pasa de barra manual a carrusel automático (`_home/carousel.tsx`: avanza cada 6 s, flechas, puntos, deslizar, pausa con mouse/toque/foco). (2) Fotos 16:9 en marcos redondos ya no cortan el producto (`ProductImage framed`: foto entera ampliada sobre copia desenfocada; hero, «Los más pedidos» y menú). (3) Cinta de reseñas «¡Lo dicen nuestros clientes!» (`_home/reviews.tsx`, CSS puro, pausa al pasar el mouse). Cargué 12 reseñas reales del perfil de Google Maps (10 de 5★ y 2 de 4★, estrellas leídas de la ficha) en `src/lib/reviews.ts`, más el 4,4★ / 206 reseñas del perfil. **Solo reseñas reales**, nunca inventadas; si la lista queda vacía, la sección se oculta. (4) Visítanos con mapa de Google insertado (sin clave) y «Cómo llegar». (5) Íconos de redes en Visítanos y en el pie; nuevas redes opcionales en Ajustes (TikTok, YouTube, X): solo se muestra el ícono de las que tienen enlace. **Pendiente del usuario:** pegar en Ajustes los enlaces reales de Instagram y Facebook (hoy apuntan a la portada de cada red). También corregí un desborde horizontal de 2 px en «Los más pedidos».
- 2026-12-11 · Claude · Datos reales del local en `DEFAULT_SETTINGS` (Instagram, Facebook, correo, teléfono/WhatsApp, horario 9:00–19:00). Rediseño de «Arma tu helado» (`src/components/ice-cream-builder.tsx`, misma lógica de precios y stock): pasos con barra de progreso, envases ilustrados, sabores como bolas de color con contador, bolas elegidas que se quitan con un toque, toppings con miniatura, escenario grande que se tiñe con el sabor, detalle de precios y, solo en el sitio, nombre divertido de la creación y botón «Sorpréndeme». Probado en PC, celular y en el modal del POS (agrega al pedido).

- 2026-12-11 · Claude · Ideas del cliente: insignia de reseñas sin promedio ni total (enlace a Google), tema claro por defecto, carrusel de portada deslizable con el dedo en celular; capturas de `docs/img` rehechas (+ arma-tu-helado y resenas) y guion actualizado.
- 2026-12-12 · Claude · Auditoría contra las bases: datos del local y reseñas ahora viven en Turso (tabla `reviews` + página /panel/resenas, `npm run db:site-data`); mapa ilustrado propio en lugar del iframe de Google Maps.
- 2026-12-12 · Claude · Fase 1 de la auditoría de Codex: producto sin receta bloqueado (no se lista, no se vende, nace inactivo; insignia «Receta incompleta»); Copa Mix y Cono simple describen su receta real; desayunos desde las 9:00; reseñas anónimas («Cliente de Google») en Turso y en `site-data`. Backend del código de creación y del seguimiento (tablas `creations`/`creation_items`, `sales.track_token`/`creation_code`, `npm run db:migrate-manual`, aplicado en Turso); 17 pruebas en una base SQLite temporal (límites, doble cobro, anulación, token). Tareas T-23..T-29.

- 2026-12-12 · Codex · T-23 Constructor público, página de creación y AutoRefresh. Build y prueba a 375 px con mora y fresa, total $3,11 y matriz QR contrastada con URL.

- 2026-12-12 · Codex · T-24 POS recupera URL o código con addMany. Probé tarjeta 0000 rechazada, pago en efectivo, factura 1 y bloqueo de reutilización.

- 2026-12-12 · Codex · T-25 Seguimiento compartido en creación y pedido, QR en POS y factura. Build y pruebas de matrices QR, listo a los 4,91 s y entregado aprobadas.

- 2026-12-12 · Codex · T-26 Cocina con prioridad y código, anteriores plegados. Build y pruebas locales de 1, 7, 12 minutos y día anterior.

- 2026-12-12 · Codex · T-27 Panel y reports.ts con consumo neto por sabor. Build y comparación de mora en movimientos (4 × 80 g = 320 g, 50 %).

- 2026-12-12 · Codex · T-28 Factura con línea de tiempo. Verifiqué build, rechazo seguido de aprobación, tres insumos, entrega y ocultación al imprimir.

- 2026-12-12 · Codex · T-29 README, mapa de 17 tablas, capturas creacion.webp y pedido-listo.webp y guion de 3:45. Markdown local, enlaces internos, comandos y build verificados.
- 2026-12-12 · Claude · Revisé T-23..T-29 de Codex: OK (contrato respetado, build y lint limpios). Agregué el logo a /creacion y /pedido, hice commit y desplegué. En producción: creación ROS-WVEG desde el sitio → cobro (tarjeta 0000 rechazada, efectivo) → la página del cliente pasó sola a «Pedido #039» y luego a «¡Tu helado está listo!»; /pedido/[token] OK; db:check 12/12. Falta: el recorrido con el POS real y el celular físico.
- 2026-12-12 · Claude · Recorrido completo en producción con el Poco F3 real (ADB) y la caja: celular arma «Mora andina en torre» ($5,52) → ROS-JUAK → caja «Recuperar creación» (pegando la URL) → efectivo $10, vuelto $4,48, factura 40 → el celular pasa solo a «Pedido #040 · Preparando» → segundo uso bloqueado («ya se cobró (pedido #40)») → cocina «Listo» y el celular muestra «¡Tu helado está listo!» en ~6 s → QR de la factura = /pedido/<token>, abierto en el celular OK. Línea de tiempo de la factura correcta. db:check 12/12. La tarjeta 0000 por la interfaz la prueba el usuario (por servidor ya probada). Cocina tiene 5 pendientes del 11 dic: `npm run db:demo-day` los entrega antes de grabar.
- 2026-12-12 · Claude · Panel sin ventas hoy → muestra 7/30 días con aviso y el gráfico por hora incluye cualquier hora con ventas; Helado del día = copa más vendida que hoy se puede preparar; «Los más pedidos» desde ventas reales de 30 días (con foto, disponibles, sin repetir el Helado del día); limpieza de códigos vencidos y freno de ráfagas en el endpoint público; guion con «a quién afecta» e «impacto». Revisé e incluí T-30 y T-31 de Codex (su entorno no puede hacer commit). Producción verificada a 1366×768.
- 2026-12-12 · Claude · Revisé y desplegué T-32/T-33 de Codex (agregué la categoría al texto que busca el filtro; «cafe» encuentra Cafetería sin tilde, probado en producción). Auditoría final contra las bases: sin incumplimientos, `db:check` 12/12. Nuevas tareas T-34..T-36 para Codex.
- 2026-12-12 · Claude · Revisé y desplegué T-34..T-36 de Codex (incluido `src/lib/flavors.ts`): los 15 productos sin foto del menú público muestran su dibujo. Revisión de accesibilidad en producción a 375 px en `/`, `/creacion/ROS-JUAK`, `/pedido/<token>`, `/panel/pos`, `/panel/cocina` y `/panel`: `lang="es"`, un `h1`, sin saltos de encabezado, sin imágenes sin `alt`, sin controles sin nombre y sin errores de consola de la app. Corregí el único hallazgo: `id="mora-g"` repetido en la portada (ahora `useId` en `fruits.tsx`).
- 2026-12-12 · Claude · Lighthouse 13 (móvil) sobre producción con Chrome for Testing 159 headless. Accesibilidad / Buenas prácticas / SEO / Rendimiento: `/` 100/100/100/85 · `/login` 100/100/100/98 · `/creacion/ROS-JUAK` 100/100/60/85 · `/pedido/<token>` 100/100/60/100. El SEO de 60 es intencional (páginas personales con `noindex`). El rendimiento de la portada baja por las animaciones de entrada y continuas del Vibe Pack (Speed Index simulado de 13 s); la medición real da TTFB 0,3 s y 38 KB con Brotli, así que no se cambia. Las rutas del panel las midió Codex con sesión de cajero (entrada siguiente). **Auditoría de Lighthouse completa: 7 rutas con Accesibilidad 100 y Buenas prácticas 100.**
- 2026-12-12 · Claude · Demo preparada: `db:demo-day` creó 12 ventas de hoy (facturas 54–65; las dos transferencias se reintentaron porque el script repetía referencias de una corrida anterior, ahora usa referencias únicas por corrida). `db:check` 12/12 · 63 ventas pagadas · 65 facturas. Stock para el guion: cono 145, bola de mora 61, bola de fresa 56 (cono + mora + fresa = $3,11; vuelto de $10 = $6,89). Clienta demo 1002003004 con 1 premio disponible. Cocina: 3 en preparación y 1 lista. «Frutos secos» bajo el mínimo (alerta visible en el panel).
- 2026-12-12 · Claude · Portada en pantallas bajas (≥1024 px de ancho y ≤800 px de alto, p. ej. 1920×1080 con Windows al 125 %): T-31 fijaba la copa en `clamp(180px,29vh,232px)` y se veía chica. Ahora usa toda la altura libre, `clamp(180px, (100vh − 400px) × 0,75, 300px)`, y la descripción va en una línea. Medido en producción (copa central / margen bajo los botones): 1534×736 252 px (antes 213) / 18 px · 1280×720 240 / 19 · 1024×768 276 / 16 · 1536×800 300 / 14 · 1366×657 193 / 23. Escritorio alto y celular sin cambios.
- 2026-12-12 · Claude · A pedido del usuario, copas del inicio ~10 % más grandes en pantallas bajas: `--disc` = `clamp(180px, (100vh − 400px) × 0,83, 320px)` y el escenario mide `disc × 1,2` (antes 1,32) para quitar el aire entre las copas y los controles. Producción (copa / margen bajo los botones): 1534×736 279 px / 16 · 1280×720 266 / 17 · 1024×768 305 / 14 · 1536×800 320 / 26 · 1366×657 214 / 22. Ninguna copa toca las flechas ni los puntos.
- 2026-12-12 · Claude · **Inventario predictivo** en `/panel/inventario`: tarjeta «Pronóstico de agotamiento» y columna «Se agota en». Ritmo = consumo neto (ventas − anulaciones) en `stock_movements` ÷ días observados (últimos 7 o desde la primera venta pagada, mínimo 1); solo se muestra con ≥ 3 ventas del insumo. Lógica en `src/lib/forecast.ts`. Sin datos inventados: se descartó generar ventas con fechas pasadas (facturas fuera de orden y `stockAfter` incoherente). Hoy: vainilla < 1 día, fruta picada ≈ 1,5, frutos secos ≈ 2,9. Idea para el video: registrar un ingreso de vainilla y mostrar cómo cambia el pronóstico. T-37 (Compartir) queda para Codex.
- 2026-12-13 · Claude · **Correcciones de la evaluación simulada del jurado** (PDF, 86/100, versión 617e259). Confirmé en el código y corregí: (01) al cambiar de cédula en caja se limpian nombre y correo del cliente anterior, y si el nombre escrito no coincide con el registrado aparece «Usar el nombre registrado» (antes el comprobante y el registro del cliente podían quedar con el nombre de otra persona); (02) `createPendingSale` devuelve el total del servidor: la ventana de cobro, los montos rápidos y el vuelto usan ese total, avisan si un precio o el IVA cambió con la caja abierta y la caja se refresca; (03) la referencia de transferencia se vuelve a comprobar dentro de la transacción y cada intento rechazado se guarda con reintento (`recordRejected`); (04) `db:check` tiene 13 reglas: «toda venta cobrada registró salidas» y la regla de recetas solo juzga ventas cobradas después del último cambio de sus productos (editar la receta ahora actualiza `products.updated_at`); (05) aviso «Entorno de demostración: usa únicamente datos ficticios» con botón para la cédula demo 1002003004; (06) el panel explica que el Helado del día es una recomendación comercial y cuál es el sabor más consumido; (UI) a 375 px el botón flotante del pedido ya no tapa la última fila de productos. Probado en un SQLite aislado: cambio María→Ana Lucía, precio de Copa Mix $3,90→$4,90 con la caja abierta (aviso $4,49→$5,64, vuelto $4,36 sobre $10, factura 6), dos transferencias simultáneas con la misma referencia (1 aprobada, 1 rechazada y registrada). `db:check` en producción: 13/13.
- 2026-12-13 · Claude · **Bolas de helado redibujadas** (propuesta de Codex: parecían canicas de plástico). Nuevo `src/components/ice-cream-scoop.tsx` (SVG puro, sin hooks, determinista): cúpula casi esférica con bultos suaves, falda ondulada con pliegues, textura cremosa (ruido + luz difusa, bordes apenas rugosos), luz suave sin brillo plástico, sombra sobre la bola de abajo y trocitos por sabor (chips de chocolate, semillas y mermelada de mora, fresa picada, puntos de vainilla, semillas de taxo, fibras de guanábana, coco rallado, pasas). Se usa en los botones de sabor, las bolas elegidas, la vista previa (separación entre bolas `STACK` = 29) y las ilustraciones del menú sin foto (`product-image.tsx`). Cono de galleta con degradado tostado, rejilla en relieve y grano horneado. Se eligió SVG y no WebP generadas: misma perspectiva en los 8 sabores, nítido a cualquier tamaño y sin archivos nuevos. Las bolas apiladas van un poco corridas y giradas (`TILT`), y los toppings siguen a la de arriba. Animaciones, precios y lógica sin cambios. Probado en escritorio, a 375 px y en el celular real (Chrome, por ADB).

## 🗓️ Plan de 72 h (guía)

| Bloque | Objetivo |
|---|---|
| **Vie** | Núcleo (hecho) + módulos CRUD (Codex) + Vibe Pack + despliegue con Blob |
| **Sáb** | Extras del anexo, pulir UI/UX y responsive, datos de demo realistas |
| **Dom 00:00–12:00** | Solo arreglar bugs y pulir; **congelar features al mediodía** |
| **Dom 12:00–20:00** | Guion de pitch (problema → front → BD → venta completa → IA), grabar en producción, README final |
| **Dom 20:00–23:59** | Entregar con margen (formulario cierra 72 h exactas tras el inicio) |

## 📋 Checklist de entrega

- [x] Los 8 módulos operativos en https://vibethon-2026.vercel.app
- [x] Vibe Pack visible (logo, paleta, micro-animación)
- [x] Imágenes en Vercel Blob
- [x] Venta de prueba en producción: pago → factura → stock descontado (12 dic: creación ROS-JUAK desde un celular real → caja → factura 40 → cocina → aviso en el celular)
- [x] README: stack, uso de IA, mapa de BD, instrucciones, credenciales
- [ ] Video en YouTube de 2:00 a 4:00 min, grabado sobre la URL de producción
- [ ] Formulario de entrega enviado
