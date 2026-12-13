import { OrderTrackingView } from "@/components/order-tracking";
import { Suspense } from "react";
import { connection } from "next/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { AutoRefresh } from "@/components/auto-refresh";
import { PublicBrandBar } from "@/components/public-brand-bar";
import { ShareCreation } from "@/components/share-creation";
import { getCreation } from "@/lib/creations";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Tu creación", robots: { index: false } };
type Props = { params: Promise<{ code: string }> };

export default function Page(props: Props) {
  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6">
      <PublicBrandBar />
      <Suspense fallback={<div className="skeleton h-96 rounded-3xl" aria-label="Cargando tu helado" />}>
        <Creation {...props} />
      </Suspense>
      <Link href="/#arma-tu-helado" className="block py-3 text-center font-semibold underline">Armar otro</Link>
    </main>
  );
}

async function Creation({ params }: Props) {
  await connection();
  const h = await headers();
  const creation = await getCreation((await params).code);
  if (!creation) notFound();
  const { name, code, order, available, expired, expiresAt, lines, missing } = creation;
  const url = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/creacion/${code}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 4 });
  return (
    <>
      {(!order || order.status === "en_preparacion" || order.status === "listo") && <AutoRefresh seconds={5} />}
      {order ? <OrderTrackingView order={order} /> : (
        <article className="overflow-hidden rounded-3xl border border-border bg-surface shadow-lg">
          <header className="bg-brand px-4 py-5 text-center text-white">
            <p className="text-xs font-bold uppercase tracking-widest">Rosinelda · Tu creación</p>
            <h1 className="mt-1 text-2xl font-extrabold">{name}</h1>
          </header>
          <div className="p-5 text-center">
            {expired ? <p role="alert">Este código venció. Arma otro helado para obtener uno nuevo.</p>
              : !available ? <div role="alert"><p className="font-bold">Hoy nos falta</p><ul>{missing.map(item => <li key={item}>{item}</li>)}</ul></div>
              : <>
                <p className="text-3xl font-extrabold tracking-widest">{code}</p>
                <div className="mx-auto my-2 w-48 overflow-hidden rounded-xl" role="img" aria-label="QR de tu creación" dangerouslySetInnerHTML={{ __html: svg }} />
                <p className="text-sm font-semibold">Muestra este código en caja: el cajero carga tu helado tal cual</p>
                <p className="mt-2 text-xs text-muted">Válido hasta {expiresAt.toLocaleString("es-EC", { timeZone: "America/Guayaquil", dateStyle: "medium", timeStyle: "short" })}</p>
                <ShareCreation url={url} name={name} />
              </>}
          </div>
          <section className="border-t-2 border-dashed border-border p-5">
            <h2 className="mb-3 text-sm font-bold">Tu helado</h2>
            {/* Igual que la factura: precios sin IVA y el IVA sobre el subtotal (así los renglones siempre cuadran con el total). */}
            <ul className="space-y-2 text-sm">
              {lines.map(line => <li key={line.productId} className="flex justify-between gap-3">
                <span>{line.quantity} × {line.name}</span><span className="tabular-nums">{formatMoney(line.unitPriceCents * line.quantity)}</span>
              </li>)}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-border pt-3 text-sm text-muted">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(creation.subtotalCents)}</dd></div>
              <div className="flex justify-between"><dt>IVA {creation.ivaRateBp / 100} %</dt><dd className="tabular-nums">{formatMoney(creation.ivaCents)}</dd></div>
            </dl>
            <p className="mt-2 flex justify-between text-xl font-bold">Total <span className="tabular-nums">{formatMoney(creation.totalCents)}</span></p>
          </section>
        </article>
      )}
    </>
  );
}
