# La Rosinelda · VIBETHON 2026

La Rosinelda es una heladería, frutería y cafetería de Ibarra. El reto consistía en darle una forma de vender, cobrar, facturar y controlar sus insumos, junto con un sitio para que sus clientes conozcan el local, consulten el menú y vean las promociones.

La aplicación reúne ambos recorridos. El cajero registra pedidos y cobra en el punto de venta. El administrador también gestiona el catálogo, las recetas, el inventario, las promociones, los usuarios y el IVA. El panel resume las ventas del día, los cobros por forma de pago y las alertas de stock. El sitio público refleja el catálogo y las promociones guardados en la misma base.

**[Abrir la aplicación en Vercel](https://vibethon-2026.vercel.app/)** · **[Ingresar al panel](https://vibethon-2026.vercel.app/login)**

## Acceso de demostración

Estas cuentas se crean al cargar los datos de demostración.

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@rosinelda.ec` | `Admin2026!` |
| Cajero | `cajero@rosinelda.ec` | `Cajero2026!` |

## Probar una venta

1. Ingresa como cajero. En **Punto de venta**, agrega una Copa Mix y elige **Consumidor final**.
2. Intenta pagar con tarjeta `0000`. El intento queda registrado como rechazado y puedes volver a cobrar el mismo pedido.
3. Repite con tarjeta `4242` o paga en efectivo. Abre el comprobante generado en **Facturas**.
4. En **Inventario → Ver movimientos**, revisa la salida de los insumos de la receta. El movimiento enlaza a la factura.
5. Para probar la devolución de stock, ingresa como administrador, abre la factura y anúlala indicando el motivo.

Todos los pagos y comprobantes son de demostración.

| Medio | Regla de prueba |
| --- | --- |
| Tarjeta | Se ingresan los últimos cuatro dígitos. `0000` simula fondos insuficientes, `1111` simula una tarjeta bloqueada y cualquier otro valor de cuatro dígitos se aprueba. |
| Transferencia | Usa una referencia de entre 6 y 24 letras, números o guiones, como `DEMO-001`. Si ya se usó en un pago aprobado, el intento se rechaza. |
| Efectivo | Si el monto recibido cubre el total, el sistema calcula el vuelto. Si falta dinero, rechaza el intento y muestra la diferencia. |

## Constructor de helado

En el **Punto de venta** y en [Arma tu helado](https://vibethon-2026.vercel.app/#arma-tu-helado), puedes elegir un envase, hasta tres bolas y toppings. El precio con IVA se actualiza al cambiar las opciones. En caja, la combinación se agrega al pedido. En la portada, puedes enviarla por WhatsApp.

Los envases son productos de la categoría «Arma tu helado», de tipo `base`. El envase, las bolas y los toppings se registran como líneas separadas. Cada bola descuenta solo el insumo de su sabor y el envase descuenta los insumos de su propia receta. Así el inventario refleja exactamente lo que se eligió.

## Programa de puntos

Cada 10 compras pagadas, un cliente identificado gana un helado gratis. En el **Punto de venta**, ingresa su cédula, RUC o pasaporte y selecciona **Canjear helado gratis** cuando aparezca un premio disponible. El sistema aplica el precio de una unidad del helado más caro del pedido (copa, cono o bola) como descuento. La factura detalla el canje dentro del descuento aplicado.

Para probarlo, usa la cédula ficticia `1002003004`. En una base local de pruebas, ejecuta `npm run db:demo-loyalty` después de cargar el seed para crear la clienta de demostración y sus diez compras.

## Ejecutar en local

Se recomienda Node.js 24 o posterior. Desde la raíz del repositorio, instala las dependencias con `npm i` y crea un archivo `.env.local`. Para probar con SQLite local, usa esta configuración.

```dotenv
TURSO_DATABASE_URL=file:local.db
TURSO_AUTH_TOKEN=local-development
```

`local-development` es un valor de ejemplo para Drizzle Kit al usar SQLite. Para conectarte a una base Turso de pruebas, usa su URL `libsql://…` y su token en esas dos variables. Agrega `BLOB_READ_WRITE_TOKEN` si quieres subir imágenes a un almacén público de Vercel Blob. Con ese token, el seed también carga las fotos de `scripts/seed-images/`. Mantén `.env.local` fuera de Git.

**Ejecuta el seed sobre una base de pruebas.** `npm run db:seed` borra el contenido de las tablas de la aplicación y luego carga el catálogo, las recetas, las existencias, las promociones y las cuentas de demostración.

```bash
npm run db:push
npm run db:seed
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) e ingresa con una de las cuentas de demostración. Para verificar la compilación, ejecuta `npm run build`.

## Stack

**Next.js 16** con App Router, TypeScript y Cache Components. **Tailwind CSS v4** para la interfaz, **Turso/libSQL** y **Drizzle ORM** para los datos, **Vercel** para el despliegue y **Vercel Blob** para las imágenes.

## Mapa de la base de datos

El [esquema Drizzle](src/db/schema.ts) define 14 tablas. El diagrama muestra las claves y algunas columnas relevantes.

Los tipos de categoría son `sabor`, `cono`, `copa`, `topping`, `bebida`, `postre`, `cafeteria` y `base`.

```mermaid
erDiagram
    users ||..o{ sessions : "tiene"
    categories ||..o{ products : "agrupa"
    products |o..o{ promotions : "producto relacionado"
    products ||--o{ recipe_items : "requiere"
    supplies ||--o{ recipe_items : "forma parte"
    supplies ||..o{ stock_movements : "registra cambios"
    sales |o..o{ stock_movements : "origina"
    users |o..o{ stock_movements : "registra"
    users ||..o{ sales : "atiende"
    customers |o..o{ sales : "realiza"
    sales ||..o{ sale_items : "contiene"
    products ||..o{ sale_items : "se vende en"
    sales ||..o{ payments : "recibe intentos"
    users |o..o{ payments : "procesa"
    sales ||..o| invoices : "genera"
    payments ||..o{ invoices : "respalda"
    users ||..o{ invoices : "emite"
    users |o..o{ invoices : "anula"

    users {
        integer id PK
        text email UK
        text role
        integer active
    }
    sessions {
        text id PK
        integer user_id FK
        integer expires_at
    }
    categories {
        integer id PK
        text name UK
        text kind
    }
    products {
        integer id PK
        integer category_id FK
        text name
        integer price_cents
        integer active
    }
    promotions {
        integer id PK
        integer product_id FK
        text title
        integer active
        integer starts_at
        integer ends_at
    }
    supplies {
        integer id PK
        text name UK
        text unit
        integer stock
        integer min_stock
    }
    recipe_items {
        integer product_id PK, FK
        integer supply_id PK, FK
        integer quantity
    }
    stock_movements {
        integer id PK
        integer supply_id FK
        integer sale_id FK
        integer user_id FK
        text type
        integer quantity
        integer stock_after
    }
    customers {
        integer id PK
        text id_number UK
        text name
    }
    sales {
        integer id PK
        integer user_id FK
        integer customer_id FK
        text status
        integer iva_rate_bp
        integer reward_cents
        text kitchen_status
        integer total_cents
    }
    sale_items {
        integer id PK
        integer sale_id FK
        integer product_id FK
        text product_name
        integer unit_price_cents
        integer quantity
    }
    payments {
        integer id PK
        integer sale_id FK
        integer user_id FK
        text method
        text status
        integer amount_cents
    }
    invoices {
        integer id PK
        integer number UK
        integer sale_id FK, UK
        integer payment_id FK
        integer issued_by FK
        integer voided_by FK
        text customer_name
        integer total_cents
    }
    settings {
        text key PK
        text value
    }
```

| Tabla | Por qué existe |
| --- | --- |
| `users` | Identifica al personal y determina su rol, estado y acceso al panel. |
| `sessions` | Permite verificar qué usuario inició sesión y cuándo vence su acceso. |
| `categories` | Organiza los productos en el menú público y el punto de venta. |
| `products` | Centraliza precios, imágenes y disponibilidad del catálogo. |
| `promotions` | Guarda las ofertas, su vigencia y el producto que pueden promocionar. |
| `supplies` | Controla las existencias de cada insumo, su unidad y su umbral de reposición. |
| `recipe_items` | Define cuánto consume un producto de cada insumo para descontar stock al vender. |
| `stock_movements` | Conserva el historial de entradas, salidas, ajustes y devoluciones con el stock resultante. |
| `customers` | Reutiliza los datos de identificación de clientes que piden un comprobante a su nombre. |
| `sales` | Registra el pedido, sus totales y el estado del cobro. |
| `sale_items` | Conserva el nombre, precio y cantidad vendidos aunque después cambie el catálogo. |
| `payments` | Guarda los intentos con su forma de pago y resultado para poder consultarlos. |
| `invoices` | Emite un comprobante secuencial por venta y conserva los datos de facturación y anulación. |
| `settings` | Guarda el IVA y los datos del negocio para aplicarlos desde una sola configuración. |

## Venta atómica

El dinero se registra en centavos enteros. El IVA se guarda en puntos básicos, de modo que `1500` representa el 15 %. El punto de venta y el servidor usan el mismo cálculo de totales en [`src/lib/money.ts`](src/lib/money.ts).

El flujo está documentado así en [`src/lib/sales.ts`](src/lib/sales.ts).

```ts
/*
 * Flujo de venta (regla central: "se guarda completa o no se guarda"):
 *
 *  1. createPendingSale  → sale (pendiente) + sale_items, con precios leídos de la base.
 *  2. attemptPayment     → cada intento se guarda en `payments`.
 *       - Rechazado: solo se guarda el intento; la venta sigue pendiente (no se cierra).
 *       - Aprobado: UNA transacción hace todo o nada:
 *           pago aprobado + descuento de insumos (UPDATE ... WHERE stock >= n)
 *           + movimientos + factura con número secuencial + venta "pagada".
 *         Si algo falla (p. ej. falta stock), ROLLBACK: no queda pago aprobado,
 *         ni factura, ni stock descontado.
 *  3. voidInvoice        → factura anulada + venta anulada + stock devuelto (transacción).
 */
```

## Uso de IA

Claude Code lideró el trabajo técnico. Diseñó el esquema y las transacciones de venta, implementó el núcleo y quedó a cargo de la revisión. Codex implementó los módulos de gestión de catálogo y recetas, inventario, promociones, ajustes y usuarios siguiendo el [tablero de trabajo](PLAN.md). Ambos agentes usaron [`AGENTS.md`](AGENTS.md) para coordinar el alcance, las verificaciones y los cambios de estado de cada tarea.
