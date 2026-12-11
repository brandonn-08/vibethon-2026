import Image from "next/image";
import Link from "next/link";

/**
 * Logotipo oficial del Vibe Pack (SVG vectorial). Va sobre un disco blanco
 * para que el marrón del nombre se lea también en modo oscuro.
 */
export function Logo({ size = 40, className = "", priority }: { size?: number; className?: string; priority?: boolean }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full bg-white ${className}`}
      style={{ width: size, height: size, padding: Math.max(2, Math.round(size * 0.07)) }}
    >
      <Image
        src="/logo-rosinelda.svg"
        alt="Rosinelda · heladería, frutería, cafetería"
        width={size}
        height={size}
        priority={priority}
        unoptimized
        className="size-full object-contain"
      />
    </span>
  );
}

export function BrandLink({ href = "/", subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <Logo size={48} />
      <span className="leading-tight">
        <span className="block text-xl font-extrabold tracking-tight text-brand-2 dark:text-foreground">Rosinelda</span>
        {subtitle && <span className="block text-xs text-muted">{subtitle}</span>}
      </span>
    </Link>
  );
}
