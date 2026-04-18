import { pgTable, serial, boolean, text, numeric, integer, timestamp } from "drizzle-orm/pg-core";

export const paymentSettingsTable = pgTable("payment_settings", {
  id: serial("id").primaryKey(),
  onlinePaymentEnabled: boolean("online_payment_enabled").notNull().default(true),
  upiEnabled: boolean("upi_enabled").notNull().default(true),
  cardEnabled: boolean("card_enabled").notNull().default(true),
  cashEnabled: boolean("cash_enabled").notNull().default(true),
  partPaymentEnabled: boolean("part_payment_enabled").notNull().default(false),
  partPaymentType: text("part_payment_type").notNull().default("percent"),
  partPaymentValue: numeric("part_payment_value", { precision: 10, scale: 2 }).notNull().default("30"),
  inquiryWhatsapp: text("inquiry_whatsapp"),
  bookingPhone1: text("booking_phone_1"),
  bookingPhone2: text("booking_phone_2"),
  smtpEnabled: boolean("smtp_enabled").notNull().default(false),
  smtpHost: text("smtp_host"),
  smtpPort: text("smtp_port"),
  smtpUser: text("smtp_user"),
  smtpPass: text("smtp_pass"),
  smtpFrom: text("smtp_from"),
  // 1-hour booking time slots (JSON array string e.g. '["7:00 AM","8:00 AM"]')
  timeSlots: text("time_slots"),
  // Similar yacht tolerances
  similarCapacityTolerance: integer("similar_capacity_tolerance").notNull().default(2),
  similarPriceTolerance: integer("similar_price_tolerance").notNull().default(5000),
  // Hero video
  heroVideoUrl: text("hero_video_url"),
  // Banner images (JSON array of up to 5 URLs)
  bannerImages: text("banner_images"),
  // Slide duration in seconds (default 4)
  bannerSlideDuration: integer("banner_slide_duration").notNull().default(4),
  // Admin lockout
  adminFailedAttempts: integer("admin_failed_attempts").notNull().default(0),
  adminLockedAt: timestamp("admin_locked_at"),
  adminUnlockToken: text("admin_unlock_token"),
  adminPassword: text("admin_password"),
});

export type PaymentSettings = typeof paymentSettingsTable.$inferSelect;
