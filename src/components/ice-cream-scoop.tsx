import { flavorOf } from "@/lib/flavors";

/*
 * Bola de helado ilustrada (SVG puro, sin hooks: sirve en componentes de servidor y de cliente).
 *
 * Se dibuja en coordenadas locales: centro (0, 0) y radio ≈ 30. Quien la usa la ubica con
 * `transform="translate(x y) scale(s)"`. Así la textura (filtro de ruido) se ve igual en
 * el botón de 48 px y en la vista previa grande.
 *
 *  - Borde irregular de cuchara, con la «falda» ondulada y pliegues donde se apoya.
 *  - Textura cremosa (ruido + luz difusa) y bordes ligeramente rugosos.
 *  - Luz suave arriba a la izquierda y sombra abajo; sin brillo de plástico.
 *  - Trocitos propios de cada sabor (chips de chocolate, semillas de mora, coco rallado, pasas…).
 */

/** Generador pseudoaleatorio determinista: misma bola en servidor y cliente (sin saltos de hidratación). */
function rng(seed: number) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Curva suave (Catmull-Rom → Bézier) que pasa por los puntos. */
function smooth(points: [number, number][]) {
  let d = "";
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const c1 = [x1 + (x2 - p0[0]) / 6, y1 + (y2 - p0[1]) / 6];
    const c2 = [x2 - (p3[0] - x1) / 6, y2 - (p3[1] - y1) / 6];
    d += ` C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(x2)} ${r1(y2)}`;
  }
  return d;
}

type Geometry = { body: string; skirt: string; folds: string[]; grooves: string[] };

const geometryCache = new Map<number, Geometry>();

/** Silueta de la bola: cúpula con bultos suaves + falda ondulada con pliegues. */
function geometry(seed: number): Geometry {
  const cached = geometryCache.get(seed);
  if (cached) return cached;
  const rand = rng(seed + 7);

  // Cúpula casi esférica: de la unión izquierda (≈ 207°) a la derecha (≈ −27°) pasando por
  // arriba; bajo el ecuador se recoge un poco, como una bola servida con cuchara.
  const dome: [number, number][] = [];
  const N = 16;
  const phase = rand() * Math.PI * 2;
  for (let i = 0; i <= N; i++) {
    const t = Math.PI + 0.47 - (i / N) * (Math.PI + 0.94);
    const bump = 1 + 0.022 * Math.sin(6 * t + phase) + 0.014 * Math.sin(11 * t + phase * 1.7) + (rand() - 0.5) * 0.016;
    const r = 29 * bump;
    dome.push([Math.cos(t) * r, -Math.sin(t) * r * 1.03]);
  }
  const [lx, ly] = dome[0];
  const [rx, ry] = dome[N];

  // Falda: un cuello corto y ondulado que se abre apenas; 8 ondas redondeadas de alto distinto.
  const lobes = 8;
  const left = lx - 0.9;
  const right = rx + 0.9;
  const base = ry + 2.4;
  const pts: [number, number][] = [];
  for (let i = 0; i <= lobes; i++) pts.push([right - ((right - left) * i) / lobes + (i % lobes ? (rand() - 0.5) * 1.4 : 0), base + (rand() - 0.5) * 1.2]);
  let skirtEdge = "";
  const folds: string[] = [];
  for (let i = 0; i < lobes; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const depth = 2 + rand() * 1.8;
    const w = (x1 - x0) / 4;
    // Onda redondeada (dos curvas) en vez de un pico.
    skirtEdge += ` C${r1(x0 + w * 0.2)} ${r1(y0 + depth)} ${r1(x1 - w * 0.2)} ${r1(y1 + depth)} ${r1(x1)} ${r1(y1)}`;
    // Pliegue: sube desde donde se juntan dos ondas.
    if (i > 0 && i % 2 === (seed % 2)) folds.push(`M${r1(x0)} ${r1(y0 + 0.3)} q${r1((rand() - 0.5) * 2)} -${r1(1.8 + rand() * 1.5)} ${r1((rand() - 0.5) * 1.5)} -${r1(3.2 + rand() * 1.8)}`);
  }

  const body =
    `M${r1(lx)} ${r1(ly)}` +
    smooth(dome) +
    ` Q${r1(rx + 3)} ${r1(ry + 3)} ${r1(pts[0][0])} ${r1(pts[0][1])}` +
    skirtEdge +
    ` Q${r1(lx - 3)} ${r1(ly + 3)} ${r1(lx)} ${r1(ly)} Z`;

  // Zona de la falda (para oscurecerla por debajo).
  const skirt = `M${r1(rx)} ${r1(ry)} Q${r1(rx + 3)} ${r1(ry + 3)} ${r1(pts[0][0])} ${r1(pts[0][1])}${skirtEdge} Q${r1(lx - 3)} ${r1(ly + 3)} ${r1(lx)} ${r1(ly)} Q0 ${r1(ly + 3)} ${r1(rx)} ${r1(ry)} Z`;

  // Surcos que deja la cuchara al girar (siguen la curva de la bola).
  const g1 = -12 - rand() * 4;
  const grooves = [
    `M-19 ${r1(g1 + 6)} Q-3 ${r1(g1 - 6)} 18 ${r1(g1 + 2)}`,
    `M-24 ${r1(g1 + 17)} Q1 ${r1(g1 + 7)} 24 ${r1(g1 + 15)}`,
  ];

  const g = { body, skirt, folds, grooves };
  geometryCache.set(seed, g);
  return g;
}

