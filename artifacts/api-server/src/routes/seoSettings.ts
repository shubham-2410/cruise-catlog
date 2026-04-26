import { Router } from "express";
import { db } from "@workspace/db";
import { seoSettingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAdmin } from "./listings";

const router = Router();

async function getOrCreateSeoSettings() {
  const rows = await db.select().from(seoSettingsTable);
  if (rows[0]) return rows[0];
  const [created] = await db.insert(seoSettingsTable).values({}).returning();
  return created;
}

// Public: get SEO settings
router.get("/seo-settings", async (req, res) => {
  try {
    const settings = await getOrCreateSeoSettings();
    res.json(settings);
  } catch (err) {
    req.log.error({ err }, "Failed to get SEO settings");
    res.status(500).json({ error: "Internal server error" });
  }
});

const seoSchema = z.object({
  siteTitle: z.string().optional(),
  siteDescription: z.string().optional(),
  siteKeywords: z.array(z.string()).optional(),
  ogImage: z.string().nullish(),
  instagramUrl: z.string().nullish(),
  facebookUrl: z.string().nullish(),
  youtubeUrl: z.string().nullish(),
});

// Admin: update SEO settings
router.put("/admin/seo-settings", requireAdmin, async (req, res) => {
  const parsed = seoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const current = await getOrCreateSeoSettings();
    const data = parsed.data;
    const [result] = await db
      .update(seoSettingsTable)
      .set({
        ...(data.siteTitle !== undefined && { siteTitle: data.siteTitle }),
        ...(data.siteDescription !== undefined && { siteDescription: data.siteDescription }),
        ...(data.siteKeywords !== undefined && { siteKeywords: data.siteKeywords }),
        ...(data.ogImage !== undefined && { ogImage: data.ogImage ?? null }),
        ...(data.instagramUrl !== undefined && { instagramUrl: data.instagramUrl ?? null }),
        ...(data.facebookUrl !== undefined && { facebookUrl: data.facebookUrl ?? null }),
        ...(data.youtubeUrl !== undefined && { youtubeUrl: data.youtubeUrl ?? null }),
        updatedAt: new Date(),
      })
      .where(eq(seoSettingsTable.id, current.id))
      .returning();
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to update SEO settings");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
