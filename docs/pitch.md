# Guion del pitch · La Rosinelda

**Duración objetivo: 3:40.** Graba la demo en [producción](https://vibethon-2026.vercel.app/). Lee solo las citas. Usa los tiempos de pantalla para ordenar los clics y dejar que se vean los resultados.

## 0:00–0:20 · La Rosinelda y el problema

> La Rosinelda es una heladería de Ibarra que atiende desde 1988. El reto era mostrar su menú a los clientes y registrar, con cada venta, cuánto se cobró y qué ingredientes salieron del inventario. Sin eso, la dueña no sabe qué se vendió, el cajero calcula a mano y los insumos se acaban sin aviso.

**Pantalla y clics.** Abre la portada a 1280×720 y deja visible el logo y las copas del inicio. Mantén el puntero quieto hasta el siguiente bloque.

## 0:20–1:00 · Sitio público en computador y celular

> En el computador, el logo oficial y los colores de La Rosinelda identifican la página desde el primer vistazo. Al mover el cursor, las copas y las frutas se desplazan a distinta velocidad. Ese parallax es la interacción de nuestro Vibe Pack.
>
> En el celular las copas se pasan deslizando con el dedo, y más abajo están las reseñas reales que dejaron los clientes en Google. El cliente también puede armar su helado: elige el envase, los sabores y un topping, y ve el dibujo y el precio con IVA al instante. Su creación llega a la heladería por WhatsApp.

| Tiempo | Pantalla y clics |
| --- | --- |
| 0:20–0:35 | En la portada de escritorio, mueve el puntero de izquierda a derecha sobre las copas y detente un segundo para que se note el efecto. |
| 0:35–0:43 | Pasa a la pestaña con DevTools en **390×844** (táctil activado). Arrastra el carrusel de copas hacia la izquierda dos veces. Pulsa **Abrir menú**. |
| 0:43–1:00 | En el menú móvil, elige [**Arma tu helado**](https://vibethon-2026.vercel.app/#arma-tu-helado). Pulsa **Copa con crema y wafer** → **Siguiente →** → **Mora** y **Fresa** → **Siguiente →** → **Chispas de chocolate**. Baja a **Tu creación** y muestra el dibujo, el total y **Pedir por WhatsApp**. |

## 1:00–1:40 · Qué guarda la base de datos

> La base está en Turso. Guardamos el dinero en centavos enteros. Cada venta enlaza sus productos, sus intentos de pago y su factura.
>
> Una sola transacción registra el cobro aprobado, emite la factura y descuenta los ingredientes según la receta. Si un paso falla, se revierten los cambios. El historial conserva cada movimiento y el saldo resultante.
>
> En ventas también guardamos el importe del premio de puntos y el estado del pedido en cocina.

| Tiempo | Pantalla y clics |
| --- | --- |
| 1:00–1:13 | Abre el [mapa de la base de datos en el README](https://github.com/brandonn-08/vibethon-2026/blob/main/README.md#mapa-de-la-base-de-datos). Señala `sales`, `sale_items`, `payments` e `invoices`. |
| 1:13–1:30 | Señala `recipe_items`, `supplies` y `stock_movements`. Haz una pausa corta sobre `stock_after`. |
| 1:30–1:40 | Vuelve a `sales` y señala `reward_cents` y `kitchen_status`. Deja lista la pestaña de caja en producción. |

## 1:40–3:20 · Venta completa en producción

> Agrego una Copa Mix para consumidor final. La tarjeta terminada en cero cero cero cero simula falta de fondos. El pedido queda pendiente y puedo intentar otro medio.
>
> Recibo diez dólares en efectivo. La caja calcula el vuelto y emite una factura con un número único y un código QR de demostración.
>
> En el historial veo la salida de los insumos y cuánto queda. El mismo pedido llega a cocina, donde lo marco listo y entregado. El panel actualiza las ventas y el total cobrado en efectivo.
>
> Para el canje, identifico a la clienta de demostración. Completó diez compras desde su último premio. Marco el premio, cobro el pedido y la factura muestra el helado gratis dentro del descuento.

| Tiempo | Pantalla y clics |
| --- | --- |
| 1:40–2:00 | En la sesión **Cajero**, abre [Punto de venta](https://vibethon-2026.vercel.app/panel/pos). Busca y agrega **Copa Mix** → deja **Consumidor final** → **Cobrar** → **Tarjeta** → **0000 (Sin fondos)** → **Confirmar pago**. Deja visible el rechazo. |
| 2:00–2:17 | Cambia a **Efectivo** → selecciona **$10,00** o escribe `10.00` en **Monto recibido** → **Reintentar pago**. Muestra **¡Venta cobrada!**, el vuelto y el número de factura. En la sesión **Administrador**, abre **Facturas** y pulsa ese número. Baja al QR. |
| 2:17–2:48 | En **Inventario → Ver movimientos**, elige **Helado de vainilla** y pulsa **Filtrar**. Muestra la fila **Venta** con la salida, el stock resultante y el enlace a la misma factura. En **Cocina**, localiza ese número y pulsa **Listo →** y luego **Entregado ✓**. Abre **Panel de gestión → Hoy** y señala **Ventas del día** y el total de **Efectivo**. |
| 2:48–3:20 | Vuelve a caja y pulsa **Nueva venta**. Agrega **Copa Amor** y un **Topping: chispas de chocolate** para que quede un saldo por cobrar. En **Cliente**, elige **Cédula** y escribe `1002003004`. Marca **Canjear helado gratis** → **Cobrar** → **Efectivo** → **Exacto** → **Confirmar pago**. En **Facturas**, abre el comprobante del canje y señala **Incluye helado gratis (programa de puntos)**. |

Si ensayaste el canje, el premio ya se usó: corre `npm run db:demo-loyalty` en el proyecto para volver a dejarle un helado gratis (completa con compras reales). Como respaldo, muestra un comprobante de canje existente desde **Facturas**.

## 3:20–3:40 · Cómo usamos IA

> El resultado: cada venta cuadra con su factura y su inventario, y una auditoría lo comprueba. Claude Code lideró el diseño técnico, el esquema y la venta atómica. Codex implementó los módulos asignados en el plan, con reglas compartidas en el repositorio.

**Pantalla y clics.** Abre **Uso de IA** en el README. Muestra los enlaces a [PLAN.md](../PLAN.md) y [AGENTS.md](../AGENTS.md). Cierra en el enlace al sitio de producción.

## Preparación antes de grabar

- [ ] El día de la grabación corre `npm run db:demo-day` (mejor dos veces, separadas por unas horas) para que el panel y la cocina se vean con ventas variadas. Luego corre `npm run db:check` y confirma **12/12 reglas correctas**.
- [ ] Abre dos pestañas de trabajo con sesiones separadas. Deja **Cajero** en el POS y **Administrador** en Facturas. Usa perfiles distintos, o una ventana normal y otra privada, para que no compartan la sesión.
- [ ] Comprueba en producción que **Copa Mix**, **Copa Amor** y **Topping: chispas de chocolate** están activos y tienen stock suficiente. Anota el saldo de **Helado de vainilla** antes de la primera venta.
- [ ] Confirma que el IVA está al **15 %** en **Ajustes** y que la cédula ficticia `1002003004` muestra **Canjear helado gratis (1 disponible)** en el POS. Si no, corre `npm run db:demo-loyalty`.
- [ ] Prepara la ventana de escritorio a **1280×720** y una pestaña de la portada con DevTools y el celular emulado a **390×844** con el modo táctil activado. El sitio abre en tema claro. Si antes cambiaste a oscuro, vuelve a claro con el botón del sol. Deja el movimiento reducido desactivado para que el parallax se vea.
- [ ] Si grabas en un celular real, abre la URL de producción, desliza el carrusel de portada y comprueba que la página baja con normalidad.
- [ ] Deja abiertos el diagrama del README y la sección **Uso de IA**. Ensaya las transiciones y el desplazamiento antes de grabar la venta.
