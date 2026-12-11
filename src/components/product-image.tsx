import Image from "next/image";

const EMOJI: Record<string, string> = {
  Copas: "🍨",
  Sabores: "🍦",
  "Conos y paletas": "🍦",
  "Frutas y postres": "🍓",
  Bebidas: "🥤",
  Toppings: "🍫",
  Cafetería: "☕",
};

/** Imagen del producto (Vercel Blob) o un respaldo ilustrado si no tiene foto. */
export function ProductImage({
  src,
  alt,
  category,
  className = "",
  sizes = "(max-width: 640px) 50vw, (max-width: 1536px) 33vw, 25vw",
}: {
  src: string | null;
  alt: string;
  category?: string;
  className?: string;
  sizes?: string;
}) {
  if (src) {
    return <Image src={src} alt={alt} fill sizes={sizes} className={`object-cover ${className}`} />;
  }
  return (
    <div
      role="img"
      aria-label={alt}
      className={`grid size-full place-items-center bg-gradient-to-br from-brand/25 via-brand-3/40 to-brand-2/20 text-4xl ${className}`}
    >
      <span aria-hidden>{EMOJI[category ?? ""] ?? "🍧"}</span>
    </div>
  );
}
