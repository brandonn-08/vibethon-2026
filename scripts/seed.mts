/*
 * Datos de demostración de La Rosinelda.
 *   npm run db:seed
 *
 * ⚠️ BORRA y vuelve a cargar TODAS las tablas de la base indicada en .env.local.
 * Carga: configuración, usuarios (admin y cajero), categorías, catálogo con
 * imágenes (subidas a Vercel Blob si hay BLOB_READ_WRITE_TOKEN), insumos,
 * recetas, promociones, datos del local y reseñas (scripts/site-data.mts).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { put } from "@vercel/blob";
import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { hashPassword } from "../src/lib/password.ts";
import * as s from "../src/db/schema.ts";
import { REVIEWS, STORE_SETTINGS } from "./site-data.mts";

config({ path: ".env.local" });

const client = createClient({
  url: process.env.TURSO_DATABASE_URL ?? "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});
const db = drizzle(client, { schema: s });
const IMG_DIR = join(import.meta.dirname, "seed-images");
const blobToken = process.env.BLOB_READ_WRITE_TOKEN;

async function uploadImage(file: string): Promise<string | null> {
  if (!blobToken) return null;
  const body = await readFile(join(IMG_DIR, file));
  const blob = await put(`seed/${file}`, body, {
    access: "public",
    token: blobToken,
    contentType: file.endsWith(".png") ? "image/png" : "image/jpeg",
    allowOverwrite: true,
  });
  return blob.url;
}

// ───────────── Insumos (unidad base, stock, mínimo) ─────────────
const SUPPLIES: [string, (typeof s.SUPPLY_UNITS)[number], number, number][] = [
  ["Helado de vainilla", "g", 9000, 2000],
  ["Helado de chocolate", "g", 7000, 2000],
  ["Helado de fresa", "g", 6000, 1500],
  ["Helado de mora", "g", 6000, 1500],
  ["Helado de taxo", "g", 4000, 1000],
  ["Helado de guanábana", "g", 4000, 1000],
  ["Helado de coco", "g", 4000, 1000],
  ["Helado de ron pasas", "g", 1200, 1000],
  ["Cono de galleta", "unidad", 180, 40],
  ["Vaso de copa (desechable)", "unidad", 250, 60],
  ["Helado de palo artesanal", "unidad", 60, 20],
  ["Fresas frescas", "g", 5000, 1200],
  ["Durazno en almíbar", "g", 3000, 800],
  ["Banano", "unidad", 40, 12],
  ["Fruta picada mixta", "g", 6000, 1500],
  ["Crema chantilly", "g", 3500, 800],
  ["Leche entera", "ml", 12000, 3000],
  ["Queso rallado", "g", 1500, 400],
  ["Salsa de chocolate", "ml", 2500, 500],
  ["Mermelada de mora", "g", 2000, 500],
  ["Leche condensada", "ml", 2000, 500],
  ["Chispas de chocolate", "g", 1500, 300],
  ["Frutos secos", "g", 250, 300], // queda en alerta de stock bajo a propósito
  ["Galleta wafer", "unidad", 150, 40],
  ["Cereza marrasquino", "unidad", 200, 50],
  ["Café espresso (grano)", "g", 2500, 500],
  ["Mezcla para waffle", "g", 4000, 1000],
  ["Mezcla para crepe", "g", 3000, 800],
  ["Pan de molde (rebanada)", "unidad", 80, 20],
  ["Jamón", "g", 2000, 500],
  ["Queso de mesa", "g", 2500, 500],
  ["Huevos", "unidad", 60, 24],
  ["Hielo", "g", 25000, 5000],
  ["Pulpa de fruta", "g", 6000, 1500],
  ["Jarabe de sabores", "ml", 3000, 600],
];

// ───────────── Catálogo ─────────────
type P = {
  name: string;
  cat: string;
  price: number; // centavos SIN IVA
  desc: string;
  img?: string;
  featured?: boolean;
  recipe: [string, number][];
};

const CATEGORIES: [string, (typeof s.CATEGORY_KINDS)[number]][] = [
  ["Copas", "copa"],
  ["Sabores", "sabor"],
  ["Conos y paletas", "cono"],
  ["Frutas y postres", "postre"],
  ["Bebidas", "bebida"],
  ["Toppings", "topping"],
  ["Cafetería", "cafeteria"],
  ["Arma tu helado", "base"], // envases del constructor de helado (no salen en el menú público)
];

const BOLA = 80; // g por bola de helado

const PRODUCTS: P[] = [
  // Copas
  { name: "Copa Rosinelda", cat: "Copas", price: 450, featured: true, img: "copa-rosinelda.jpg",
    desc: "La de la casa: tres bolas, fruta picada, mermelada de mora y crema.",
    recipe: [["Helado de vainilla", BOLA], ["Helado de chocolate", BOLA], ["Helado de mora", BOLA], ["Fruta picada mixta", 80], ["Mermelada de mora", 30], ["Crema chantilly", 30], ["Vaso de copa (desechable)", 1]] },
  { name: "Copa Tropical", cat: "Copas", price: 425, img: "copa-tropical.jpg",
    desc: "Taxo, guanábana y coco con fruta tropical fresca.",
    recipe: [["Helado de taxo", BOLA], ["Helado de guanábana", BOLA], ["Helado de coco", BOLA], ["Fruta picada mixta", 100], ["Vaso de copa (desechable)", 1]] },
  { name: "Copa Amor", cat: "Copas", price: 475, featured: true, img: "copa-amor.jpg",
    desc: "Fresa y vainilla con fresas frescas, crema y salsa de chocolate.",
    recipe: [["Helado de fresa", BOLA * 2], ["Helado de vainilla", BOLA], ["Fresas frescas", 100], ["Crema chantilly", 30], ["Salsa de chocolate", 20], ["Vaso de copa (desechable)", 1]] },
  { name: "Copa Mix", cat: "Copas", price: 390, img: "copa-mix.jpg",
    desc: "Vainilla y chocolate con chispas y galleta wafer. ¿Otros sabores? Ármala en «Arma tu helado».",
    recipe: [["Helado de vainilla", BOLA], ["Helado de chocolate", BOLA], ["Chispas de chocolate", 15], ["Galleta wafer", 1], ["Vaso de copa (desechable)", 1]] },
  { name: "Copa Payaso", cat: "Copas", price: 350, img: "copa-payaso.jpg",
    desc: "La favorita de los niños: helado de fresa con cono, chispas y cereza.",
    recipe: [["Helado de fresa", BOLA], ["Helado de vainilla", BOLA], ["Cono de galleta", 1], ["Chispas de chocolate", 10], ["Cereza marrasquino", 1], ["Vaso de copa (desechable)", 1]] },
  { name: "Copa Frisky", cat: "Copas", price: 490, featured: true, img: "copa-frisky.jpg",
    desc: "Fruta picada, helado, crema y queso rallado: el clásico de Ibarra.",
    recipe: [["Fruta picada mixta", 150], ["Helado de mora", BOLA], ["Helado de vainilla", BOLA], ["Crema chantilly", 40], ["Queso rallado", 25], ["Vaso de copa (desechable)", 1]] },
  { name: "Banana Split", cat: "Copas", price: 480, img: "banana-split.jpg",
    desc: "Banano, tres bolas, salsa de chocolate, frutos secos y cereza.",
    recipe: [["Banano", 1], ["Helado de vainilla", BOLA], ["Helado de chocolate", BOLA], ["Helado de fresa", BOLA], ["Salsa de chocolate", 25], ["Frutos secos", 15], ["Cereza marrasquino", 1], ["Vaso de copa (desechable)", 1]] },
  // Sabores: la bola descuenta solo su helado; el envase (vaso, cono o copa) es otra línea.
  ...([
    ["Vainilla", "Helado de vainilla"],
    ["Chocolate", "Helado de chocolate"],
    ["Fresa", "Helado de fresa"],
    ["Mora", "Helado de mora"],
    ["Taxo", "Helado de taxo"],
    ["Guanábana", "Helado de guanábana"],
    ["Coco", "Helado de coco"],
    ["Ron pasas", "Helado de ron pasas"],
  ] as const).map(([flavor, supply]): P => ({
    name: `Bola de ${flavor.toLowerCase()}`,
    cat: "Sabores",
    price: 120,
    desc: `Una bola de helado artesanal de ${flavor.toLowerCase()}.`,
    recipe: [[supply, BOLA]],
  })),
  // Conos y paletas
  { name: "Cono simple", cat: "Conos y paletas", price: 150,
    desc: "Cono de galleta crocante con una bola de vainilla. ¿Otro sabor? Ármalo en «Arma tu helado».",
    recipe: [["Cono de galleta", 1], ["Helado de vainilla", BOLA]] },
  { name: "Cono doble", cat: "Conos y paletas", price: 250,
    desc: "Cono de galleta con dos bolas.",
    recipe: [["Cono de galleta", 1], ["Helado de vainilla", BOLA], ["Helado de chocolate", BOLA]] },
  { name: "Helado de palo", cat: "Conos y paletas", price: 125, img: "helados-de-palo.jpg",
    desc: "Paletas artesanales de fruta natural.",
    recipe: [["Helado de palo artesanal", 1]] },
  // Frutas y postres
  { name: "Fresas con crema", cat: "Frutas y postres", price: 375, featured: true, img: "fresas-con-crema.jpg",
    desc: "Fresas frescas con crema batida y leche condensada.",
    recipe: [["Fresas frescas", 180], ["Crema chantilly", 60], ["Leche condensada", 20], ["Vaso de copa (desechable)", 1]] },
  { name: "Duraznos con crema", cat: "Frutas y postres", price: 350, img: "duraznos-con-crema.jpg",
    desc: "Duraznos en almíbar con crema batida.",
    recipe: [["Durazno en almíbar", 160], ["Crema chantilly", 60], ["Vaso de copa (desechable)", 1]] },
  { name: "Ensalada de frutas", cat: "Frutas y postres", price: 390, img: "ensalada-de-frutas.jpg",
    desc: "Fruta de temporada, helado, crema y queso.",
    recipe: [["Fruta picada mixta", 220], ["Helado de vainilla", BOLA], ["Crema chantilly", 30], ["Queso rallado", 20], ["Vaso de copa (desechable)", 1]] },
  { name: "Waffles", cat: "Frutas y postres", price: 450, featured: true, img: "waffles.jpg",
    desc: "Waffle recién hecho con fruta, helado y salsa.",
    recipe: [["Mezcla para waffle", 120], ["Fresas frescas", 60], ["Helado de vainilla", BOLA], ["Salsa de chocolate", 20]] },
  { name: "Crepes", cat: "Frutas y postres", price: 425, img: "crepes.jpg",
    desc: "Crepe relleno de fruta con helado y chocolate.",
    recipe: [["Mezcla para crepe", 100], ["Fresas frescas", 60], ["Helado de vainilla", BOLA], ["Salsa de chocolate", 20]] },
  // Bebidas
  { name: "Frozen de sabores", cat: "Bebidas", price: 325, img: "frozen-de-sabores.jpg",
    desc: "Bebida helada licuada con helado y fruta.",
    recipe: [["Helado de fresa", BOLA], ["Leche entera", 200], ["Hielo", 150]] },
  { name: "Granizado natural", cat: "Bebidas", price: 275, img: "granizado-natural.jpg",
    desc: "Hielo raspado con pulpa de fruta natural.",
    recipe: [["Hielo", 300], ["Pulpa de fruta", 120]] },
  { name: "Granizado de sabores", cat: "Bebidas", price: 250, img: "granizados-de-sabores.jpg",
    desc: "Hielo raspado con jarabe de colores.",
    recipe: [["Hielo", 300], ["Jarabe de sabores", 60]] },
  { name: "Latte frío", cat: "Bebidas", price: 290, img: "late-frio.jpg",
    desc: "Espresso, leche fría y hielo.",
    recipe: [["Café espresso (grano)", 18], ["Leche entera", 220], ["Hielo", 100]] },
  { name: "Affogato", cat: "Bebidas", price: 320, img: "afogato.jpg",
    desc: "Bola de vainilla \"ahogada\" en un espresso caliente.",
    recipe: [["Café espresso (grano)", 18], ["Helado de vainilla", BOLA]] },
  // Envases del constructor «Arma tu helado»
  { name: "Base: vaso", cat: "Arma tu helado", price: 0,
    desc: "Vaso desechable para tus bolas favoritas.", recipe: [["Vaso de copa (desechable)", 1]] },
  { name: "Base: cono de galleta", cat: "Arma tu helado", price: 30,
    desc: "Cono de galleta crocante.", recipe: [["Cono de galleta", 1]] },
  { name: "Base: copa con crema y wafer", cat: "Arma tu helado", price: 80,
    desc: "Copa con crema chantilly y galleta wafer.",
    recipe: [["Vaso de copa (desechable)", 1], ["Crema chantilly", 30], ["Galleta wafer", 1]] },
  // Toppings
  { name: "Topping: chispas de chocolate", cat: "Toppings", price: 40, desc: "Porción extra.", recipe: [["Chispas de chocolate", 15]] },
  { name: "Topping: crema chantilly", cat: "Toppings", price: 50, desc: "Porción extra.", recipe: [["Crema chantilly", 30]] },
  { name: "Topping: salsa de chocolate", cat: "Toppings", price: 40, desc: "Porción extra.", recipe: [["Salsa de chocolate", 20]] },
  { name: "Topping: frutos secos", cat: "Toppings", price: 60, desc: "Porción extra.", recipe: [["Frutos secos", 15]] },
  { name: "Topping: galleta wafer", cat: "Toppings", price: 30, desc: "Una galleta extra.", recipe: [["Galleta wafer", 1]] },
  // Cafetería
  { name: "Sánduche de jamón y queso", cat: "Cafetería", price: 350, img: "sanduches.jpg",
    desc: "Pan de molde tostado con jamón y queso.",
    recipe: [["Pan de molde (rebanada)", 2], ["Jamón", 40], ["Queso de mesa", 40]] },
  { name: "Desayuno Rosinelda", cat: "Cafetería", price: 550, img: "desayuno.jpg",
    desc: "Huevos, pan, queso, fruta y bebida caliente.",
    recipe: [["Huevos", 2], ["Pan de molde (rebanada)", 2], ["Queso de mesa", 40], ["Fruta picada mixta", 100], ["Leche entera", 200]] },
];

const PROMOS = [
  { title: "Miércoles de conos 2x1", badge: "2x1", product: "Cono simple", img: "helados-de-palo.jpg",
    description: "Todos los miércoles, lleva dos conos simples por el precio de uno." },
  { title: "Copa Frisky + Latte frío", badge: "-15%", product: "Copa Frisky", img: "copa-frisky.jpg",
    description: "El combo perfecto para la tarde con 15 % de descuento en caja." },
  { title: "Desayunos de fin de semana", badge: "Nuevo", product: "Desayuno Rosinelda", img: "desayuno.jpg",
    description: "Sábados y domingos desde las 9:00, desayunos completos con fruta fresca." },
];

async function main() {
  console.log("→ Base:", (process.env.TURSO_DATABASE_URL ?? "file:local.db").replace(/\/\/.*@/, "//"));
  console.log(blobToken ? "→ Imágenes: Vercel Blob" : "→ Imágenes: SIN Blob (falta BLOB_READ_WRITE_TOKEN)");

  // 1) Limpieza (orden inverso a las dependencias).
  for (const t of [
    s.stockMovements, s.invoices, s.payments, s.saleItems, s.sales, s.creationItems, s.creations, s.customers,
    s.reviews, s.recipeItems, s.promotions, s.products, s.categories, s.supplies, s.sessions, s.users, s.settings,
  ]) {
    await db.delete(t);
  }
  await client.execute("DELETE FROM sqlite_sequence").catch(() => {});

  // 2) Imágenes (en paralelo).
  const files = [...new Set([...PRODUCTS.map((p) => p.img), ...PROMOS.map((p) => p.img)].filter(Boolean))] as string[];
  const urls = new Map<string, string | null>();
  await Promise.all(files.map(async (f) => urls.set(f, await uploadImage(f))));
  const hero = await uploadImage("hero.jpg").catch(() => null);

  // 3) Configuración.
  await db.insert(s.settings).values([
    ...Object.entries(STORE_SETTINGS).map(([key, value]) => ({ key, value })),
    ...(hero ? [{ key: "hero_image_url", value: hero }] : []),
  ]);

  // 4) Usuarios de demostración.
  await db.insert(s.users).values([
    { name: "Rosa Administradora", email: "admin@rosinelda.ec", passwordHash: hashPassword("Admin2026!"), role: "admin" },
    { name: "Carlos Cajero", email: "cajero@rosinelda.ec", passwordHash: hashPassword("Cajero2026!"), role: "cajero" },
  ]);

  // 5) Categorías, insumos, productos y recetas.
  const cats = await db
    .insert(s.categories)
    .values(CATEGORIES.map(([name, kind], i) => ({ name, kind, sortOrder: i })))
    .returning();
  const catId = new Map(cats.map((c) => [c.name, c.id]));

  const sup = await db
    .insert(s.supplies)
    .values(SUPPLIES.map(([name, unit, stock, minStock]) => ({ name, unit, stock, minStock })))
    .returning();
  const supId = new Map(sup.map((x) => [x.name, x.id]));
  await db.insert(s.stockMovements).values(
    sup.map((x) => ({ supplyId: x.id, type: "ingreso" as const, quantity: x.stock, stockAfter: x.stock, note: "Inventario inicial" })),
  );

  const prods = await db
    .insert(s.products)
    .values(
      PRODUCTS.map((p) => ({
        name: p.name,
        description: p.desc,
        categoryId: catId.get(p.cat)!,
        priceCents: p.price,
        imageUrl: p.img ? (urls.get(p.img) ?? null) : null,
        featured: p.featured ?? false,
      })),
    )
    .returning();
  const prodId = new Map(prods.map((p) => [p.name, p.id]));

  const recipeRows = PRODUCTS.flatMap((p) =>
    p.recipe.map(([supply, quantity]) => {
      const supplyId = supId.get(supply);
      if (!supplyId) throw new Error(`Insumo desconocido en receta de ${p.name}: ${supply}`);
      return { productId: prodId.get(p.name)!, supplyId, quantity };
    }),
  );
  await db.insert(s.recipeItems).values(recipeRows);

  await db.insert(s.reviews).values(REVIEWS);

  await db.insert(s.promotions).values(
    PROMOS.map((p) => ({
      title: p.title,
      description: p.description,
      badge: p.badge,
      productId: prodId.get(p.product) ?? null,
      imageUrl: urls.get(p.img) ?? null,
    })),
  );

  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(s.products);
  console.log(`✓ ${n} productos, ${sup.length} insumos, ${recipeRows.length} líneas de receta, ${PROMOS.length} promociones.`);
  console.log("✓ Usuarios: admin@rosinelda.ec / Admin2026!  ·  cajero@rosinelda.ec / Cajero2026!");
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
