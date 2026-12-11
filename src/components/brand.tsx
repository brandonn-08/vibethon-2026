import Image from "next/image";
import Link from "next/link";

/** Logotipo de la marca. Cuando llegue el SVG del Vibe Pack, cámbialo aquí. */
export function Logo({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/logo-rosinelda.png"
      alt="Rosinelda"
      width={size}
      height={size}
      priority
      className={`rounded-full ${className}`}
    />
  );
}

export function BrandLink({ href = "/", subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <Logo />
      <span className="leading-tight">
        <span className="block font-serif text-xl font-semibold tracking-wide text-brand">Rosinelda</span>
        {subtitle && <span className="block text-xs text-muted">{subtitle}</span>}
      </span>
    </Link>
  );
}
