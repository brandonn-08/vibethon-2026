import { KITCHEN_STEPS, type OrderTracking } from "@/lib/creation-rules";

export function OrderTrackingView({ order }: { order: OrderTracking }) {
  const current = KITCHEN_STEPS.findIndex(step => step.status === order.status);
  const ready = order.status === "listo";
  const closed = order.status === "entregado";
  return (
    <article className="overflow-hidden rounded-3xl border border-border bg-surface shadow-lg">
      <header className="bg-brand px-4 py-5 text-center text-white">
        <p className="text-xs font-bold uppercase tracking-widest">Rosinelda · Ibarra</p>
        <h1 className="mt-1 text-3xl font-extrabold">Pedido #{String(order.orderNumber).padStart(3, "0")}</h1>
      </header>
      <div role="status" aria-live="polite">
        {order.status === "anulado" ? <p className="bg-surface-2 p-6 text-center">Este pedido fue anulado</p> : (
          <>
            {ready && <div className="bg-brand-3 p-5 text-center text-brand-2">
              <span aria-hidden className="block text-5xl motion-safe:animate-[bounce_0.6s_ease-in-out_2]">🍦</span>
              <p className="mt-3 text-2xl font-extrabold">¡Tu helado está listo!</p>
              <p>Retíralo en el mostrador</p>
            </div>}
            <ol className="space-y-2 p-5">
              <li className="flex items-center gap-3 px-3 py-2">
                <span aria-hidden>✅</span> Pago confirmado
                <time className="ml-auto text-xs text-muted" dateTime={order.paidAt.toISOString()}>
                  {order.paidAt.toLocaleTimeString("es-EC", { timeZone: "America/Guayaquil", timeStyle: "short" })}
                </time>
              </li>
              {KITCHEN_STEPS.map(({ status, label }, index) => (
                <li key={status} aria-current={index === current ? "step" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 ${index === current ? "bg-surface-2 font-bold" : index > current ? "text-muted" : ""}`}>
                  <span aria-hidden>{index > current ? "○" : index < current || closed ? "✅" : ready ? "🎉" : "🟡"}</span>
                  {label}
                </li>
              ))}
            </ol>
            {!closed && <p className="pb-4 text-center text-sm text-muted">Esta pantalla se actualiza sola</p>}
          </>
        )}
      </div>
      <section className="border-t-2 border-dashed border-border p-5">
        <h2 className="mb-3 font-bold">Tu pedido</h2>
        <ul className="space-y-2 text-sm">
          {order.items.map((item, i) => <li key={i}><strong>{item.quantity} ×</strong> {item.name}</li>)}
        </ul>
      </section>
    </article>
  );
}
