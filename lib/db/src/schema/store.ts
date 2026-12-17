import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  index,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameArabic: text("name_arabic").notNull(),
  category: text("category").notNull(),
  priceDa: integer("price_da").notNull(),
  compareAtPriceDa: integer("compare_at_price_da"),
  available: boolean("available").notNull().default(true),
  stock: integer("stock").notNull().default(0),
  color: text("color").notNull(),
  description: text("description").notNull(),
  descriptionArabic: text("description_arabic").notNull(),
  highlights: jsonb("highlights").$type<string[]>().notNull(),
  highlightsArabic: jsonb("highlights_arabic").$type<string[]>().notNull(),
  imageUrls: jsonb("image_urls").$type<string[]>().notNull(),
  specs: jsonb("specs")
    .$type<
      {
        label: string;
        value: string;
        labelArabic: string;
        valueArabic: string;
      }[]
    >()
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const deliveryRatesTable = pgTable("delivery_rates", {
  id: serial("id").primaryKey(),
  wilayaCode: text("wilaya_code").notNull().unique(),
  wilaya: text("wilaya").notNull(),
  wilayaArabic: text("wilaya_arabic").notNull(),
  homeDeliveryDa: integer("home_delivery_da").notNull(),
  bureauDeliveryDa: integer("bureau_delivery_da").notNull(),
  eta: text("eta").notNull(),
});

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  productSlug: text("product_slug").notNull(),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  productPriceDa: integer("product_price_da").notNull(),
  deliveryFeeDa: integer("delivery_fee_da").notNull(),
  totalDa: integer("total_da").notNull(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  wilayaCode: text("wilaya_code").notNull(),
  wilaya: text("wilaya").notNull(),
  commune: text("commune").notNull(),
  address: text("address").notNull(),
  deliveryType: text("delivery_type").notNull(),
  status: text("status").notNull().default("new"),
  stockReserved: boolean("stock_reserved"),
  returnConfirmed: boolean("return_confirmed").notNull().default(false),
  returnedAt: timestamp("returned_at", { withTimezone: true }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  notes: text("notes"),
  internalNote: text("internal_note"),
  source: text("source"),
  campaign: text("campaign"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .default(sql`now()`),
}, (table) => [
  index("orders_archived_created_idx").on(table.archivedAt, table.createdAt, table.id),
]);

export const orderStatusHistoryTable = pgTable("order_status_history", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => ordersTable.id, { onDelete: "cascade" }),
  previousStatus: text("previous_status").notNull(),
  newStatus: text("new_status").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  adminActor: text("admin_actor").notNull().default("Admin"),
  reason: text("reason"),
}, (table) => [
  index("order_status_history_order_changed_idx").on(table.orderId, table.changedAt, table.id),
]);

export const eventsTable = pgTable("events", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  productSlug: text("product_slug"),
  path: text("path"),
  source: text("source"),
  campaign: text("campaign"),
  metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertProductSchema = createInsertSchema(productsTable);
export const insertDeliveryRateSchema = createInsertSchema(deliveryRatesTable);
export const insertOrderSchema = createInsertSchema(ordersTable);
export const insertEventSchema = createInsertSchema(eventsTable);

export type Product = typeof productsTable.$inferSelect;
export type DeliveryRate = typeof deliveryRatesTable.$inferSelect;
export type Order = typeof ordersTable.$inferSelect;
export type OrderStatusHistory = typeof orderStatusHistoryTable.$inferSelect;
export type Event = typeof eventsTable.$inferSelect;
export type ProductSpec = Product["specs"][number];
export type InsertOrder = z.infer<typeof insertOrderSchema>;