import { Router } from "express";
import { db } from "@workspace/db";
import { paymentSettingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "./listings";
import { z } from "zod";

const router = Router();

async function getOrCreateSettings() {
  const rows = await db.select().from(paymentSettingsTable);
  if (rows.length > 0) return rows[0];
  const [created] = await db.insert(paymentSettingsTable).values({}).returning();
  return created;
}

// Public: get payment settings (omit SMTP password)
router.get("/payment-settings", async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const { smtpPass: _, ...safe } = settings as any;
    res.json({ ...safe, smtpConfigured: !!(settings.smtpEnabled && settings.smtpHost && settings.smtpUser) });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

// Admin: get full payment settings (including smtp meta, no password)
router.get("/admin/payment-settings", requireAdmin, async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const { smtpPass: _, ...safe } = settings as any;
    res.json({ ...safe, hasSmtpPass: !!settings.smtpPass });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

const settingsSchema = z.object({
  onlinePaymentEnabled: z.boolean().optional(),
  upiEnabled: z.boolean().optional(),
  cardEnabled: z.boolean().optional(),
  cashEnabled: z.boolean().optional(),
  partPaymentEnabled: z.boolean().optional(),
  partPaymentType: z.enum(["percent", "fixed"]).optional(),
  partPaymentValue: z.coerce.number().min(0).optional(),
  inquiryWhatsapp: z.string().optional().nullable(),
  bookingPhone1: z.string().optional().nullable(),
  bookingPhone2: z.string().optional().nullable(),
  smtpEnabled: z.boolean().optional(),
  smtpHost: z.string().optional().nullable(),
  smtpPort: z.string().optional().nullable(),
  smtpUser: z.string().optional().nullable(),
  smtpPass: z.string().optional().nullable(),
  smtpFrom: z.string().optional().nullable(),
  timeSlots: z.string().optional().nullable(),
  similarCapacityTolerance: z.coerce.number().int().min(0).optional(),
  similarPriceTolerance: z.coerce.number().int().min(0).optional(),
  heroVideoUrl: z.string().optional().nullable(),
  bannerImages: z.string().optional().nullable(),
  bannerSlideDuration: z.coerce.number().int().min(1).max(30).optional(),
});

// Admin: update payment settings
router.put("/admin/payment-settings", requireAdmin, async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const current = await getOrCreateSettings();
    // Don't overwrite existing password if empty string sent
    const data = { ...parsed.data };
    if (data.smtpPass === "" || data.smtpPass === null) delete data.smtpPass;
    const [row] = await db
      .update(paymentSettingsTable)
      .set(data)
      .where(eq(paymentSettingsTable.id, current.id))
      .returning();
    const { smtpPass: __, ...safe } = row as any;
    res.json({ ...safe, hasSmtpPass: !!row.smtpPass });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

export default router;