type Bit = { x: number; y: number; a: number; s: number };

/** Posiciones de los trocitos, repartidas sobre la cara visible de la bola. */
function bits(seed: number, n: number): Bit[] {
  const rand = rng(seed * 31 + 3);
  const out: Bit[] = [];
  for (let i = 0; i < n; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 23;
    out.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad * 0.8 - 3, a: rand() * 180, s: 0.7 + rand() * 0.6 });
  }
  return out;
}

/** Trocitos y vetas de cada sabor. */
function Inclusions({ flavor, seed }: { flavor: string; seed: number }) {
  switch (flavor) {
    case "chocolate":
      return (
        <g>
          {bits(seed, 9).map((b, i) => (
            <path key={i} d="M-2.4 -1.6 L1.8 -2.2 L2.6 1.2 L-0.6 2.4 L-2.8 0.8 Z" fill={i % 3 ? "#2B160C" : "#4A2817"} transform={`translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(b.a)}) scale(${r1(b.s)})`} />
          ))}
        </g>
      );
    case "mora":
      return (
        <g>
          {bits(seed + 2, 5).map((b, i) => (
            <ellipse key={`j${i}`} cx={r1(b.x)} cy={r1(b.y)} rx={r1(3.2 * b.s)} ry={r1(1.8 * b.s)} fill={i % 2 ? "#4E0F31" : "#A33468"} opacity=".45" transform={`rotate(${r1(b.a)} ${r1(b.x)} ${r1(b.y)})`} />
          ))}
          {bits(seed, 16).map((b, i) => (
            <ellipse key={i} cx={r1(b.x)} cy={r1(b.y)} rx={r1(0.9 * b.s)} ry={r1(0.6 * b.s)} fill="#2A0718" transform={`rotate(${r1(b.a)} ${r1(b.x)} ${r1(b.y)})`} />
          ))}
        </g>
      );
    case "fresa":
      return (
        <g>
          {bits(seed, 7).map((b, i) => (
            <g key={i} transform={`translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(b.a)}) scale(${r1(b.s)})`}>
              <path d="M-2.6 -1.4 Q0 -3.2 2.8 -1 Q2.4 2.2 -0.2 2.6 Q-3 1.6 -2.6 -1.4 Z" fill="#D7264F" />
              <circle cx="-0.6" cy="-0.2" r=".35" fill="#F7D36B" />
              <circle cx="1" cy="0.8" r=".35" fill="#F7D36B" />
            </g>
          ))}
        </g>
      );
    case "vainilla":
      return (
        <g>
          {bits(seed, 26).map((b, i) => (
            <circle key={i} cx={r1(b.x)} cy={r1(b.y)} r={r1(0.35 * b.s + 0.15)} fill="#3B2615" opacity=".8" />
          ))}
        </g>
      );
    case "taxo":
      return (
        <g>
          {bits(seed + 2, 4).map((b, i) => (
            <ellipse key={`p${i}`} cx={r1(b.x)} cy={r1(b.y)} rx={r1(3.4 * b.s)} ry={r1(2 * b.s)} fill="#EE9A1E" opacity=".45" transform={`rotate(${r1(b.a)} ${r1(b.x)} ${r1(b.y)})`} />
          ))}
          {bits(seed, 9).map((b, i) => (
            <ellipse key={i} cx={r1(b.x)} cy={r1(b.y)} rx={r1(1.3 * b.s)} ry={r1(0.85 * b.s)} fill="#1F140C" transform={`rotate(${r1(b.a)} ${r1(b.x)} ${r1(b.y)})`} />
          ))}
        </g>
      );
    case "guan":
      return (
        <g>
          {bits(seed, 7).map((b, i) => (
            <path key={i} d="M-3 0 q3 -1.6 6 0" stroke="#D8CFB5" strokeWidth="1.3" fill="none" strokeLinecap="round" transform={`translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(b.a)})`} />
          ))}
          {bits(seed + 5, 3).map((b, i) => (
            <ellipse key={i} cx={r1(b.x)} cy={r1(b.y)} rx="1.2" ry=".8" fill="#2A1C12" transform={`rotate(${r1(b.a)} ${r1(b.x)} ${r1(b.y)})`} />
          ))}
        </g>
      );
    case "coco":
      return (
        <g strokeLinecap="round">
          {bits(seed, 16).map((b, i) => (
            <path key={i} d="M-2.6 0 q2.6 -1.2 5.2 0" stroke={i % 2 ? "#E9DCC0" : "#D9C7A3"} strokeWidth="1.2" fill="none" transform={`translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(b.a)})`} />
          ))}
        </g>
      );
    case "ron":
      return (
        <g>
          {bits(seed, 8).map((b, i) => (
            <g key={i} transform={`translate(${r1(b.x)} ${r1(b.y)}) rotate(${r1(b.a)}) scale(${r1(b.s)})`}>
              <ellipse rx="2.6" ry="1.8" fill="#3E1F1A" />
              <path d="M-1.6 -0.4 q1.4 .9 3 0" stroke="#6B3A2E" strokeWidth=".6" fill="none" />
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}

/**
 * Bola de helado. `uid` debe ser único en la página (p. ej. de `useId`), porque la bola
 * define sus propios gradientes y filtros. `name` es el nombre del sabor o del producto.
 */
export function Scoop({ uid, name, color, seed = 0, shadow = true }: { uid: string; name: string; color: string; seed?: number; shadow?: boolean }) {
  const flavor = flavorOf(name)?.key ?? "";
  const s = seed + flavor.length * 13;
  const { body, skirt, folds, grooves } = geometry(s % 6);
  const id = `${uid.replace(/[^a-zA-Z0-9_-]/g, "")}s${seed}`;
  return (
    <g>
      <defs>
        <radialGradient id={`${id}l`} cx="36%" cy="28%" r="78%">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
          <stop offset=".42" stopColor="#fff" stopOpacity="0" />
          <stop offset=".78" stopColor="#2B1406" stopOpacity=".1" />
          <stop offset="1" stopColor="#2B1406" stopOpacity=".3" />
        </radialGradient>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2B1406" stopOpacity=".04" />
          <stop offset="1" stopColor="#2B1406" stopOpacity=".3" />
        </linearGradient>
        <filter id={`${id}t`} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".13" numOctaves="2" seed={s % 6} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="r" />
          <feDiffuseLighting in="n" surfaceScale="1.1" diffuseConstant="1" lightingColor="#fff" result="d">
            <feDistantLight azimuth="235" elevation="60" />
          </feDiffuseLighting>
          <feComposite in="r" in2="d" operator="arithmetic" k1=".34" k2=".72" result="c" />
          <feComposite in="c" in2="r" operator="in" />
        </filter>
        <filter id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>
      {/* Sombra suave que la bola proyecta sobre lo que tiene debajo */}
      {shadow && <ellipse cx="0" cy="18.5" rx="26" ry="5" fill="#2B1406" opacity=".24" filter={`url(#${id}b)`} />}
      <g filter={`url(#${id}t)`}>
        <path d={body} fill={color} />
        <Inclusions flavor={flavor} seed={s} />
        <path d={body} fill={`url(#${id}l)`} />
        <path d={skirt} fill={`url(#${id}k)`} />
        {grooves.map((d, i) => (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={d} stroke="#2B1406" strokeOpacity=".09" strokeWidth="2.4" />
            <path d={d} stroke="#fff" strokeOpacity=".1" strokeWidth="1" transform="translate(0 -1.4)" />
          </g>
        ))}
        {folds.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#2B1406" strokeOpacity=".15" strokeWidth="1.1" strokeLinecap="round" />
        ))}
        {/* Luz suave (no brillo de plástico) */}
        <ellipse cx="-11" cy="-17" rx="9" ry="4.5" fill="#fff" opacity=".26" transform="rotate(-32 -11 -17)" filter={`url(#${id}b)`} />
      </g>
    </g>
  );
}
