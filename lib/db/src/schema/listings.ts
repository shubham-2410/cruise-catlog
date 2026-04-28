import { pgTable, serial, text, numeric, boolean, integer, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const listingsTable = pgTable("listings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  photos: text("photos").array().notNull().default([]),
  offerPrice: numeric("offer_price", { precision: 12, scale: 2 }),
  sellingPrice: numeric("selling_price", { precision: 12, scale: 2 }).notNull(),
  videoUrl: text("video_url"),
  whatsappNumber: text("whatsapp_number"),
  reelUrls: text("reel_urls").array().notNull().default([]),
  instagramUrl: text("instagram_url"),
  youtubeUrl: text("youtube_url"),
  galleryUrls: text("gallery_urls").array().notNull().default([]),
  paymentLink: text("payment_link"),
  paymentQrUrl: text("payment_qr_url"),
  guestCapacity: integer("guest_capacity"),
  inclusions: text("inclusions").array().notNull().default([]),
  extraChargeable: text("extra_chargeable").array().notNull().default([]),
  linkedExtraChargeableIds: integer("linked_extra_chargeable_ids").array().notNull().default([]),
  sailingPrice: numeric("sailing_price", { precision: 12, scale: 2 }),
  anchoragePrice: numeric("anchorage_price", { precision: 12, scale: 2 }),
  hourlyEnabled: boolean("hourly_enabled").notNull().default(false),
  hourlyPrice: numeric("hourly_price", { precision: 12, scale: 2 }),
  hourlySlots: text("hourly_slots").array().notNull().default([]),
  slotStartTime: text("slot_start_time"),
  slotEndTime: text("slot_end_time"),
  hourlySlotEndTime: text("hourly_slot_end_time"),
  slotsOnlineEnabled: boolean("slots_online_enabled").notNull().default(false),
  similarYachtIds: integer("similar_yacht_ids").array().notNull().default([]),
  seoKeywords: text("seo_keywords").array().notNull().default([]),
  seoDescription: text("seo_description"),
  onlineSaleStartDate: date("online_sale_start_date"),
  isPublished: boolean("is_published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const extraChargeablesTable = pgTable("extra_chargeables", {
  id: serial("id").primaryKey(),
  icon: text("icon").notNull().default(""),
  name: text("name").notNull(),
  price: text("price").notNull().default(""),
  description: text("description").notNull().default(""),
  photos: text("photos").array().notNull().default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertListingSchema = createInsertSchema(listingsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;

export const insertExtraChargeableSchema = createInsertSchema(extraChargeablesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertExtraChargeable = z.infer<typeof insertExtraChargeableSchema>;
export type ExtraChargeable = typeof extraChargeablesTable.$inferSelect;

export const packagesTable = pgTable("packages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  icon: text("icon").notNull().default(""),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  includedItems: text("included_items").array().notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPackageSchema = createInsertSchema(packagesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertPackage = z.infer<typeof insertPackageSchema>;
export type Package = typeof packagesTable.$inferSelect;

export const seoSettingsTable = pgTable("seo_settings", {
  id: serial("id").primaryKey(),
  siteTitle: text("site_title").notNull().default("GYW Catalogues | Goa Yacht World"),
  siteDescription: text("site_description").notNull().default("Book luxury yachts and cruise experiences in Goa. Explore our fleet of premium yachts for private charters, sunset cruises, and special occasions."),
  siteKeywords: text("site_keywords").array().notNull().default([]),
  ogImage: text("og_image"),
  instagramUrl: text("instagram_url"),
  facebookUrl: text("facebook_url"),
  youtubeUrl: text("youtube_url"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const blockedSlotsTable = pgTable("blocked_slots", {
  id: serial("id").primaryKey(),
  listingId: integer("listing_id").notNull(),
  date: date("date").notNull(),
  slot: text("slot"),
  reason: text("reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertBlockedSlotSchema = createInsertSchema(blockedSlotsTable).omit({ id: true, createdAt: true });
export type InsertBlockedSlot = z.infer<typeof insertBlockedSlotSchema>;
export type BlockedSlot = typeof blockedSlotsTable.$inferSelect;
