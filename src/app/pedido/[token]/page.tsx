import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { PublicBrandBar } from "@/components/public-brand-bar";
import { OrderTrackingView } from "@/components/order-tracking";
import { getOrderTracking } from "@/lib/creations";

export const metadata = { title: "Sigue tu pedido", robots: { index: false } };
type Props = { params: Promise<{ token: string }> };

export default function Page(props: Props) {
  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-6">
      <PublicBrandBar />
      <Suspense fallback={<div className="skeleton h-96 rounded-3xl" aria-label="Consultando pedido" />}>
        <Tracking {...props} />
      </Suspense>
    </main>
  );
}

async function Tracking({ params }: Props) {
  await connection();
  const order = await getOrderTracking((await params).token);
  if (!order) notFound();
  return (
    <>
      {(order.status === "en_preparacion" || order.status === "listo") && <AutoRefresh seconds={5} />}
      <OrderTrackingView order={order} />
    </>
  );
}
