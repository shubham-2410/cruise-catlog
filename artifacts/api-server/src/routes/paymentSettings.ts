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

// Public: get payment settings (so booking page can know what's enabled)
router.get("/payment-settings", async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(settings);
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
});

// Admin: update payment settings
router.put("/admin/payment-settings", requireAdmin, async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const current = await getOrCreateSettings();
    const [row] = await db
      .update(paymentSettingsTable)
      .set(parsed.data)
      .where(eq(paymentSettingsTable.id, current.id))
      .returning();
    res.json(row);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

export default router;
