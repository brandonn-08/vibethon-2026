import "server-only";
import { db, settings } from "@/db";

// Los valores reales viven en la tabla `settings` (los carga `npm run db:seed` o
// `npm run db:site-data` y se editan en Ajustes). Aquí solo hay vacíos de respaldo,
// salvo el IVA, que es un parámetro con 15 % por defecto según las bases.
export const DEFAULT_SETTINGS = {
  iva_rate_bp: "1500",
  store_name: "",
  store_tagline: "",
  store_since: "",
  store_ruc: "",
  store_address: "",
  store_phone: "",
  store_whatsapp: "",
  store_email: "",
  store_hours: "",
  store_instagram: "",
  store_facebook: "",
  // Redes opcionales: el sitio solo muestra el ícono de las que tienen enlace.
  store_tiktok: "",
  store_youtube: "",
  store_x: "",
  store_reviews_url: "",
  hero_image_url: "",
  logo_url: "",
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;
export type Settings = Record<SettingKey, string>;

export async function getSettings(): Promise<Settings> {
  const rows = await db.select().from(settings);
  const out: Settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in out) out[r.key as SettingKey] = r.value;
  return out;
}

export async function getIvaRateBp(): Promise<number> {
  const s = await getSettings();
  const n = Number(s.iva_rate_bp);
  return Number.isInteger(n) && n >= 0 && n <= 10000 ? n : 1500;
}
