import { pgTable, serial, text, integer, numeric, boolean, timestamp } from "drizzle-orm/pg-core";

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull(),
  listingName: text("listing_name").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  bookingDate: text("booking_date"),
  bookingTime: text("booking_time"),
  guests: integer("guests"),
  basePrice: numeric("base_price", { precision: 12, scale: 2 }).notNull(),
  selectedExtras: text("selected_extras").array().notNull().default([]),
  extrasTotal: numeric("extras_total", { precision: 12, scale: 2 }).notNull().default("0"),
  couponCode: text("coupon_code"),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  totalPrice: numeric("total_price", { precision: 12, scale: 2 }).notNull(),
  paymentType: text("payment_type").notNull().default("cash"),
  paymentMode: text("payment_mode").notNull().default("full"),
  amountDue: numeric("amount_due", { precision: 12, scale: 2 }).notNull(),
  notes: text("notes"),
  whatsappSent: boolean("whatsapp_sent").notNull().default(false),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Booking = typeof bookingsTable.$inferSelect;
