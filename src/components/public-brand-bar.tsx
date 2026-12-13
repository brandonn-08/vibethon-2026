import Link from "next/link";
import { Logo } from "@/components/brand";

/** Cabecera mínima de las páginas públicas del cliente (/creacion y /pedido). */
export function PublicBrandBar() {
  return (
    <Link href="/" className="flex items-center justify-center gap-3 py-2">
      <span aria-hidden className="flex"><Logo size={56} priority /></span>
      <span className="sr-only">Ir a la portada de </span>
      <span className="text-left leading-tight">
        <span className="block text-lg font-extrabold text-brand-2 dark:text-brand-3">La Rosinelda</span>{" "}
        <span className="block text-xs text-muted">Ibarra desde 1988</span>
      </span>
    </Link>
  );
}
