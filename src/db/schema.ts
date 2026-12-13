import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/*
 * Esquema de La Rosinelda.
 * Reglas de diseño:
 *  - Dinero SIEMPRE en centavos (enteros). Nunca floats.
 *  - Cantidades de insumos en la unidad base del insumo (g, ml o unidad), enteros.
 *  - Fechas en segundos Unix (integer, mode "timestamp").
 *  - Las líneas de venta y las facturas guardan una "foto" (snapshot) de nombre,
 *    precio y cliente, para que cambiar el catálogo no altere ventas pasadas.
 */

const createdAt = () =>
  integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`);

// ───────────────────────── Acceso por rol ─────────────────────────

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "cajero"] }).notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    // Se guarda el SHA-256 del token; el token en claro solo vive en la cookie.
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

// ───────────────────────── Catálogo ─────────────────────────

export const CATEGORY_KINDS = ["sabor", "cono", "copa", "topping", "bebida", "postre", "cafeteria", "base"] as const; // base = envase del constructor de helado

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  kind: text("kind", { enum: CATEGORY_KINDS }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const products = sqliteTable(
  "products",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    priceCents: integer("price_cents").notNull(), // precio SIN IVA
    imageUrl: text("image_url"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    check("products_price_nonneg", sql`${t.priceCents} >= 0`),
  ],
);

export const promotions = sqliteTable("promotions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url"),
  badge: text("badge"), // ej. "2x1", "-20%"
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  startsAt: integer("starts_at", { mode: "timestamp" }),
  endsAt: integer("ends_at", { mode: "timestamp" }),
  createdAt: createdAt(),
});

// Reseñas reales de clientes (copiadas del perfil público de Google Maps) para la cinta
// «Lo dicen nuestros clientes» del sitio. El admin las agrega u oculta en /panel/resenas.
export const reviews = sqliteTable(
  "reviews",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    author: text("author").notNull(), // anónimo («Cliente de Google»): sin datos de personas reales
    stars: integer("stars").notNull(),
    text: text("text").notNull(),
    whenLabel: text("when_label"), // opcional: «hace 2 meses»
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [check("reviews_stars_range", sql`${t.stars} between 1 and 5`)],
);

// ───────────────────────── Inventario ─────────────────────────

export const SUPPLY_UNITS = ["g", "ml", "unidad"] as const;

export const supplies = sqliteTable(
  "supplies",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull().unique(),
    unit: text("unit", { enum: SUPPLY_UNITS }).notNull(),
    stock: integer("stock").notNull().default(0),
    minStock: integer("min_stock").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
  },
  // Garantía a nivel de base: el stock nunca queda negativo.
  (t) => [check("supplies_stock_nonneg", sql`${t.stock} >= 0`)],
);

// Receta: qué insumos (y cuánto) consume UNA unidad del producto.
export const recipeItems = sqliteTable(
  "recipe_items",
  {
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    supplyId: integer("supply_id")
      .notNull()
      .references(() => supplies.id),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.supplyId] }),
    check("recipe_qty_pos", sql`${t.quantity} > 0`),
  ],
);

export const MOVEMENT_TYPES = ["ingreso", "venta", "anulacion", "ajuste"] as const;

// Historial: cada cambio de stock queda registrado (cantidad con signo).
export const stockMovements = sqliteTable(
  "stock_movements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    supplyId: integer("supply_id")
      .notNull()
      .references(() => supplies.id),
    type: text("type", { enum: MOVEMENT_TYPES }).notNull(),
    quantity: integer("quantity").notNull(), // + entra, - sale
    stockAfter: integer("stock_after").notNull(),
    saleId: integer("sale_id").references(() => sales.id),
    userId: integer("user_id").references(() => users.id),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    index("movements_supply_idx").on(t.supplyId, t.createdAt),
    index("movements_sale_idx").on(t.saleId),
  ],
);

// ───────────────────────── Ventas, pagos y facturas ─────────────────────────

export const ID_TYPES = ["consumidor_final", "cedula", "ruc", "pasaporte"] as const;

export const customers = sqliteTable(
  "customers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    idType: text("id_type", { enum: ID_TYPES }).notNull(),
    idNumber: text("id_number").notNull(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    address: text("address"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("customers_id_number_uq").on(t.idNumber)],
);

export const SALE_STATUSES = ["pendiente", "pagada", "anulada", "cancelada"] as const;
// Pantalla de cocina: solo las ventas pagadas tienen estado de preparación.
export const KITCHEN_STATUSES = ["en_preparacion", "listo", "entregado"] as const;
export type KitchenStatus = (typeof KITCHEN_STATUSES)[number];

export const sales = sqliteTable(
  "sales",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    status: text("status", { enum: SALE_STATUSES }).notNull().default("pendiente"),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    customerId: integer("customer_id").references(() => customers.id),
    subtotalCents: integer("subtotal_cents").notNull(), // suma de líneas, antes de descuento
    discountCents: integer("discount_cents").notNull().default(0),
    // Parte del descuento que es el premio de fidelidad ("cada 10 compras, un helado gratis").
    // > 0 marca la venta como canje: así un premio no se usa dos veces.
    rewardCents: integer("reward_cents").notNull().default(0),
    taxableCents: integer("taxable_cents").notNull(), // subtotal - descuento
    ivaRateBp: integer("iva_rate_bp").notNull(), // IVA en puntos básicos: 1500 = 15 %
    ivaCents: integer("iva_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    createdAt: createdAt(),
    paidAt: integer("paid_at", { mode: "timestamp" }),
    kitchenStatus: text("kitchen_status", { enum: KITCHEN_STATUSES }), // null hasta que se paga
    kitchenUpdatedAt: integer("kitchen_updated_at", { mode: "timestamp" }),
    // Seguimiento público del pedido (/pedido/[token]): aleatorio, se asigna al cobrar.
    // No es el id ni el número de factura, así nadie puede adivinar pedidos ajenos.
    trackToken: text("track_token"),
    // Helado armado por el cliente en el sitio y recuperado en caja con su código.
    creationCode: text("creation_code").references(() => creations.code),
  },
  (t) => [
    index("sales_status_paid_idx").on(t.status, t.paidAt),
    index("sales_customer_idx").on(t.customerId, t.status),
    uniqueIndex("sales_track_token_uq").on(t.trackToken),
    // La base garantiza que un código de creación se cobra UNA sola vez
    // (si esa venta se anula, el código vuelve a quedar libre).
    uniqueIndex("sales_creation_paid_uq").on(t.creationCode).where(sql`status = 'pagada'`),
    check("sales_total_ok", sql`${t.totalCents} = ${t.taxableCents} + ${t.ivaCents}`),
    check("sales_taxable_ok", sql`${t.taxableCents} = ${t.subtotalCents} - ${t.discountCents}`),
  ],
);

export const saleItems = sqliteTable(
  "sale_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    saleId: integer("sale_id")
      .notNull()
      .references(() => sales.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    productName: text("product_name").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalCents: integer("line_total_cents").notNull(),
  },
  (t) => [
    index("sale_items_sale_idx").on(t.saleId),
    check("sale_items_qty_pos", sql`${t.quantity} > 0`),
  ],
);

// ───────────────────────── Creaciones del cliente ─────────────────────────

// «Arma tu helado» en el sitio público → código único (ROS-7K2M) que el cajero recupera.
// No reserva stock ni guarda precios: al cobrar, precios y existencias salen de la base.
export const creations = sqliteTable(
  "creations",
  {
    code: text("code").primaryKey(), // ROS-XXXX
    name: text("name").notNull(), // nombre divertido: «Mora andina doble»
    createdAt: createdAt(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [index("creations_expires_idx").on(t.expiresAt)],
);

export const creationItems = sqliteTable(
  "creation_items",
  {
    creationCode: text("creation_code")
      .notNull()
      .references(() => creations.code, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.creationCode, t.productId] }),
    check("creation_items_qty_pos", sql`${t.quantity} > 0`),
  ],
);

export const PAYMENT_METHODS = ["efectivo", "tarjeta", "transferencia"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// Cada intento de pago se guarda, aprobado o rechazado.
export const payments = sqliteTable(
  "payments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    saleId: integer("sale_id")
      .notNull()
      .references(() => sales.id),
    method: text("method", { enum: PAYMENT_METHODS }).notNull(),
    status: text("status", { enum: ["aprobado", "rechazado"] }).notNull(),
    amountCents: integer("amount_cents").notNull(),
    receivedCents: integer("received_cents"), // efectivo
    changeCents: integer("change_cents"), // efectivo
    cardLast4: text("card_last4"), // tarjeta (solo últimos 4, nunca el número)
    cardBrand: text("card_brand"),
    reference: text("reference"), // transferencia
    message: text("message"),
    userId: integer("user_id").references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index("payments_sale_idx").on(t.saleId)],
);

export const invoices = sqliteTable(
  "invoices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    number: integer("number").notNull().unique(), // secuencial, nunca se repite
    saleId: integer("sale_id")
      .notNull()
      .unique()
      .references(() => sales.id),
    paymentId: integer("payment_id")
      .notNull()
      .references(() => payments.id),
    customerIdType: text("customer_id_type", { enum: ID_TYPES }).notNull(),
    customerIdNumber: text("customer_id_number").notNull(),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email"),
    customerAddress: text("customer_address"),
    subtotalCents: integer("subtotal_cents").notNull(),
    discountCents: integer("discount_cents").notNull(),
    taxableCents: integer("taxable_cents").notNull(),
    ivaRateBp: integer("iva_rate_bp").notNull(),
    ivaCents: integer("iva_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }).notNull(),
    status: text("status", { enum: ["emitida", "anulada"] }).notNull().default("emitida"),
    voidReason: text("void_reason"),
    voidedAt: integer("voided_at", { mode: "timestamp" }),
    voidedBy: integer("voided_by").references(() => users.id),
    issuedBy: integer("issued_by")
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [index("invoices_created_idx").on(t.createdAt)],
);

// ───────────────────────── Configuración ─────────────────────────

// Clave/valor: iva_rate_bp, nombre del local, dirección, teléfono, etc.
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// ───────────────────────── Relaciones (para db.query) ─────────────────────────

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  recipe: many(recipeItems),
}));

export const recipeItemsRelations = relations(recipeItems, ({ one }) => ({
  product: one(products, { fields: [recipeItems.productId], references: [products.id] }),
  supply: one(supplies, { fields: [recipeItems.supplyId], references: [supplies.id] }),
}));

export const suppliesRelations = relations(supplies, ({ many }) => ({
  recipeItems: many(recipeItems),
  movements: many(stockMovements),
}));

export const stockMovementsRelations = relations(stockMovements, ({ one }) => ({
  supply: one(supplies, { fields: [stockMovements.supplyId], references: [supplies.id] }),
  sale: one(sales, { fields: [stockMovements.saleId], references: [sales.id] }),
  user: one(users, { fields: [stockMovements.userId], references: [users.id] }),
}));

export const salesRelations = relations(sales, ({ one, many }) => ({
  user: one(users, { fields: [sales.userId], references: [users.id] }),
  customer: one(customers, { fields: [sales.customerId], references: [customers.id] }),
  items: many(saleItems),
  payments: many(payments),
  invoice: one(invoices, { fields: [sales.id], references: [invoices.saleId] }),
  creation: one(creations, { fields: [sales.creationCode], references: [creations.code] }),
}));

export const saleItemsRelations = relations(saleItems, ({ one }) => ({
  sale: one(sales, { fields: [saleItems.saleId], references: [sales.id] }),
  product: one(products, { fields: [saleItems.productId], references: [products.id] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  sale: one(sales, { fields: [payments.saleId], references: [sales.id] }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  sale: one(sales, { fields: [invoices.saleId], references: [sales.id] }),
  payment: one(payments, { fields: [invoices.paymentId], references: [payments.id] }),
  issuer: one(users, { fields: [invoices.issuedBy], references: [users.id] }),
}));

export const creationsRelations = relations(creations, ({ many }) => ({
  items: many(creationItems),
  sales: many(sales),
}));

export const creationItemsRelations = relations(creationItems, ({ one }) => ({
  creation: one(creations, { fields: [creationItems.creationCode], references: [creations.code] }),
  product: one(products, { fields: [creationItems.productId], references: [products.id] }),
}));

export const promotionsRelations = relations(promotions, ({ one }) => ({
  product: one(products, { fields: [promotions.productId], references: [products.id] }),
}));

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Supply = typeof supplies.$inferSelect;
export type Sale = typeof sales.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Promotion = typeof promotions.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Creation = typeof creations.$inferSelect;
