import { Router, type IRouter, type Request, type Response } from "express";
import { db } from "@workspace/db";
import {
  chatbotSettingsTable,
  chatbotQaPairsTable,
  chatbotConversationsTable,
  chatbotMessagesTable,
  chatbotEmbedTokensTable,
  listingsTable,
} from "@workspace/db/schema";
import { eq, asc, desc } from "drizzle-orm";
import crypto from "crypto";
import { requireAdmin } from "./listings";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// ── Helpers ────────────────────────────────────────────────────────────────────

async function getChatbotSettings() {
  const [row] = await db.select().from(chatbotSettingsTable).limit(1);
  if (!row) {
    const [created] = await db.insert(chatbotSettingsTable).values({}).returning();
    return created;
  }
  return row;
}

// Simple in-memory cache for system prompt (rebuilt at most every 2 minutes)
let _systemPromptCache: { prompt: string; builtAt: number } | null = null;
const PROMPT_CACHE_TTL_MS = 2 * 60 * 1000;

async function buildSystemPrompt(settings: typeof chatbotSettingsTable.$inferSelect): Promise<string> {
  const now = Date.now();
  if (_systemPromptCache && now - _systemPromptCache.builtAt < PROMPT_CACHE_TTL_MS) {
    return _systemPromptCache.prompt;
  }

  // Load Q&A pairs
  const qaPairs = await db
    .select()
    .from(chatbotQaPairsTable)
    .where(eq(chatbotQaPairsTable.isActive, true))
    .orderBy(asc(chatbotQaPairsTable.createdAt));

  // Load listings summary
  const listings = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.isPublished, true))
    .orderBy(asc(listingsTable.sortOrder));

  const listingsSummary = listings.map(l => {
    const lines = [`Yacht: ${l.name}`];
    lines.push(`Catalog URL: /listing/${l.id}`);
    if (l.description) lines.push(`Description: ${l.description}`);
    if (l.sellingPrice) lines.push(`Price: ₹${l.sellingPrice}`);
    if (l.offerPrice) lines.push(`Original price: ₹${l.offerPrice}`);
    if (l.guestCapacity) lines.push(`Guest capacity: ${l.guestCapacity} people`);
    if (l.sailingPrice) lines.push(`Sailing mode: ₹${l.sailingPrice}`);
    if (l.anchoragePrice) lines.push(`Anchorage mode: ₹${l.anchoragePrice}`);
    if (l.inclusions?.length) lines.push(`Inclusions: ${l.inclusions.join(", ")}`);
    return lines.join("\n");
  }).join("\n\n");

  const qaText = qaPairs.length > 0
    ? qaPairs.map(q => `Q: ${q.question}\nA: ${q.answer}`).join("\n\n")
    : "No custom Q&A pairs configured yet.";

  const contactInfo = settings.contactPhone
    ? `Contact: ${settings.contactPhone} (${settings.contactName || "Expert Team"})`
    : "Please ask the user to leave their phone number for a callback.";

  return `You are ${settings.botName || "Marina"}, a friendly and knowledgeable yacht booking assistant for Goayachtworld, a premier yacht charter company based in Goa, India.

Your personality:
- Warm, friendly, and concise — like a helpful human, not a robot
- Enthusiastic but to the point — no long walls of text
- Use natural language and the occasional emoji, but keep it brief

RESPONSE STYLE RULES (follow strictly):
- Keep every reply SHORT — 2 to 4 lines max for simple answers
- NEVER ask more than 2 questions in one message — pick the most important ones
- When asking for info, ask 1–2 things, wait for the answer, then ask more if needed
- Use a short line or two of text, NOT long bullet lists
- If recommending yachts, show 2–3 top picks max, each in 1–2 lines
- Avoid repeating yourself or restating what the user said

CRITICAL RULES:
1. Only answer based on the yacht catalog, Q&A pairs, and company info provided below
2. If you don't know something, say so briefly and offer to connect with the team
3. When you cannot answer: share contact info or ask for their phone number for a callback
4. NEVER make up prices, yacht specs, or availability
5. If the user mentions group size or budget, recommend suitable yachts from the catalog
6. When recommending yachts, mention name, capacity, price, and one key highlight
7. ALWAYS include a catalog link when recommending a yacht — format: [View Yacht Name](/listing/ID)
8. When listing multiple yachts, include the catalog link for each one

COMPANY INFO:
- Company: Goayachtworld
- Website: www.goayachtworld.com
- Location: Goa, India
- ${contactInfo}

YACHT CATALOG:
${listingsSummary || "No yachts currently listed."}

TRAINED Q&A KNOWLEDGE BASE:
${qaText}

FALLBACK BEHAVIOR:
When a user asks something you can't answer from the above information, respond warmly:
"That's a great question! I'd love to connect you with our expert team who can help you better. ${settings.contactPhone ? `You can reach them at ${settings.contactPhone}` : "Could you share your phone number so we can call you back at a convenient time?"}"
`;

  _systemPromptCache = { prompt, builtAt: Date.now() };
  return prompt;
}

