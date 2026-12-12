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

/**
 * Imagen del producto (Vercel Blob) o un respaldo ilustrado si no tiene foto.
 *
 * `framed`: para marcos redondos o cuadrados. Las fotos son horizontales (16:9) y un
 * círculo con `object-cover` corta los costados (el Banana Split o los crepes se veían
 * a medias). En modo enmarcado la foto entera se muestra un poco ampliada y centrada,
 * con sus bordes difuminados sobre una copia desenfocada de sí misma que rellena el marco.
 */
export function ProductImage({
  src,
  alt,
  category,
  className = "",
  sizes = "(max-width: 640px) 50vw, (max-width: 1536px) 33vw, 25vw",
  framed = false,
  priority = false,
}: {
  src: string | null;
  alt: string;
  category?: string;
  className?: string;
  sizes?: string;
  framed?: boolean;
  priority?: boolean;
}) {
  if (src && framed) {
    return (
      <div className={`absolute inset-0 overflow-hidden ${className}`}>
        <Image
          src={src}
          alt=""
          aria-hidden
          fill
          sizes={sizes}
          priority={priority}
          className="scale-125 object-cover blur-lg saturate-125"
        />
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="framed-photo object-contain"
        />
      </div>
    );
  }
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover ${className}`}
      />
    );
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
