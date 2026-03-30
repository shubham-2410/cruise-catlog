import { pgTable, serial, boolean, text, numeric } from "drizzle-orm/pg-core";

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
});

export type PaymentSettings = typeof paymentSettingsTable.$inferSelect;
