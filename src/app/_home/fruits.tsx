import Image from "next/image";
import { useId, type CSSProperties } from "react";

/** Frutas recortadas del material de marca de Rosinelda (public/hero). */
export const FRUIT_SRC = {
  fresa: "/hero/fresa.webp",
  frambuesa: "/hero/frambuesa.webp",
  cereza: "/hero/cereza.webp",
  kiwi: "/hero/kiwi.webp",
  naranja: "/hero/naranja-blur.webp",
} as const;

export type FruitName = keyof typeof FRUIT_SRC | "mora";

/** Mora azul dibujada en SVG (como las del manual de marca). */
function Blueberry({ blur }: { blur?: boolean }) {
  // id único por instancia: la mora aparece varias veces en la portada.
  const gradient = `mora-g${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 100 100" className="size-full" style={blur ? { filter: "blur(3px)" } : undefined} aria-hidden>
      <defs>
        <radialGradient id={gradient} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#6f86c6" />
          <stop offset="45%" stopColor="#2d3f7c" />
          <stop offset="100%" stopColor="#141b3a" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill={`url(#${gradient})`} />
      <path
        d="M50 34 l5 8 9 -2 -4 8 6 7 -9 1 -2 9 -5 -7 -5 7 -2 -9 -9 -1 6 -7 -4 -8 9 2z"
        fill="#1a2148"
        opacity=".85"
      />
      <ellipse cx="34" cy="28" rx="12" ry="7" fill="#fff" opacity=".22" transform="rotate(-25 34 28)" />
    </svg>
  );
}

/**
 * Fruta decorativa posicionada en absoluto. Tres capas: paralaje (puntero),
 * entrada (llega volando) y flotación en reposo.
 */
export function Fruit({
  name,
  className = "",
  depth = 20,
  enter,
  float,
  blur,
  size = 64,
}: {
  name: FruitName;
  className?: string;
  /** Desplazamiento en px por paralaje (negativo = se mueve al revés). */
  depth?: number;
  enter?: { x?: string; y?: string; r?: string; delay?: number };
  float?: { dur?: number; delay?: number; amp?: number; tilt?: number };
  blur?: boolean;
  size?: number;
}) {
  const parallax = { "--depth": `${depth}px` } as CSSProperties;
  const enterStyle = enter
    ? ({
        "--from-x": enter.x ?? "0",
        "--from-y": enter.y ?? "0",
        "--from-r": enter.r ?? "0deg",
        "--delay": `${enter.delay ?? 0}ms`,
      } as CSSProperties)
    : undefined;
  const floatStyle = {
    "--float-dur": `${float?.dur ?? 6}s`,
    "--float-delay": `${float?.delay ?? 0}s`,
    "--float": `${float?.amp ?? -14}px`,
    "--tilt": `${float?.tilt ?? 8}deg`,
  } as CSSProperties;

  return (
    <div aria-hidden className={`pointer-events-none absolute ${className}`} style={{ width: size, height: size }}>
      <div className="parallax size-full" style={parallax}>
        <div className={`size-full ${enter ? "hero-enter" : ""}`} style={enterStyle}>
          <div className="float relative size-full drop-shadow-[0_10px_12px_rgba(60,20,10,.25)]" style={floatStyle}>
            {name === "mora" ? (
              <Blueberry blur={blur} />
            ) : (
              <Image
                src={FRUIT_SRC[name]}
                alt=""
                fill
                loading="eager"
                sizes={`${size}px`}
                className="object-contain"
                style={blur ? { filter: "blur(2px)" } : undefined}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Borde ondulado tipo "helado derretido" para separar secciones. */
export function Drip({ className = "", flip }: { className?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 1440 110"
      preserveAspectRatio="none"
      className={`drip-divider h-14 md:h-24 ${className}`}
      style={flip ? { transform: "scaleY(-1)" } : undefined}
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M0 0h1440v38c-38 0-52 44-96 44s-40-30-84-30-62 52-118 52-58-40-104-40-48 22-92 22-60-48-118-48-62 34-112 34-46-22-90-22-64 50-122 50-56-36-104-36-50 26-96 26-60-40-112-40S94 62 52 62 18 38 0 38z"
      />
    </svg>
  );
}
