import { pgTable, serial, text, boolean, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const chatbotSettingsTable = pgTable("chatbot_settings", {
  id: serial("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  mobileEnabled: boolean("mobile_enabled").notNull().default(true),
  tabletEnabled: boolean("tablet_enabled").notNull().default(true),
  desktopEnabled: boolean("desktop_enabled").notNull().default(true),
  position: text("position").notNull().default("bottom-right"),
  welcomeMessage: text("welcome_message").notNull().default("Hi! I'm your yacht booking assistant. How can I help you today? 🛥️"),
  botName: text("bot_name").notNull().default("Marina"),
  contactPhone: text("contact_phone"),
  contactName: text("contact_name").default("Our Expert Team"),
  accentColor: text("accent_color").notNull().default("#2563eb"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const chatbotQaPairsTable = pgTable("chatbot_qa_pairs", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  category: text("category"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const chatbotConversationsTable = pgTable("chatbot_conversations", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull().unique(),
  embedToken: text("embed_token"),
  visitorInfo: jsonb("visitor_info"),
  guestCount: integer("guest_count"),
  budget: integer("budget"),
  visitorPhone: text("visitor_phone"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const chatbotMessagesTable = pgTable("chatbot_messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => chatbotConversationsTable.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const chatbotEmbedTokensTable = pgTable("chatbot_embed_tokens", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  label: text("label").notNull(),
  allowedDomain: text("allowed_domain"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
