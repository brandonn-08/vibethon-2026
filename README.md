# La Rosinelda · VIBETHON 2026

Una aplicación para que la heladería La Rosinelda, en Ibarra, venda, cobre, facture y controle su inventario. Sus clientes pueden consultar el menú y las promociones en el sitio público.

🎬 **[Ver el pitch y la demo en YouTube](https://youtu.be/Tt9K67hrqbg)** (3:14, grabado sobre la URL de producción)

## Pruébalo en 5 minutos

**[Abrir la aplicación en Vercel](https://vibethon-2026.vercel.app/)** · **[Ingresar al panel](https://vibethon-2026.vercel.app/login)**

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@rosinelda.ec` | `Admin2026!` |
| Cajero | `cajero@rosinelda.ec` | `Cajero2026!` |

1. **Celular.** Abre [Arma tu helado](https://vibethon-2026.vercel.app/#arma-tu-helado). Elige cono de galleta, mora y fresa. Deja la cantidad en uno, pulsa **Obtener mi código para caja** y conserva la pantalla abierta.
2. **Caja.** Entra como cajero en el computador. Abre **Punto de venta → Recuperar creación**, escribe los cuatro caracteres finales del código y pulsa **Cargar helado**. Comprueba los ingredientes y el total. Pulsa **Cobrar → Tarjeta**, elige `0000` y confirma. Tras el rechazo, elige **Efectivo**, ingresa `10.00` y pulsa **Reintentar pago**.
3. **Factura e inventario.** Busca el comprobante en **Facturas**. La línea de tiempo muestra ambos intentos y la lista de movimientos incluye un cono, 80 g de mora y 80 g de fresa. El QR abre el seguimiento.
4. **Cocina.** Busca el código, marca **Listo →** y espera el aviso en el celular. Pulsa **Entregado ✓**. En **Panel de gestión → Hoy**, revisa el efectivo y el gráfico de sabores. Al intentar recuperar el mismo código en caja aparecerá el aviso de cobro previo.
5. **Canje de puntos.** En una nueva venta, agrega **Copa Amor** y **Topping: chispas de chocolate**. En **Cliente → Cédula**, ingresa `1002003004` y activa **Canjear helado gratis** si hay un premio disponible. Cobra el saldo en efectivo y revisa el descuento en la factura. La base de demo es compartida. Si el premio ya se usó, el comprobante del canje sigue visible en **Facturas**.

## Los 8 módulos obligatorios

| Módulo | Dónde | Rol | Cómo comprobarlo |
| --- | --- | --- | --- |
| 1. Catálogo | [Catálogo](https://vibethon-2026.vercel.app/panel/catalogo) | Administrador | En **Editar** cambia el precio sin IVA de un producto activo y pulsa **Guardar cambios**. Abre **Punto de venta**, verifica el nuevo precio y restaura el original. |
| 2. Punto de venta | [Caja](https://vibethon-2026.vercel.app/panel/pos) | Cajero o administrador | Agrega una Copa Mix. Con el precio de demo, $3,90 más $0,59 de IVA al 15 % dan $4,49. Cambia la cantidad y revisa el total al centavo. |
| 3. Pago simulado | [Caja](https://vibethon-2026.vercel.app/panel/pos) | Cajero o administrador | Pulsa **Cobrar**. **Transferencia** pide una referencia única. En **Tarjeta**, confirma con `0000`. El rechazo permite reintentar la misma venta. En **Efectivo**, $10,00 para un total de $4,49 dan $5,51 de vuelto. |
| 4. Facturación | [Facturas](https://vibethon-2026.vercel.app/panel/facturas) | Ambos roles. Solo el administrador anula. | Compara los números consecutivos. Abre tu factura de prueba y pulsa **Imprimir**. Con **Anular factura**, escribe el motivo y confirma. Comprueba la devolución de los insumos en [Movimientos](https://vibethon-2026.vercel.app/panel/inventario/movimientos). |
| 5. Inventario y recetas | [Inventario](https://vibethon-2026.vercel.app/panel/inventario) | Administrador. Cajero en modo consulta. | Revisa **Receta** al editar un producto en Catálogo. En Inventario, busca **Stock bajo**, registra un **Ingreso de mercadería** y abre **Ver movimientos**. Si falta un insumo para la receta, Caja muestra **Agotado** y bloquea la venta. |
| 6. Panel de gestión | [Panel](https://vibethon-2026.vercel.app/panel) | Cajero o administrador | Selecciona **Hoy**. Revisa las ventas del día, **Productos más vendidos**, **Insumos con stock bajo** y **Total por forma de pago**. |
| 7. Acceso por rol | [Ingresar](https://vibethon-2026.vercel.app/login) | Ambas cuentas, por separado | Como cajero, Catálogo, Promociones y Ajustes no aparecen en el menú y sus enlaces directos redirigen al panel. Puedes consultar existencias y movimientos, pero solo el administrador puede modificar el inventario. |
| 8. Sitio promocional | [Portada](https://vibethon-2026.vercel.app/) | Público sin sesión. Administrador para editar. | Abre el menú público sin iniciar sesión. Durante la prueba del catálogo, recarga la portada y verifica que el precio actualizado se muestra con IVA. También puedes comparar las promociones vigentes con [Promociones](https://vibethon-2026.vercel.app/panel/promociones). |

## Capturas de la demo

| Código en el celular | Pedido listo para retirar |
| --- | --- |
| ![Creación de mora y fresa con código de caja](docs/img/creacion.webp) | ![Aviso de retiro en el teléfono](docs/img/pedido-listo.webp) |

Capturas del 13 de diciembre con los datos de la base de demostración. Genera tu propio código en el sitio para probarlo.

| Portada en computador | Portada en celular |
| --- | --- |
| ![Portada con el carrusel de copas y el logo de La Rosinelda](docs/img/portada-escritorio.webp) | ![Portada en celular con navegación compacta](docs/img/portada-celular.webp) |

| Arma tu helado (celular) | Reseñas reales de Google |
| --- | --- |
| ![Constructor con copa, bolas de mora y fresa, chispas de chocolate, precio con IVA y botón Obtener mi código para caja](docs/img/arma-tu-helado.webp) | ![Cinta de reseñas de clientes con enlace a Google](docs/img/resenas.webp) |

| Punto de venta | Factura con QR |
| --- | --- |
| ![Punto de venta con el catálogo y una Copa Mix en el pedido](docs/img/pos.webp) | ![Factura de demostración con el total y el código QR](docs/img/factura.webp) |

| Pantalla de cocina | Panel de gestión |
| --- | --- |
| ![Cocina con pedidos en preparación, listos y entregados](docs/img/cocina.webp) | ![Panel de gestión con ventas, IVA y totales por forma de pago](docs/img/panel.webp) |

## Extras del anexo

- **Sabores más vendidos.** El panel suma las salidas de helado en gramos y descuenta devoluciones del período. Cada 80 g equivalen a una bola. Se incluyen copas y bolas sueltas.
- **Pantalla de cocina.** Sigue los pedidos pagados en **Cocina** y actualiza su estado desde el tablero.
- **Ticket imprimible con QR.** Abre un detalle en **Facturas** para ver o imprimir el código de demostración.
- **Ventas por categoría y Helado del día.** Compara categorías en el **Panel de gestión** y ve la recomendación en la portada.
- **POS táctil para tablet.** Abre **Punto de venta** en una tablet para usar el catálogo y el pedido lado a lado.
- **Constructor y puntos.** Personaliza un helado en la portada o en caja y canjea el premio de un cliente identificado en el POS.

## Medios de pago de prueba

Todos los pagos y comprobantes son de demostración.

| Medio | Regla de prueba |
| --- | --- |
| Tarjeta | Se ingresan los últimos cuatro dígitos. `0000` simula fondos insuficientes, `1111` simula una tarjeta bloqueada y cualquier otro valor de cuatro dígitos se aprueba. |
| Transferencia | Usa una referencia de entre 6 y 24 letras, números o guiones, como `DEMO-001`. Si ya se usó en un pago aprobado, el intento se rechaza. |
| Efectivo | Si el monto recibido cubre el total, el sistema calcula el vuelto. Si falta dinero, rechaza el intento y muestra la diferencia. |

## Constructor de helado

En el **Punto de venta** y en [Arma tu helado](https://vibethon-2026.vercel.app/#arma-tu-helado), puedes elegir un envase, hasta tres bolas y toppings. El precio con IVA se actualiza al cambiar las opciones. En caja, la combinación se agrega al pedido. En la portada puedes enviarla por WhatsApp u obtener un código para un helado.

### Del código al mostrador

La página `/creacion/[code]` presenta el código y su QR. El código dura siete días, sin reservar ingredientes ni fijar precios. Caja admite el código completo, los cuatro caracteres finales o el enlace. **Cambiar creación** sustituye la combinación vinculada. La ✕ solo quita el vínculo y conserva los productos. Solo puede haber una venta pagada por código. Anularla libera el código mientras siga vigente.

Al pagar, la página de la creación pasa al seguimiento. El QR de caja y el de la factura abren `/pedido/[token]` con un identificador aleatorio. Esta vista muestra número, hora de pago, productos y estado, sin datos del cliente ni importes. Consulta el estado cada cinco segundos hasta la entrega o anulación. Las facturas antiguas sin token mantienen el QR de demostración.

Los envases son productos de la categoría «Arma tu helado», de tipo `base`. El envase, las bolas y los toppings se registran como líneas separadas. Cada bola descuenta solo el insumo de su sabor y el envase descuenta los insumos de su propia receta. Así el inventario refleja exactamente lo que se eligió.

## Programa de puntos

Cada 10 compras pagadas, un cliente identificado gana un helado gratis. En el **Punto de venta**, ingresa su cédula, RUC o pasaporte y selecciona **Canjear helado gratis** cuando aparezca un premio disponible. El sistema aplica el precio de una unidad del helado más caro del pedido (copa, cono o bola) como descuento. La factura detalla el canje dentro del descuento aplicado.

Para probarlo, usa la cédula ficticia `1002003004`. En una base local de pruebas, ejecuta `npm run db:demo-loyalty` después de cargar el seed para crear la clienta de demostración y dejar un premio disponible.

## Ejecutar en local

Se recomienda Node.js 24 o posterior. Desde la raíz del repositorio, instala las dependencias con `npm i` y crea un archivo `.env.local`. Para probar con SQLite local, usa esta configuración.

```dotenv
TURSO_DATABASE_URL=file:local.db
TURSO_AUTH_TOKEN=local-development
```

`local-development` es un valor de ejemplo para Drizzle Kit al usar SQLite. Para conectarte a una base Turso de pruebas, usa su URL `libsql://…` y su token en esas dos variables. Agrega `BLOB_READ_WRITE_TOKEN` si quieres subir imágenes a un almacén público de Vercel Blob. Con ese token, el seed también carga las fotos de `scripts/seed-images/`. Mantén `.env.local` fuera de Git.

Para inicializar **una base nueva y vacía de pruebas**, ejecuta los siguientes comandos. `npm run db:push` se usa aquí para crear las tablas. `npm run db:seed` reemplaza los datos de la aplicación con el catálogo, las recetas, las existencias, las promociones, los datos del local, las reseñas y las cuentas de demostración.

```bash
npm run db:push
npm run db:seed
```

Para agregar a una base existente los datos del local y las reseñas sin borrar nada, ejecuta `npm run db:site-data`. Solo inserta lo que falta y respeta lo editado en el panel.

Para llenar el panel con un día de ventas variadas, ejecuta `npm run db:demo-day`. Hace ventas reales con los mismos pasos del POS (efectivo, tarjeta y transferencia, con y sin cliente identificado), usa la hora real y deja pedidos en cocina.

Si tu base ya tenía las tablas de ventas y es anterior al seguimiento, ejecuta `npm run db:migrate-manual` para agregar las tablas de creaciones, las columnas y los índices correspondientes. Evita `db:push` y `db:seed` sobre una base existente.

Para una **base existente con el esquema aplicado**, inicia directamente con `npm run dev`. Abre [http://localhost:3000](http://localhost:3000) e ingresa con una de las cuentas de demostración. Para verificar la compilación, ejecuta `npm run build`.

## Stack

**Next.js 16** con App Router, TypeScript y Cache Components. **Tailwind CSS v4** para la interfaz, **Turso/libSQL** y **Drizzle ORM** para los datos, **Vercel** para el despliegue y **Vercel Blob** para las imágenes.

## Mapa de la base de datos

El [esquema Drizzle](src/db/schema.ts) define 17 tablas. El diagrama muestra las claves y algunas columnas relevantes.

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
    creations ||--o{ creation_items : "incluye"
    products ||--o{ creation_items : "se elige en"
    creations |o..o{ sales : "se recupera en"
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
    creations {
        text code PK
        text name
        integer created_at
        integer expires_at
    }
    creation_items {
        text creation_code PK, FK
        integer product_id PK, FK
        integer quantity
    }
    sales {
        text creation_code FK
        text track_token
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
    reviews {
        integer id PK
        text author
        integer stars
        text text
        boolean active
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
| `creations` | Identifica cada combinación por su código y controla su vencimiento. |
| `creation_items` | Guarda los productos y cantidades elegidos para recuperarlos en caja. |
| `sales` | Registra el pedido, sus totales y el estado del cobro. |
| `sale_items` | Conserva el nombre, precio y cantidad vendidos aunque después cambie el catálogo. |
| `payments` | Guarda los intentos con su forma de pago y resultado para poder consultarlos. |
| `invoices` | Emite un comprobante secuencial por venta y conserva los datos de facturación y anulación. |
| `settings` | Guarda el IVA y los datos del negocio (dirección, horario, teléfono, redes y enlace a las reseñas) para editarlos en **Ajustes**. |
| `reviews` | Guarda las reseñas reales de Google que muestra el sitio. El administrador las agrega u oculta en **Reseñas**. |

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

### Auditoría de consistencia

`npm run db:check` revisa los datos reales de la base (solo lectura) y falla si alguna regla se rompe:

- el stock de cada insumo es la suma de su historial de movimientos y nunca es negativo;
- toda venta pagada tiene una factura y un pago aprobado, y ninguna venta pendiente o cancelada tiene factura, pago aprobado ni stock descontado;
- subtotal, descuento, IVA y total cuadran al centavo en ventas y facturas;
- los números de factura son consecutivos, sin huecos ni repetidos;
- una factura anulada devolvió todo su stock;
- toda venta cobrada registró salidas de insumos, y descontó exactamente la receta vigente al cobrarla (las ventas anteriores a un cambio de receta no se juzgan con la receta nueva);
- cada helado gratis canjeado fue ganado con 10 compras pagadas.

## Uso de IA

Claude Code lideró el trabajo técnico. Diseñó el esquema y las transacciones de venta, implementó el núcleo y quedó a cargo de la revisión. Codex conectó las pantallas de creación, caja y seguimiento, y desarrolló la visualización de sabores y la cronología de facturas. También implementó los módulos de gestión de catálogo y recetas, inventario, promociones, ajustes y usuarios siguiendo el [tablero de trabajo](PLAN.md). Ambos agentes usaron [`AGENTS.md`](AGENTS.md) para coordinar el alcance, las verificaciones y los cambios de estado de cada tarea.

### Equipo

| Integrante | Rol | Dónde se ve su trabajo |
| --- | --- | --- |
| [brandonn-08](https://github.com/brandonn-08) | Participante. Dirigió a los agentes, probó en celular y computador, y decidió el alcance. | Autor de todos los commits |
| Claude Code (Anthropic) | Líder técnico: esquema, transacciones de venta, auditoría `db:check` y revisión de cada entrega. | Commits con `Co-Authored-By: Claude`. GitHub lo muestra como colaborador por esa línea. |
| Codex (OpenAI) | Implementación: 38 tareas del [tablero](PLAN.md), entre ellas catálogo y recetas, inventario, promociones, ajustes y usuarios, cocina, QR de factura, constructor, código de creación y seguimiento del pedido. | 18 commits propios del 11 de diciembre (de [`6cf4f73`](https://github.com/brandonn-08/vibethon-2026/commit/6cf4f73) a [`cc34883`](https://github.com/brandonn-08/vibethon-2026/commit/cc34883)) y los commits «Codex T-…» que Claude revisó e integró. Sus commits no llevan línea de coautoría, por eso GitHub no lo lista como colaborador. |

### Historial del repositorio

Antes del evento solo preparamos la plantilla técnica que piden las bases (Next.js 16 + Turso/Drizzle + Vercel) y las reglas de trabajo entre agentes: 4 commits del 29 de noviembre ([`c93de64`](https://github.com/brandonn-08/vibethon-2026/commit/c93de64), [`9c0a1c8`](https://github.com/brandonn-08/vibethon-2026/commit/9c0a1c8), [`95bc320`](https://github.com/brandonn-08/vibethon-2026/commit/95bc320), [`50e6f6e`](https://github.com/brandonn-08/vibethon-2026/commit/50e6f6e)), con una tabla `items` de ejemplo y sin nada de La Rosinelda. Todo el producto se hizo durante la hackathon, a partir de [`2a51c20`](https://github.com/brandonn-08/vibethon-2026/commit/2a51c20) (11 de diciembre): esquema, ventas, caja, facturas, inventario, portada y panel. El historial se conserva sin reescribir.
