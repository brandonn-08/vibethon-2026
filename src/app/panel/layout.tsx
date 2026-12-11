import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { Sidebar } from "./sidebar";

// El panel siempre depende de la sesión: se renderiza por request.
export const instant = false;

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <PanelShell>{children}</PanelShell>
    </Suspense>
  );
}

async function PanelShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-dvh flex-1">
      <Sidebar user={user} />
      <main className="min-w-0 flex-1 px-4 pt-20 pb-10 sm:px-6 lg:px-10 lg:pt-8">{children}</main>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1">
      <div className="hidden w-64 shrink-0 border-r border-border bg-surface p-4 lg:block">
        <div className="skeleton h-12" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="skeleton h-10" />
          ))}
        </div>
      </div>
      <div className="flex-1 p-8">
        <div className="skeleton h-10 w-64" />
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
          <div className="skeleton h-28" />
        </div>
      </div>
    </div>
  );
}