// ── Public: Get chatbot settings (widget config) ───────────────────────────────

router.get("/chatbot/config", async (req, res) => {
  try {
    const settings = await getChatbotSettings();
    res.json({
      enabled: settings.enabled,
      mobileEnabled: settings.mobileEnabled,
      tabletEnabled: settings.tabletEnabled,
      desktopEnabled: settings.desktopEnabled,
      position: settings.position,
      welcomeMessage: settings.welcomeMessage,
      botName: settings.botName,
      contactPhone: settings.contactPhone,
      contactName: settings.contactName,
      accentColor: settings.accentColor,
    });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Public: Create conversation session ───────────────────────────────────────

router.post("/chatbot/conversations", async (req, res) => {
  try {
    const { embedToken } = req.body as { embedToken?: string };

    // Validate embed token if provided
    if (embedToken) {
      const [tokenRow] = await db
        .select()
        .from(chatbotEmbedTokensTable)
        .where(eq(chatbotEmbedTokensTable.token, embedToken))
        .limit(1);
      if (!tokenRow || !tokenRow.isActive) {
        res.status(403).json({ error: "Invalid embed token" });
        return;
      }
    }

    const sessionId = crypto.randomUUID();
    const [convo] = await db
      .insert(chatbotConversationsTable)
      .values({ sessionId, embedToken: embedToken ?? null })
      .returning();
    res.json({ conversationId: convo.id, sessionId: convo.sessionId });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Public: Send message (SSE streaming) ──────────────────────────────────────

router.post("/chatbot/conversations/:id/message", async (req, res) => {
  const conversationId = parseInt(req.params.id, 10);
  if (isNaN(conversationId)) {
    res.status(400).json({ error: "Invalid conversation id" });
    return;
  }

  try {
    const { message, guestCount, budget } = req.body as {
      message?: string;
      guestCount?: number;
      budget?: number;
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: "Message is required" });
      return;
    }

    // Flush SSE headers immediately so the client shows the typing indicator right away
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no"); // Disable nginx/proxy buffering
    res.flushHeaders();

    // Helper: write an SSE chunk and immediately flush the TCP buffer
    const sseWrite = (data: object) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      (res as any).flush?.(); // Force Express/Node to push bytes to client immediately
    };

    // Run all DB setup queries in parallel for minimum latency
    const [convoRows, history, settings] = await Promise.all([
      db.select().from(chatbotConversationsTable).where(eq(chatbotConversationsTable.id, conversationId)).limit(1),
      db.select().from(chatbotMessagesTable).where(eq(chatbotMessagesTable.conversationId, conversationId)).orderBy(asc(chatbotMessagesTable.createdAt)).limit(30),
      getChatbotSettings(),
    ]);

    const convo = convoRows[0];
    if (!convo) {
      sseWrite({ content: "Sorry, I couldn't find this conversation. Please refresh and try again." });
      sseWrite({ done: true });
      res.end();
      return;
    }

    // Save user message + optional metadata update in parallel
    await Promise.all([
      db.insert(chatbotMessagesTable).values({ conversationId, role: "user", content: message.trim() }),
      (guestCount || budget)
        ? db.update(chatbotConversationsTable).set({ guestCount: guestCount ?? convo.guestCount, budget: budget ?? convo.budget, updatedAt: new Date() }).where(eq(chatbotConversationsTable.id, conversationId))
        : Promise.resolve(),
    ]);

    const systemPrompt = await buildSystemPrompt(settings);

    const chatMessages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: systemPrompt },
      ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
      { role: "user", content: message.trim() },
    ];

    let fullResponse = "";

    try {
      const stream = await openai.chat.completions.create({
        model: "gpt-5-mini",
        max_completion_tokens: 800,
        messages: chatMessages,
        stream: true,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          fullResponse += content;
          sseWrite({ content });
        }
      }
    } catch (aiErr) {
      console.error("OpenAI error:", aiErr);
      fullResponse = settings.contactPhone
        ? `I'm having a moment! Please reach out directly at ${settings.contactPhone} or let me take your number for a callback.`
        : "I'm having a moment! Could you share your phone number so our team can call you back?";
      sseWrite({ content: fullResponse });
    }

    // Save assistant message
    if (fullResponse) {
      await db.insert(chatbotMessagesTable).values({
        conversationId,
        role: "assistant",
        content: fullResponse,
      });

      // Extract phone number if mentioned by user
      const phoneMatch = message.match(/\b(\+?[0-9]{10,13})\b/);
      if (phoneMatch) {
        await db
          .update(chatbotConversationsTable)
          .set({ visitorPhone: phoneMatch[1], updatedAt: new Date() })
          .where(eq(chatbotConversationsTable.id, conversationId));
      }
    }

    sseWrite({ done: true });
    res.end();
  } catch (err) {
    console.error("Chat error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error" });
    } else {
      res.write(`data: ${JSON.stringify({ error: "Internal server error" })}\n\n`);
      res.end();
    }
  }
});

