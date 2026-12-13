// Auditoría de consistencia de la base (solo lectura): comprueba las reglas centrales del reto
// sobre los datos reales. Uso: npm run db:check   (sale con código 1 si alguna regla falla)
import { createClient } from "@libsql/client";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
const db = createClient({ url: process.env.TURSO_DATABASE_URL!, authToken: process.env.TURSO_AUTH_TOKEN });

// Cada consulta devuelve las filas que ROMPEN la regla: vacío = correcto.
const RULES: [string, string][] = [
  [
    "El stock de cada insumo es igual a la suma de sus movimientos",
    `select s.name, s.stock, coalesce(sum(m.quantity), 0) as movimientos
       from supplies s left join stock_movements m on m.supply_id = s.id
      group by s.id having s.stock != coalesce(sum(m.quantity), 0)`,
  ],
  ["Ningún insumo tiene stock negativo", `select name, stock from supplies where stock < 0`],
  [
    "Toda venta pagada tiene exactamente una factura y un pago aprobado",
    `select s.id,
            (select count(*) from invoices i where i.sale_id = s.id) as facturas,
            (select count(*) from payments p where p.sale_id = s.id and p.status = 'aprobado') as aprobados
       from sales s where s.status in ('pagada', 'anulada')
      group by s.id having facturas != 1 or aprobados != 1`,
  ],
  [
    "Ninguna venta pendiente o cancelada tiene factura, pago aprobado ni stock descontado",
    `select s.id, s.status from sales s
      where s.status in ('pendiente', 'cancelada')
        and (exists (select 1 from invoices i where i.sale_id = s.id)
          or exists (select 1 from payments p where p.sale_id = s.id and p.status = 'aprobado')
          or exists (select 1 from stock_movements m where m.sale_id = s.id))`,
  ],
  [
    "El subtotal de cada venta es la suma de sus líneas",
    `select s.id, s.subtotal_cents, sum(i.line_total_cents) as lineas
       from sales s join sale_items i on i.sale_id = s.id
      group by s.id having s.subtotal_cents != sum(i.line_total_cents)`,
  ],
  [
    "Cada línea vale precio × cantidad",
    `select id, sale_id from sale_items where line_total_cents != unit_price_cents * quantity`,
  ],
  [
    "Los totales cuadran: base = subtotal − descuento y total = base + IVA",
    `select id from sales
      where taxable_cents != subtotal_cents - discount_cents or total_cents != taxable_cents + iva_cents
         or iva_cents != (taxable_cents * iva_rate_bp + 5000) / 10000`,
  ],
  [
    "La factura copia los totales de su venta y el pago aprobado cobra ese total",
    `select i.number from invoices i join sales s on s.id = i.sale_id join payments p on p.id = i.payment_id
      where i.total_cents != s.total_cents or i.iva_cents != s.iva_cents or i.discount_cents != s.discount_cents
         or p.status != 'aprobado' or p.amount_cents != s.total_cents`,
  ],
  [
    "Los números de factura son consecutivos, sin huecos ni repetidos",
    `select * from (select count(*) as facturas, min(number) as primera, max(number) as ultima,
                          count(distinct number) as distintas from invoices)
      where facturas > 0 and (primera != 1 or ultima != facturas or distintas != facturas)`,
  ],
  [
    "Una factura anulada tiene su venta anulada y el stock devuelto",
    `select i.number from invoices i join sales s on s.id = i.sale_id
      where (i.status = 'anulada') != (s.status = 'anulada')
         or (i.status = 'anulada' and coalesce((select sum(m.quantity) from stock_movements m where m.sale_id = s.id), 0) != 0)`,
  ],
  [
    // No depende de la receta: vale para cualquier venta, aunque luego se edite una receta.
    "Toda venta cobrada registró salidas de insumos",
    `select s.id from sales s
      where s.status in ('pagada', 'anulada')
        and not exists (select 1 from stock_movements m where m.sale_id = s.id and m.type = 'venta')`,
  ],
  [
    // La receta guardada es la VIGENTE: solo se comparan las ventas cobradas después del último
    // cambio de sus productos (products.updated_at también se actualiza al editar la receta).
    // Una venta anterior a un cambio de receta no se puede juzgar con la receta nueva.
    "Una venta pagada descontó exactamente la receta vigente al cobrarla",
    `with need as (
       select si.sale_id, r.supply_id, sum(r.quantity * si.quantity) as qty
         from sale_items si join recipe_items r on r.product_id = si.product_id group by 1, 2),
     out as (
       select sale_id, supply_id, -sum(quantity) as qty from stock_movements where type = 'venta' group by 1, 2)
     select s.id from sales s
      where s.status = 'pagada'
        and not exists (
          select 1 from sale_items si join products p on p.id = si.product_id
           where si.sale_id = s.id and p.updated_at > s.paid_at)
        and exists (
          select 1 from need n left join out o on o.sale_id = n.sale_id and o.supply_id = n.supply_id
           where n.sale_id = s.id and coalesce(o.qty, 0) != n.qty)`,
  ],
  [
    "Cada premio canjeado fue ganado (cada 10 compras pagadas)",
    `select customer_id, count(*) as compras, sum(reward_cents > 0) as canjes
       from sales where status = 'pagada' and customer_id is not null
      group by customer_id having sum(reward_cents > 0) > count(*) / 10`,
  ],
];

let failed = 0;
for (const [rule, sql] of RULES) {
  const { rows } = await db.execute(sql);
  if (rows.length === 0) console.log(`✓ ${rule}`);
  else {
    failed++;
    console.log(`✗ ${rule}`);
    for (const r of rows.slice(0, 5)) console.log("   ", JSON.stringify(r));
  }
}
const [{ ventas, facturas }] = (
  await db.execute("select (select count(*) from sales where status = 'pagada') as ventas, (select count(*) from invoices) as facturas")
).rows as unknown as { ventas: number; facturas: number }[];
console.log(`\n${RULES.length - failed}/${RULES.length} reglas correctas · ${ventas} ventas pagadas · ${facturas} facturas`);
process.exit(failed ? 1 : 0);
