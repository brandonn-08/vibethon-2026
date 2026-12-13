import Image from "next/image";
import { flavorColor } from "@/lib/flavors";

const EMOJI: Record<string, string> = {
  Copas: "🍨",
  "Frutas y postres": "🍓",
  Bebidas: "🥤",
  Cafetería: "☕",
};

const wafer = flavorColor("ron");
const cocoa = flavorColor("chocolate");
const vanilla = flavorColor("vainilla");
const cream = flavorColor("coco");

function Scoop({ color }: { color: string }) {
  return (
    <g fill={color}>
      <circle r="22" stroke={cocoa} strokeOpacity=".22" />
      <path d="M-22 2a22 22 0 0 0 43 4Q0 22-22 2" fill={cocoa} opacity=".14" />
      <path d="M-22 4q5 7 9 1q4 9 8 1q5 8 9 0q4 9 8 1q4 7 9-2v-3h-43Z" />
      <path d="M-14-5Q-11-14-2-15" fill="none" stroke={cream} strokeWidth="4" opacity=".65" />
    </g>
  );
}

function Topping({ name }: { name: string }) {
  if (/wafer/i.test(name)) {
    return (
      <g transform="rotate(28 32 32)" stroke={wafer}>
        <rect x="20" y="8" width="24" height="48" rx="3" fill={vanilla} />
        <path d="M26 9v46m6 0V9m6 0v46M21 16h22m0 8H21m0 8h22m0 8H21m0 8h22" />
        <path d="M44 11v42" strokeWidth="4" />
      </g>
    );
  }
  return (
    <>
      <ellipse cx="32" cy="33" rx="24" ry="7" fill={wafer} />
      {/crema|chantilly/i.test(name) ? (
        <path d="M12 33Q9 26 19 24Q15 18 26 16Q35 14 31 6Q45 10 42 19Q51 21 47 27Q56 28 52 34Z" fill={cream} stroke={wafer} />
      ) : /salsa/i.test(name) ? (
        <g fill={cocoa}>
          <ellipse cx="32" cy="32" rx="21" ry="5" />
          <path d="M21 19Q14 28 23 30H43Q51 26 42 22Q45 14 31 9Q36 20 21 19" />
          <path d="M21 24Q22 21 33 20" stroke={wafer} strokeWidth="2" />
        </g>
      ) : (
        [[15,29],[23,25],[31,27],[42,24],[49,30],[29,18],[37,17],[22,33],[39,32],[32,34]].map(([x,y], i) =>
          /frutos/i.test(name) ? (
            <ellipse key={i} cx={x} cy={y} rx="5" ry="8" transform={`rotate(${i * 47} ${x} ${y})`} fill={i % 2 ? wafer : vanilla} stroke={cocoa} />
          ) : (
            <rect key={i} x={x - 5} y={y - 2} width="10" height="4" rx="2" transform={`rotate(${i * 61} ${x} ${y})`} fill={cocoa} />
          )
        )
      )}
      <path d="M8 33Q32 42 56 33Q53 54 32 54T8 33" fill={flavorColor("mora")} />
      <path d="M15 41Q19 47 25 48" fill="none" stroke={cream} opacity=".6" strokeWidth="3" />
    </>
  );
}

function Illustration({ category, name }: { category?: string; name: string }) {
  const base = category === "Arma tu helado";
  if (!base && category !== "Sabores" && category !== "Conos y paletas" && category !== "Toppings") {
    return <span aria-hidden>{EMOJI[category ?? ""] ?? "🍧"}</span>;
  }
  const double = /doble/i.test(name);
  return (
    <svg aria-hidden viewBox="0 0 64 64" className="absolute size-full" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="32" cy="58" rx="16" ry="3" fill={cocoa} opacity=".15" />
      {category === "Sabores" ? (
        <g transform="translate(32 30)"><Scoop color={flavorColor(name)} /></g>
      ) : category === "Toppings" ? (
        <Topping name={name} />
      ) : base && /vaso/i.test(name) ? (
        <g stroke={wafer}>
          <path d="M9 20L16 51Q32 58 48 51L55 20Z" fill={cream} />
          <path d="M12 31Q32 38 52 31L50 42Q32 49 14 42Z" fill={flavorColor("fresa")} />
          <ellipse cx="32" cy="20" rx="24" ry="7" fill={vanilla} strokeWidth="3" />
        </g>
      ) : base && /copa/i.test(name) ? (
        <g stroke={wafer} fill={cream} strokeWidth="2">
          <path d="M28 35V48L16 54Q32 59 48 54L36 48V35Z" />
          <path d="M7 16C10 49 54 49 57 16Z" />
          <ellipse cx="32" cy="16" rx="25" ry="6" fill={vanilla} />
          <path d="M18 26L24 32M32 27V35M46 26L40 32" />
        </g>
      ) : /palo|paleta/i.test(name) ? (
        <g>
          <rect x="28" y="35" width="8" height="23" rx="4" fill={wafer} />
          <rect x="17" y="6" width="30" height="40" rx="10" fill={flavorColor("fresa")} />
          <path d="M25 16V35M38 16V35" stroke={cream} opacity=".5" strokeWidth="4" />
        </g>
      ) : (
        <g transform={base ? "translate(-8 -14) scale(1.25)" : double ? "translate(3 9) scale(.9)" : undefined}>
          <path d="M17 24L32 58L47 24Z" fill={wafer} stroke={cocoa} />
          <path d="M20 28L36 44M29 27L40 38M44 28L28 44M35 27L24 38" stroke={vanilla} strokeWidth="2" />
          <ellipse cx="32" cy="24" rx="16" ry="4" fill={cocoa} stroke={wafer} strokeWidth="3" />
          {!base && <g transform="translate(32 18) scale(.65)"><Scoop color={vanilla} /></g>}
          {!base && double && <g transform="translate(32 5) scale(.55)"><Scoop color={vanilla} /></g>}
        </g>
      )}
    </svg>
  );
}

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
      className={`relative grid size-full place-items-center bg-gradient-to-br from-brand/25 via-brand-3/40 to-brand-2/20 text-4xl ${className}`}
    >
      <Illustration category={category} name={alt} />
    </div>
  );
}