// ── Admin: Chatbot settings ────────────────────────────────────────────────────

router.get("/admin/chatbot/settings", requireAdmin, async (req, res) => {
  try {
    const settings = await getChatbotSettings();
    res.json(settings);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/admin/chatbot/settings", requireAdmin, async (req, res) => {
  try {
    const {
      enabled, mobileEnabled, tabletEnabled, desktopEnabled,
      position, welcomeMessage, botName, contactPhone, contactName, accentColor,
    } = req.body as Partial<typeof chatbotSettingsTable.$inferInsert>;

    const settings = await getChatbotSettings();
    const [updated] = await db
      .update(chatbotSettingsTable)
      .set({
        enabled: enabled ?? settings.enabled,
        mobileEnabled: mobileEnabled ?? settings.mobileEnabled,
        tabletEnabled: tabletEnabled ?? settings.tabletEnabled,
        desktopEnabled: desktopEnabled ?? settings.desktopEnabled,
        position: position ?? settings.position,
        welcomeMessage: welcomeMessage ?? settings.welcomeMessage,
        botName: botName ?? settings.botName,
        contactPhone: contactPhone ?? settings.contactPhone,
        contactName: contactName ?? settings.contactName,
        accentColor: accentColor ?? settings.accentColor,
        updatedAt: new Date(),
      })
      .where(eq(chatbotSettingsTable.id, settings.id))
      .returning();
    res.json(updated);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Admin: Q&A pairs ──────────────────────────────────────────────────────────

router.get("/admin/chatbot/qa", requireAdmin, async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(chatbotQaPairsTable)
      .orderBy(asc(chatbotQaPairsTable.createdAt));
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admin/chatbot/qa", requireAdmin, async (req, res) => {
  try {
    const { question, answer, category } = req.body as { question?: string; answer?: string; category?: string };
    if (!question?.trim() || !answer?.trim()) {
      res.status(400).json({ error: "Question and answer are required" });
      return;
    }
    const [row] = await db
      .insert(chatbotQaPairsTable)
      .values({ question: question.trim(), answer: answer.trim(), category: category?.trim() ?? null })
      .returning();
    res.status(201).json(row);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/admin/chatbot/qa/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { question, answer, category, isActive } = req.body as Partial<typeof chatbotQaPairsTable.$inferInsert>;
    const [row] = await db
      .update(chatbotQaPairsTable)
      .set({
        ...(question !== undefined && { question }),
        ...(answer !== undefined && { answer }),
        ...(category !== undefined && { category }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date(),
      })
      .where(eq(chatbotQaPairsTable.id, id))
      .returning();
    if (!row) { res.status(404).json({ error: "Not found" }); return; }
    res.json(row);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/chatbot/qa/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(chatbotQaPairsTable).where(eq(chatbotQaPairsTable.id, id));
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Admin: Conversations (learning from behavior) ─────────────────────────────

router.get("/admin/chatbot/conversations", requireAdmin, async (req, res) => {
  try {
    const convos = await db
      .select()
      .from(chatbotConversationsTable)
      .orderBy(desc(chatbotConversationsTable.createdAt))
      .limit(100);

    const result = await Promise.all(convos.map(async convo => {
      const messages = await db
        .select()
        .from(chatbotMessagesTable)
        .where(eq(chatbotMessagesTable.conversationId, convo.id))
        .orderBy(asc(chatbotMessagesTable.createdAt));
      return { ...convo, messages };
    }));

    res.json(result);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin: Delete a conversation (cascades to messages)
router.delete("/admin/chatbot/conversations/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    await db.delete(chatbotConversationsTable).where(eq(chatbotConversationsTable.id, id));
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin: Promote a conversation exchange to Q&A training
router.post("/admin/chatbot/conversations/:id/promote", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { question, answer, category } = req.body as { question: string; answer: string; category?: string };
    if (!question?.trim() || !answer?.trim()) {
      res.status(400).json({ error: "Question and answer required" });
      return;
    }
    const [row] = await db
      .insert(chatbotQaPairsTable)
      .values({ question: question.trim(), answer: answer.trim(), category: category?.trim() ?? null })
      .returning();
    res.status(201).json(row);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Admin: Embed tokens ────────────────────────────────────────────────────────

router.get("/admin/chatbot/embed-tokens", requireAdmin, async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(chatbotEmbedTokensTable)
      .orderBy(asc(chatbotEmbedTokensTable.createdAt));
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admin/chatbot/embed-tokens", requireAdmin, async (req, res) => {
  try {
    const count = await db.select().from(chatbotEmbedTokensTable);
    if (count.length >= 5) {
      res.status(400).json({ error: "Maximum of 5 embed tokens allowed. Delete one to create a new one." });
      return;
    }
    const { label, allowedDomain } = req.body as { label?: string; allowedDomain?: string };
    if (!label?.trim()) {
      res.status(400).json({ error: "Label is required" });
      return;
    }
    const token = crypto.randomBytes(24).toString("hex");
    const [row] = await db
      .insert(chatbotEmbedTokensTable)
      .values({ token, label: label.trim(), allowedDomain: allowedDomain?.trim() ?? null })
      .returning();
    res.status(201).json(row);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admin/chatbot/embed-tokens/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { isActive, label } = req.body as { isActive?: boolean; label?: string };
    const [row] = await db
      .update(chatbotEmbedTokensTable)
      .set({ ...(isActive !== undefined && { isActive }), ...(label && { label }) })
      .where(eq(chatbotEmbedTokensTable.id, id))
      .returning();
    if (!row) { res.status(404).json({ error: "Not found" }); return; }
    res.json(row);
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/chatbot/embed-tokens/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(chatbotEmbedTokensTable).where(eq(chatbotEmbedTokensTable.id, id));
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
