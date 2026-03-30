import { pgTable, serial, text, integer, numeric, boolean, timestamp, date } from "drizzle-orm/pg-core";

export const couponsTable = pgTable("coupons", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  serviceName: text("service_name"),
  category: text("category"),
  discountType: text("discount_type").notNull().default("percent"),
  discountValue: numeric("discount_value", { precision: 10, scale: 2 }).notNull(),
  minPax: integer("min_pax").notNull().default(1),
  maxBookings: integer("max_bookings"),
  usedCount: integer("used_count").notNull().default(0),
  expiryDate: date("expiry_date"),
  showInBooking: boolean("show_in_booking").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Coupon = typeof couponsTable.$inferSelect;
