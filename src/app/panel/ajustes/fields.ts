import type { SettingKey } from "@/lib/settings";

type StoreKey = Exclude<SettingKey, "iva_rate_bp" | "hero_image_url" | "logo_url">;

export type StoreDetails = Record<StoreKey, string>;

type Field = { label: string; type: "text" | "email" | "tel" | "url" | "number" };

export const STORE_FIELDS = {
  store_name: { label: "Nombre", type: "text" },
  store_tagline: { label: "Eslogan", type: "text" },
  store_since: { label: "Año de apertura", type: "number" },
  store_ruc: { label: "RUC", type: "text" },
  store_address: { label: "Dirección", type: "text" },
  store_phone: { label: "Teléfono", type: "tel" },
  store_whatsapp: { label: "WhatsApp", type: "tel" },
  store_email: { label: "Correo", type: "email" },
  store_hours: { label: "Horario", type: "text" },
  store_instagram: { label: "Instagram", type: "url" },
  store_facebook: { label: "Facebook", type: "url" },
  store_tiktok: { label: "TikTok (opcional)", type: "url" },
  store_youtube: { label: "YouTube (opcional)", type: "url" },
  store_x: { label: "X / Twitter (opcional)", type: "url" },
  store_reviews_url: { label: "Enlace a las reseñas en Google", type: "url" },
} satisfies Record<StoreKey, Field>;

export const STORE_KEYS = Object.keys(STORE_FIELDS) as StoreKey[];

export const fieldClass =
  "min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-brand";
export const primaryClass =
  "min-h-11 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:brightness-110 disabled:opacity-60";

export const ROLE_LABELS = { admin: "Administrador", cajero: "Cajero" } as const;
