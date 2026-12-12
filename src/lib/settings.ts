import "server-only";
import { db, settings } from "@/db";

export const DEFAULT_SETTINGS = {
  iva_rate_bp: "1500", // 15 % (tarifa general vigente en Ecuador)
  store_name: "Rosinelda",
  store_tagline: "Heladería · Frutería · Cafetería",
  store_since: "1988",
  store_ruc: "1091234567001",
  store_address: "Av. Mariano Acosta y Av. Teodoro Gómez, Ibarra, Imbabura",
  store_phone: "+593 6 260 0000",
  store_whatsapp: "+593 99 000 0000",
  store_email: "hola@rosinelda.ec",
  store_hours: "Lunes a domingo · 10:00 – 21:00",
  store_instagram: "https://www.instagram.com/",
  store_facebook: "https://www.facebook.com/",
  // Redes opcionales: el sitio solo muestra el ícono de las que tienen enlace.
  store_tiktok: "",
  store_youtube: "",
  store_x: "",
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
