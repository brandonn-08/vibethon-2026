# La Rosinelda · Guion de 3 minutos y 45 segundos

Graba un solo recorrido en [Vercel](https://vibethon-2026.vercel.app/). Lee las citas. Los tiempos dejan 15 segundos de margen antes del límite de cuatro minutos.

## 0:00–0:20 · El problema y a quién afecta

> La Rosinelda es una heladería de Ibarra que atiende desde 1988. Hoy el cliente dicta su pedido en el mostrador, el cajero lo vuelve a escribir y calcula a mano, y la dueña se entera de que falta un sabor cuando ya se acabó. Conectamos la elección del cliente con la caja, la cocina y el inventario.

Abre la portada en computador. Deja visibles el logo y las copas.

## 0:20–1:00 · Del menú al código

> Usamos el logo y los colores oficiales. Al mover el cursor, las frutas y las copas se desplazan a distinta velocidad. Este efecto de parallax es la interacción del Vibe Pack.
>
> En el celular elijo un cono de galleta, una bola de mora y una de fresa. Veo mi helado y el precio con IVA. Con un toque obtengo un código para caja, y puedo compartir mi creación por WhatsApp. Dejaré esta página abierta para saber cuándo retirarlo.

- **0:20–0:33** Mueve el puntero sobre la portada. Pasa al celular y desliza las copas.
- **0:33–1:00** Abre el menú y entra en [Arma tu helado](https://vibethon-2026.vercel.app/#arma-tu-helado). Selecciona **Cono de galleta → Sabores → Mora → Fresa**. Mantén cantidad 1, sin toppings. Pulsa **Obtener mi código para caja**. Muestra el código, el QR y el botón **Compartir mi helado** (no lo pulses: abre la hoja del sistema y gasta tiempo).

## 1:00–1:25 · Cómo viaja el pedido

> Guardamos la combinación siete días en Turso, sin reservar inventario. Al cobrar, una sola transacción registra el pago, emite la factura y descuenta los ingredientes de la receta. Si algo falla, se revierte todo. El dinero se guarda en centavos enteros.

Amplía el [mapa del README](https://github.com/brandonn-08/vibethon-2026/blob/main/README.md#mapa-de-la-base-de-datos). Señala `creations` y `creation_items`, y después `sales`, `invoices` y `stock_movements`.

## 1:25–3:20 · Una venta completa en producción

| Tiempo | Acción y narración |
| --- | --- |
| 1:25–1:45 | En [Caja](https://vibethon-2026.vercel.app/panel/pos) pulsa **Recuperar creación**, escribe los cuatro caracteres finales y pulsa **Cargar helado**. «Con cuatro caracteres recupero la combinación. Verifico los dos sabores, el cono y el total». |
| 1:45–2:05 | Deja **Consumidor final**. Pulsa **Cobrar → Tarjeta → 0000 → Confirmar pago**. Espera el rechazo. «Simulamos una tarjeta sin fondos. El intento queda registrado y puedo reintentar». |
| 2:05–2:21 | Selecciona **Efectivo → $10 → Reintentar pago**. Muestra el vuelto y el número. «Caja calcula el vuelto y muestra el QR de seguimiento». |
| 2:21–2:40 | En [Facturas](https://vibethon-2026.vercel.app/panel/facturas), abre ese número. Muestra el comprobante, la línea de tiempo y los movimientos. «Dos intentos, una factura. Descontamos un cono, 80 gramos de mora y 80 de fresa». |
| 2:40–2:55 | Muestra el celular: «Mientras tanto, el cliente ve que su helado se está preparando». En [Cocina](https://vibethon-2026.vercel.app/panel/cocina), localiza el código y pulsa **Listo →**. Encuadra el celular hasta que aparezca el aviso amarillo. «El cliente recibe el aviso en la misma pantalla». Pulsa **Entregado ✓**. |
| 2:55–3:05 | Abre [Panel de gestión](https://vibethon-2026.vercel.app/panel) en **Hoy**. «La dueña ve el total cobrado en efectivo y cuánto se consumió de cada sabor». |
| 3:05–3:20 | Abre [Inventario](https://vibethon-2026.vercel.app/panel/inventario). Señala la tarjeta **Pronóstico de agotamiento** y la columna **Se agota en**, y lee el insumo más urgente que aparezca. «¿Recuerdan el sabor que se acababa sin aviso? Con el ritmo de las ventas reales, el sistema calcula en cuántos días se agota cada insumo, para reponerlo antes». |

## 3:20–3:45 · Impacto y uso de IA

> El impacto: el cliente no repite su pedido y sabe cuándo retirarlo, el cajero no recalcula nada y la dueña sabe con días de anticipación qué ingrediente se va a acabar, con cada gramo registrado.
>
> Claude Code diseñó el esquema y las transacciones; Codex conectó las pantallas y las pruebas. Verificamos cada paso con ventas reales en producción, incluido que un código se cobre una sola vez.

Muestra **Uso de IA** en el README y el registro de tareas de [PLAN.md](../PLAN.md). Vuelve al celular con el pedido entregado. Asegúrate de haber probado el segundo uso antes de afirmar el resultado.

## Preparación

- Verifica que la versión publicada incluya el nuevo flujo. Usa un celular o una ventana móvil de 375 × 812 y una ventana de escritorio con la URL de producción visible.
- En la base de demostración, prepara ventas con `npm run db:demo-day` antes de grabar y comprueba las trece reglas con `npm run db:check` (Claude puede correr ambos desde su terminal).
- Después de `db:demo-day`, abre Inventario y comprueba que la tarjeta **Pronóstico de agotamiento** muestre al menos un insumo (necesita 3 ventas o más de ese insumo). Si dice «Aún no hay suficientes ventas», no grabes ese tramo todavía.
- Confirma stock de cono, mora y fresa, e IVA del 15 %. Con los precios iniciales son $3,11 y $6,89 de vuelto. Si cambian, lee los importes en pantalla.
- Ensaya una venta completa en Vercel. Intenta recuperar el mismo código tras pagar y verifica el rechazo. Para la grabación genera otro código.
- Prepara Caja, Facturas, Cocina y Panel. Actualiza las pestañas que ya estaban abiertas tras cobrar. Mantén el celular visible y deja unos segundos para la actualización automática.
- Cronometra el ensayo. Comprueba que el video final dure de 2 a 4 minutos y que el repositorio, Vercel y YouTube sean accesibles sin tu sesión personal.
