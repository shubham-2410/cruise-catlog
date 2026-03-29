import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const inquiriesTable = pgTable("inquiries", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  dateOfBooking: text("date_of_booking"),
  time: text("time"),
  numberOfPeople: integer("number_of_people"),
  budget: text("budget"),
  extraNote: text("extra_note"),
  status: text("status").notNull().default("new"),
  lostReason: text("lost_reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Inquiry = typeof inquiriesTable.$inferSelect;
