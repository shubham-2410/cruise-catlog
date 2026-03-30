import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, listingsTable, extraChargeablesTable } from "@workspace/db";
import { eq, asc, inArray } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";

const router: IRouter = Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

function formatExtraChargeable(row: typeof extraChargeablesTable.$inferSelect) {
  return {
    id: row.id,
    icon: row.icon,
    name: row.name,
    price: row.price,
    description: row.description,
    photos: row.photos ?? [],
    sortOrder: row.sortOrder,
  };
}

async function getLinkedExtras(ids: number[]) {
  if (!ids || ids.length === 0) {
    // No specific extras linked → apply all library extras by default
    const all = await db.select().from(extraChargeablesTable).orderBy(asc(extraChargeablesTable.sortOrder), asc(extraChargeablesTable.id));
    return all.map(formatExtraChargeable);
  }
  const rows = await db
    .select()
    .from(extraChargeablesTable)
    .where(inArray(extraChargeablesTable.id, ids))
    .orderBy(asc(extraChargeablesTable.sortOrder));
  // Preserve order from ids array
  const map = new Map(rows.map(r => [r.id, r]));
  return ids.map(id => map.get(id)).filter(Boolean).map(r => formatExtraChargeable(r!));
}

async function formatListing(row: typeof listingsTable.$inferSelect) {
  const linkedExtraChargeableIds = row.linkedExtraChargeableIds ?? [];
  const linkedExtraChargeables = await getLinkedExtras(linkedExtraChargeableIds);
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    photos: row.photos ?? [],
    offerPrice: row.offerPrice ? parseFloat(row.offerPrice) : null,
    sellingPrice: parseFloat(row.sellingPrice),
    videoUrl: row.videoUrl ?? null,
    whatsappNumber: row.whatsappNumber ?? null,
    reelUrls: row.reelUrls ?? [],
    instagramUrl: row.instagramUrl ?? null,
    youtubeUrl: row.youtubeUrl ?? null,
    galleryUrls: row.galleryUrls ?? [],
    paymentLink: row.paymentLink ?? null,
    paymentQrUrl: row.paymentQrUrl ?? null,
    guestCapacity: row.guestCapacity ?? null,
    inclusions: row.inclusions ?? [],
    extraChargeable: row.extraChargeable ?? [],
    linkedExtraChargeableIds,
    linkedExtraChargeables,
    seoKeywords: row.seoKeywords ?? [],
    seoDescription: row.seoDescription ?? null,
    sailingPrice: row.sailingPrice ? parseFloat(row.sailingPrice) : null,
    anchoragePrice: row.anchoragePrice ? parseFloat(row.anchoragePrice) : null,
    hourlyEnabled: row.hourlyEnabled,
    hourlyPrice: row.hourlyPrice ? parseFloat(row.hourlyPrice) : null,
    hourlySlots: row.hourlySlots ?? [],
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function formatListingSync(row: typeof listingsTable.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    photos: row.photos ?? [],
    offerPrice: row.offerPrice ? parseFloat(row.offerPrice) : null,
    sellingPrice: parseFloat(row.sellingPrice),
    videoUrl: row.videoUrl ?? null,
    whatsappNumber: row.whatsappNumber ?? null,
    reelUrls: row.reelUrls ?? [],
    instagramUrl: row.instagramUrl ?? null,
    youtubeUrl: row.youtubeUrl ?? null,
    galleryUrls: row.galleryUrls ?? [],
    paymentLink: row.paymentLink ?? null,
    paymentQrUrl: row.paymentQrUrl ?? null,
    guestCapacity: row.guestCapacity ?? null,
    inclusions: row.inclusions ?? [],
    extraChargeable: row.extraChargeable ?? [],
    linkedExtraChargeableIds: row.linkedExtraChargeableIds ?? [],
    linkedExtraChargeables: [],
    seoKeywords: row.seoKeywords ?? [],
    seoDescription: row.seoDescription ?? null,
    sailingPrice: row.sailingPrice ? parseFloat(row.sailingPrice) : null,
    anchoragePrice: row.anchoragePrice ? parseFloat(row.anchoragePrice) : null,
    hourlyEnabled: row.hourlyEnabled,
    hourlyPrice: row.hourlyPrice ? parseFloat(row.hourlyPrice) : null,
    hourlySlots: row.hourlySlots ?? [],
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function verifyAdminToken(req: Parameters<typeof router.use>[0] & { headers: Record<string, string | string[] | undefined> }): boolean {
  const token = req.headers["x-admin-token"] as string | undefined;
  if (!token) return false;
  const expectedToken = crypto
    .createHmac("sha256", ADMIN_PASSWORD)
    .update("gyw-admin")
    .digest("hex");
  return token === expectedToken;
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

// ── Public listing routes ──────────────────────────────────────────────────────

router.get("/listings", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(listingsTable)
      .where(eq(listingsTable.isPublished, true))
      .orderBy(asc(listingsTable.sortOrder), asc(listingsTable.id));
    const formatted = await Promise.all(rows.map(formatListing));
    res.json(formatted);
  } catch (err) {
    req.log.error({ err }, "Failed to get listings");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/listings/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const rows = await db
      .select()
      .from(listingsTable)
      .where(eq(listingsTable.id, id));
    if (!rows[0]) {
      res.status(404).json({ error: "Listing not found" });
      return;
    }
    res.json(await formatListing(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to get listing");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Public extra chargeables list ─────────────────────────────────────────────

router.get("/extra-chargeables", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(extraChargeablesTable)
      .orderBy(asc(extraChargeablesTable.sortOrder), asc(extraChargeablesTable.id));
    res.json(rows.map(formatExtraChargeable));
  } catch (err) {
    req.log.error({ err }, "Failed to get extra chargeables");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Admin verify ──────────────────────────────────────────────────────────────

router.post("/admin/verify", async (req, res) => {
  const { password } = req.body as { password?: string };
  if (!password || password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }
  const token = crypto
    .createHmac("sha256", ADMIN_PASSWORD)
    .update("gyw-admin")
    .digest("hex");
  res.json({ success: true, token });
});

// ── Admin listing routes ───────────────────────────────────────────────────────

router.get("/admin/listings", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const rows = await db
      .select()
      .from(listingsTable)
      .orderBy(asc(listingsTable.sortOrder), asc(listingsTable.id));
    res.json(rows.map(formatListingSync));
  } catch (err) {
    req.log.error({ err }, "Failed to get admin listings");
    res.status(500).json({ error: "Internal server error" });
  }
});

const listingBodySchema = z.object({
  name: z.string().min(1),
  description: z.string().nullish(),
  photos: z.array(z.string()).optional(),
  offerPrice: z.coerce.number().nullish(),
  sellingPrice: z.coerce.number(),
  videoUrl: z.string().nullish(),
  whatsappNumber: z.string().nullish(),
  reelUrls: z.array(z.string()).optional(),
  instagramUrl: z.string().nullish(),
  youtubeUrl: z.string().nullish(),
  galleryUrls: z.array(z.string()).optional(),
  paymentLink: z.string().nullish(),
  paymentQrUrl: z.string().nullish(),
  guestCapacity: z.coerce.number().int().nullish(),
  inclusions: z.array(z.string()).optional(),
  extraChargeable: z.array(z.string()).optional(),
  linkedExtraChargeableIds: z.array(z.coerce.number().int()).optional(),
  seoKeywords: z.array(z.string()).optional(),
  seoDescription: z.string().nullish(),
  sailingPrice: z.coerce.number().nullish(),
  anchoragePrice: z.coerce.number().nullish(),
  hourlyEnabled: z.boolean().optional(),
  hourlyPrice: z.coerce.number().nullish(),
  hourlySlots: z.array(z.string()).optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.coerce.number().optional(),
});

router.post("/admin/listings", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const parsed = listingBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const rows = await db
      .insert(listingsTable)
      .values({
        name: data.name,
        description: data.description ?? null,
        photos: data.photos ?? [],
        offerPrice: data.offerPrice != null ? String(data.offerPrice) : null,
        sellingPrice: String(data.sellingPrice),
        videoUrl: data.videoUrl ?? null,
        whatsappNumber: data.whatsappNumber ?? null,
        reelUrls: data.reelUrls ?? [],
        instagramUrl: data.instagramUrl ?? null,
        youtubeUrl: data.youtubeUrl ?? null,
        galleryUrls: data.galleryUrls ?? [],
        paymentLink: data.paymentLink ?? null,
        paymentQrUrl: data.paymentQrUrl ?? null,
        guestCapacity: data.guestCapacity ?? null,
        inclusions: data.inclusions ?? [],
        extraChargeable: data.extraChargeable ?? [],
        linkedExtraChargeableIds: data.linkedExtraChargeableIds ?? [],
        seoKeywords: data.seoKeywords ?? [],
        seoDescription: data.seoDescription ?? null,
        sailingPrice: data.sailingPrice != null ? String(data.sailingPrice) : null,
        anchoragePrice: data.anchoragePrice != null ? String(data.anchoragePrice) : null,
        hourlyEnabled: data.hourlyEnabled ?? false,
        hourlyPrice: data.hourlyPrice != null ? String(data.hourlyPrice) : null,
        hourlySlots: data.hourlySlots ?? [],
        isPublished: data.isPublished ?? true,
        sortOrder: data.sortOrder ?? 0,
      })
      .returning();
    res.status(201).json(formatListingSync(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to create listing");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/admin/listings/:id", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const parsed = listingBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const rows = await db
      .update(listingsTable)
      .set({
        name: data.name,
        description: data.description ?? null,
        photos: data.photos ?? [],
        offerPrice: data.offerPrice != null ? String(data.offerPrice) : null,
        sellingPrice: String(data.sellingPrice),
        videoUrl: data.videoUrl ?? null,
        whatsappNumber: data.whatsappNumber ?? null,
        reelUrls: data.reelUrls ?? [],
        instagramUrl: data.instagramUrl ?? null,
        youtubeUrl: data.youtubeUrl ?? null,
        galleryUrls: data.galleryUrls ?? [],
        paymentLink: data.paymentLink ?? null,
        paymentQrUrl: data.paymentQrUrl ?? null,
        guestCapacity: data.guestCapacity ?? null,
        inclusions: data.inclusions ?? [],
        extraChargeable: data.extraChargeable ?? [],
        linkedExtraChargeableIds: data.linkedExtraChargeableIds ?? [],
        seoKeywords: data.seoKeywords ?? [],
        seoDescription: data.seoDescription ?? null,
        sailingPrice: data.sailingPrice != null ? String(data.sailingPrice) : null,
        anchoragePrice: data.anchoragePrice != null ? String(data.anchoragePrice) : null,
        hourlyEnabled: data.hourlyEnabled ?? false,
        hourlyPrice: data.hourlyPrice != null ? String(data.hourlyPrice) : null,
        hourlySlots: data.hourlySlots ?? [],
        isPublished: data.isPublished ?? true,
        sortOrder: data.sortOrder ?? 0,
        updatedAt: new Date(),
      })
      .where(eq(listingsTable.id, id))
      .returning();
    if (!rows[0]) {
      res.status(404).json({ error: "Listing not found" });
      return;
    }
    res.json(formatListingSync(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to update listing");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/listings/:id", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const rows = await db
      .delete(listingsTable)
      .where(eq(listingsTable.id, id))
      .returning();
    if (!rows[0]) {
      res.status(404).json({ error: "Listing not found" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete listing");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Admin extra chargeables CRUD ──────────────────────────────────────────────

const extraChargeableBodySchema = z.object({
  icon: z.string().optional(),
  name: z.string().min(1),
  price: z.string().optional(),
  description: z.string().optional(),
  photos: z.array(z.string()).optional(),
  sortOrder: z.coerce.number().optional(),
});

router.get("/admin/extra-chargeables", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const rows = await db
      .select()
      .from(extraChargeablesTable)
      .orderBy(asc(extraChargeablesTable.sortOrder), asc(extraChargeablesTable.id));
    res.json(rows.map(formatExtraChargeable));
  } catch (err) {
    req.log.error({ err }, "Failed to get extra chargeables");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admin/extra-chargeables", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const parsed = extraChargeableBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const rows = await db
      .insert(extraChargeablesTable)
      .values({
        icon: data.icon ?? "",
        name: data.name,
        price: data.price ?? "",
        description: data.description ?? "",
        photos: data.photos ?? [],
        sortOrder: data.sortOrder ?? 0,
      })
      .returning();
    res.status(201).json(formatExtraChargeable(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to create extra chargeable");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/admin/extra-chargeables/:id", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const parsed = extraChargeableBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const rows = await db
      .update(extraChargeablesTable)
      .set({
        icon: data.icon ?? "",
        name: data.name,
        price: data.price ?? "",
        description: data.description ?? "",
        photos: data.photos ?? [],
        sortOrder: data.sortOrder ?? 0,
        updatedAt: new Date(),
      })
      .where(eq(extraChargeablesTable.id, id))
      .returning();
    if (!rows[0]) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(formatExtraChargeable(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to update extra chargeable");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/extra-chargeables/:id", async (req, res) => {
  if (!verifyAdminToken(req as any)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const rows = await db
      .delete(extraChargeablesTable)
      .where(eq(extraChargeablesTable.id, id))
      .returning();
    if (!rows[0]) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete extra chargeable");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
