# La Rosinelda · Guion de 3 minutos y 50 segundos

Graba un solo recorrido en [Vercel](https://vibethon-2026.vercel.app/). Lee las citas. Los tiempos siguen los bloques de las bases y dejan 7 segundos de margen antes del límite de cuatro minutos. Un video fuera de 2:00–4:00 queda descalificado.

Usa dos ventanas de escritorio: **Caja** con la sesión del cajero y **Admin** (ventana de incógnito) con la del administrador. Ten el celular, o una ventana móvil de 375 × 812, al lado.

## 0:00–0:20 · El problema y a quién afecta

> La Rosinelda es una heladería de Ibarra que atiende desde 1988. Hoy el cliente dicta su pedido en el mostrador, el cajero lo vuelve a escribir y calcula a mano, y la dueña se entera de que falta un sabor cuando ya se acabó. Conectamos la elección del cliente con la caja, la cocina y el inventario.

Abre la portada en computador. Deja visibles el logo y las copas.

## 0:20–0:51 · Frontend: sitio y aplicación, en computador y celular

> Usamos el logo y los colores oficiales. Al mover el cursor, las frutas y las copas se desplazan a distinta velocidad: ese parallax es la interacción del Vibe Pack, junto con el modo oscuro.
>
> En el celular elijo un cono de galleta, una bola de mora y una de fresa. Veo el precio con IVA y, con un toque, obtengo un código para caja. Dejo esta página abierta para saber cuándo retirarlo.

- **0:20–0:31** Mueve el puntero sobre la portada. Pulsa el botón de modo oscuro y vuelve al claro (2 s).
- **0:31–0:51** En el celular, entra en [Arma tu helado](https://vibethon-2026.vercel.app/#arma-tu-helado). Selecciona **Cono de galleta → Sabores → Mora → Fresa**. Mantén cantidad 1, sin toppings. Pulsa **Obtener mi código para caja** y muestra el código y el QR.

## 0:51–1:31 · Backend y mapa de la base de datos

Muestra el diagrama del [mapa del README](https://github.com/brandonn-08/vibethon-2026/blob/main/README.md#mapa-de-la-base-de-datos) con los colores de la marca. La vista se acerca a cada grupo mientras lo nombras: recetas (0:58), venta (1:07), pagos y factura (1:13), movimientos (1:21) y vuelve al mapa completo para la transacción (1:26).

> Todo vive en Turso: diecisiete tablas y el backend son rutas del mismo proyecto en Vercel. Cada producto tiene su receta en `recipe_items`, que une productos con insumos y dice cuántos gramos consume. La venta copia el precio en `sale_items`, así un cambio de catálogo no altera ventas pasadas. `payments` guarda cada intento, aprobado o rechazado, e `invoices` admite una sola factura por venta con número único. Cada gramo que entra o sale queda en `stock_movements`. Al cobrar, una sola transacción registra el pago, la factura y el descuento; si algo falla, se revierte todo. El dinero va en centavos enteros.

## 1:31–3:25 · Una venta completa en producción

| Tiempo | Acción y narración |
| --- | --- |
| 1:31–1:39 | Ventana **Caja**. Recorre el menú lateral y pulsa **Punto de venta**. «Entré como cajero: puedo vender y consultar, pero no veo catálogo, promociones ni ajustes». |
| 1:39–1:51 | En [Caja](https://vibethon-2026.vercel.app/panel/pos) pulsa **Recuperar creación**, escribe los cuatro caracteres finales y pulsa **Cargar helado**. «Con cuatro caracteres recupero la combinación: dos sabores, el cono y el total al centavo». |
| 1:51–2:04 | Deja **Consumidor final**. Pulsa **Cobrar → Tarjeta → 0000 → Confirmar pago**. Espera el rechazo. «Simulamos una tarjeta sin fondos. El intento queda registrado y la venta no se cierra». |
| 2:04–2:14 | Selecciona **Efectivo → $10 → Reintentar pago**. Muestra el vuelto y el número. «Caja calcula el vuelto y emite la factura». |
| 2:14–2:29 | Pulsa **Nueva venta**, entra a [Facturas](https://vibethon-2026.vercel.app/panel/facturas) desde el menú y abre ese número. Muestra el comprobante, la línea de tiempo y los movimientos. «Dos intentos, una factura. Se descontó un cono, 80 gramos de mora y 80 de fresa». |
| 2:29–2:43 | Entra desde el menú a [Cocina](https://vibethon-2026.vercel.app/panel/cocina), localiza el código y pulsa **Listo →**. Encuadra el celular hasta que aparezca el aviso amarillo. «El cliente recibe el aviso en su pantalla». Pulsa **Entregado ✓**. |
| 2:43–2:53 | Abre desde el menú [Panel de gestión](https://vibethon-2026.vercel.app/panel) en **Hoy**. Señala las ventas del día, los más vendidos, el stock bajo y el total por forma de pago. «Las cifras salen de las mismas ventas registradas». |
| 2:53–3:10 | Ventana **Admin**, con una factura anterior de la demo abierta (no la que acabas de cobrar). Pulsa **Anular factura**, escribe «Cliente devolvió el pedido» y confirma. Entra a **Inventario → Ver movimientos** ([Movimientos](https://vibethon-2026.vercel.app/panel/inventario/movimientos)). «Solo el administrador anula, con motivo, y el stock vuelve al inventario». |
| 3:10–3:25 | Entra desde el menú a [Catálogo](https://vibethon-2026.vercel.app/panel/catalogo) edita **Copa Mix**, súbele diez centavos al precio sin IVA y pulsa **Guardar cambios**. Recarga la portada y la Caja. «El nuevo precio aparece al instante en el sitio público y en caja». |

## 3:25–3:53 · Impacto y uso de IA

> El impacto: el cliente no repite su pedido, el cajero no recalcula nada y la dueña ve en cuántos días se agota cada insumo.
>
> Claude Code fue el líder técnico: diseñó el esquema y las transacciones y revisó cada entrega. Codex implementó las pantallas desde un tablero de tareas en `PLAN.md`. La IA escribió el código; nosotros lo verificamos: un script audita la base de producción con trece reglas y hoy pasan todas.

- **3:25–3:31** Muestra en [Inventario](https://vibethon-2026.vercel.app/panel/inventario) la tarjeta **Pronóstico de agotamiento**.
- **3:31–3:53** Muestra **Uso de IA** en el README, el registro de tareas de [PLAN.md](../PLAN.md) y, si da tiempo, la salida de `npm run db:check` con «13/13 reglas correctas». Cierra en el celular con el pedido entregado.

## Preparación

- Verifica que la versión publicada incluya el flujo completo. Usa un celular o una ventana móvil de 375 × 812 y dos ventanas de escritorio con la URL de producción visible: **Caja** (cajero) y **Admin** (administrador, en incógnito).
- En la base de demostración, prepara ventas con `npm run db:demo-day` antes de grabar y comprueba las trece reglas con `npm run db:check` (Claude puede correr ambos desde su terminal). Deja abierta la salida de `db:check` para el cierre.
- Después de `db:demo-day`, abre Inventario y comprueba que la tarjeta **Pronóstico de agotamiento** muestre al menos un insumo (necesita 3 ventas o más de ese insumo). Si dice «Aún no hay suficientes ventas», salta ese plano.
- Elige de antemano la factura que vas a anular: una de `db:demo-day`, ya entregada. No anules la venta que cobras en el video.
- Anota el precio sin IVA actual de **Copa Mix**. Después de grabar, restáuralo en Catálogo.
- Confirma stock de cono, mora y fresa, e IVA del 15 %. Con los precios iniciales son $3,11 y $6,89 de vuelto. Si cambian, lee los importes en pantalla.
- Ensaya una venta completa en Vercel. Intenta recuperar el mismo código tras pagar y verifica el rechazo. Para la grabación genera otro código.
- Prepara Caja, Facturas, Cocina y Panel. Actualiza las pestañas que ya estaban abiertas tras cobrar. Mantén el celular visible y deja unos segundos para la actualización automática.
- Cronometra el ensayo. Comprueba que el video final dure de 2 a 4 minutos y que el repositorio, Vercel y YouTube (público o no listado) sean accesibles sin tu sesión personal. El video no se puede reemplazar después de enviar el formulario.
