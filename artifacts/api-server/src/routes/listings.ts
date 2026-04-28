import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, listingsTable, extraChargeablesTable, packagesTable } from "@workspace/db";
import { paymentSettingsTable, blockedSlotsTable } from "@workspace/db/schema";
import { eq, asc, inArray } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";
import nodemailer from "nodemailer";

const router: IRouter = Router();

const ADMIN_PASSWORD_ENV = process.env.ADMIN_PASSWORD || "admin123";
const MAX_FAILED_ATTEMPTS = 3;

function getFrontendUrl(req: Request): string {
  // Explicit override (set this in production to your custom domain)
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  // Replit provides the public domain — works in both dev and deployed envs
  const replitDomain = process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN;
  if (replitDomain) return `https://${replitDomain.split(",")[0].trim()}`;
  // Last resort: use request host (may be localhost in local dev)
  return `${req.protocol}://${req.headers.host || "localhost"}`.replace(/\/+$/, "");
}

async function getSettings() {
  const [row] = await db.select().from(paymentSettingsTable).limit(1);
  if (!row) {
    const [created] = await db.insert(paymentSettingsTable).values({}).returning();
    return created;
  }
  return row;
}

function effectiveAdminPassword(settings: typeof paymentSettingsTable.$inferSelect): string {
  return settings.adminPassword || ADMIN_PASSWORD_ENV;
}

async function sendUnlockEmail(settings: typeof paymentSettingsTable.$inferSelect, token: string, appUrl: string) {
  if (!settings.smtpEnabled || !settings.smtpHost || !settings.smtpUser || !settings.smtpPass) return;
  const transporter = nodemailer.createTransport({
    host: settings.smtpHost,
    port: parseInt(settings.smtpPort || "587"),
    secure: parseInt(settings.smtpPort || "587") === 465,
    auth: { user: settings.smtpUser, pass: settings.smtpPass },
  });
  const adminEmail = settings.smtpFrom || settings.smtpUser;
  const unlockUrl = `${appUrl}/admin/unlock?token=${token}`;
  await transporter.sendMail({
    from: adminEmail,
    to: adminEmail,
    subject: "GYB Catalogue — Admin Account Locked",
    text: `Your admin account has been locked after ${MAX_FAILED_ATTEMPTS} failed login attempts.\n\nClick the link below to unlock and optionally reset your password:\n\n${unlockUrl}\n\nThis link is valid for 1 day.`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px">
        <h2 style="color:#dc2626;margin-bottom:4px">⚠️ Admin Account Locked</h2>
        <p style="color:#64748b">Your GYB Catalogue admin account has been locked after <strong>${MAX_FAILED_ATTEMPTS} failed login attempts</strong>.</p>
        <p>Click the button below to unlock your account and optionally set a new password:</p>
        <a href="${unlockUrl}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Unlock My Account</a>
        <p style="color:#64748b;font-size:13px">Or copy this link: <br/><code style="font-size:12px">${unlockUrl}</code></p>
        <p style="color:#94a3b8;font-size:12px;margin-top:16px">This link expires in 1 day.</p>
      </div>`,
  });
}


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
    slotStartTime: row.slotStartTime ?? null,
    slotEndTime: row.slotEndTime ?? null,
    hourlySlotEndTime: row.hourlySlotEndTime ?? null,
    slotsOnlineEnabled: row.slotsOnlineEnabled,
    similarYachtIds: row.similarYachtIds ?? [],
    onlineSaleStartDate: row.onlineSaleStartDate ?? null,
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
    slotStartTime: row.slotStartTime ?? null,
    slotEndTime: row.slotEndTime ?? null,
    hourlySlotEndTime: row.hourlySlotEndTime ?? null,
    slotsOnlineEnabled: row.slotsOnlineEnabled,
    similarYachtIds: row.similarYachtIds ?? [],
    onlineSaleStartDate: row.onlineSaleStartDate ?? null,
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function verifyAdminToken(req: any, password: string): boolean {
  const token = req.headers["x-admin-token"] as string | undefined;
  if (!token) return false;
  const expectedToken = crypto
    .createHmac("sha256", password)
    .update("gyw-admin")
    .digest("hex");
  return token === expectedToken;
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const settings = await getSettings();
    const pwd = effectiveAdminPassword(settings);
    if (!verifyAdminToken(req, pwd)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    next();
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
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

// ── Admin verify (with lockout) ────────────────────────────────────────────────

router.post("/admin/verify", async (req, res) => {
  try {
    const { password } = req.body as { password?: string };
    const settings = await getSettings();

    // Check if locked
    if (settings.adminLockedAt) {
      const lockExpiry = new Date(settings.adminLockedAt.getTime() + 24 * 60 * 60 * 1000);
      if (new Date() < lockExpiry) {
        res.status(423).json({ error: "locked", message: "Account locked. Check your admin email for the unlock link." });
        return;
      }
      // Lock expired — auto-unlock
      await db.update(paymentSettingsTable).set({ adminLockedAt: null, adminUnlockToken: null, adminFailedAttempts: 0 });
    }

    const pwd = effectiveAdminPassword(settings);
    if (!password || password !== pwd) {
      const newAttempts = (settings.adminFailedAttempts || 0) + 1;
      if (newAttempts >= MAX_FAILED_ATTEMPTS) {
        const unlockToken = crypto.randomBytes(32).toString("hex");
        await db.update(paymentSettingsTable).set({
          adminFailedAttempts: newAttempts,
          adminLockedAt: new Date(),
          adminUnlockToken: unlockToken,
        });
        sendUnlockEmail(settings, unlockToken, getFrontendUrl(req)).catch(console.error);
        res.status(423).json({ error: "locked", message: "Account locked after too many failed attempts. An unlock link has been sent to your admin email." });
      } else {
        await db.update(paymentSettingsTable).set({ adminFailedAttempts: newAttempts });
        const remaining = MAX_FAILED_ATTEMPTS - newAttempts;
        res.status(401).json({ error: "Invalid password", remaining });
      }
      return;
    }

    // Success — reset attempts and issue token
    await db.update(paymentSettingsTable).set({ adminFailedAttempts: 0, adminLockedAt: null, adminUnlockToken: null });
    const token = crypto.createHmac("sha256", pwd).update("gyw-admin").digest("hex");
    res.json({ success: true, token });
  } catch (err) {
    req.log.error({ err }, "Failed admin verify");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Admin unlock ───────────────────────────────────────────────────────────────

// GET /api/admin/unlock/status — check if account is locked (public)
router.get("/admin/unlock/status", async (req, res) => {
  try {
    const settings = await getSettings();
    const isLocked = !!(settings.adminLockedAt && new Date() < new Date(settings.adminLockedAt.getTime() + 60 * 60 * 1000));
    res.json({ locked: isLocked });
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/admin/unlock — unlock account with token, optionally reset password
router.post("/admin/unlock", async (req, res) => {
  try {
    const { token, newPassword } = req.body as { token?: string; newPassword?: string };
    if (!token) {
      res.status(400).json({ error: "Token required" });
      return;
    }
    const settings = await getSettings();
    if (!settings.adminUnlockToken || settings.adminUnlockToken !== token) {
      res.status(400).json({ error: "Invalid or expired unlock token" });
      return;
    }
    // Check token hasn't expired (1 day)
    if (settings.adminLockedAt && new Date() > new Date(settings.adminLockedAt.getTime() + 24 * 60 * 60 * 1000)) {
      res.status(400).json({ error: "Unlock token has expired" });
      return;
    }
    const updates: Partial<typeof paymentSettingsTable.$inferInsert> = {
      adminLockedAt: null,
      adminUnlockToken: null,
      adminFailedAttempts: 0,
    };
    if (newPassword && newPassword.trim().length >= 6) {
      updates.adminPassword = newPassword.trim();
    }
    await db.update(paymentSettingsTable).set(updates);
    res.json({ success: true, passwordReset: !!(newPassword && newPassword.trim().length >= 6) });
  } catch (err) {
    req.log.error({ err }, "Failed admin unlock");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Admin listing routes ───────────────────────────────────────────────────────

router.get("/admin/listings", requireAdmin, async (req, res) => {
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
  slotStartTime: z.string().nullish(),
  slotEndTime: z.string().nullish(),
  hourlySlotEndTime: z.string().nullish(),
  slotsOnlineEnabled: z.boolean().optional(),
  similarYachtIds: z.array(z.number().int()).optional(),
  onlineSaleStartDate: z.string().nullish(),
  isPublished: z.boolean().optional(),
  sortOrder: z.coerce.number().optional(),
});

router.post("/admin/listings", requireAdmin, async (req, res) => {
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
        slotStartTime: data.slotStartTime ?? null,
        slotEndTime: data.slotEndTime ?? null,
        hourlySlotEndTime: data.hourlySlotEndTime ?? null,
        slotsOnlineEnabled: data.slotsOnlineEnabled ?? false,
        similarYachtIds: data.similarYachtIds ?? [],
        onlineSaleStartDate: data.onlineSaleStartDate ?? null,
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

router.put("/admin/listings/:id", requireAdmin, async (req, res) => {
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
        slotStartTime: data.slotStartTime ?? null,
        slotEndTime: data.slotEndTime ?? null,
        hourlySlotEndTime: data.hourlySlotEndTime ?? null,
        slotsOnlineEnabled: data.slotsOnlineEnabled ?? false,
        similarYachtIds: data.similarYachtIds ?? [],
        onlineSaleStartDate: data.onlineSaleStartDate ?? null,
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

router.delete("/admin/listings/:id", requireAdmin, async (req, res) => {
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

router.get("/admin/extra-chargeables", requireAdmin, async (req, res) => {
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

router.post("/admin/extra-chargeables", requireAdmin, async (req, res) => {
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

router.put("/admin/extra-chargeables/:id", requireAdmin, async (req, res) => {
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

router.delete("/admin/extra-chargeables/:id", requireAdmin, async (req, res) => {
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

// ── Packages ──────────────────────────────────────────────────────────────────

function formatPackage(row: typeof packagesTable.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon: row.icon ?? "",
    price: row.price ? parseFloat(row.price) : 0,
    includedItems: row.includedItems ?? [],
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
  };
}

const packageBodySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  icon: z.string().optional(),
  price: z.coerce.number().min(0),
  includedItems: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().optional(),
});

router.get("/packages", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(packagesTable)
      .where(eq(packagesTable.isActive, true))
      .orderBy(asc(packagesTable.sortOrder), asc(packagesTable.id));
    res.json(rows.map(formatPackage));
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/packages", requireAdmin, async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(packagesTable)
      .orderBy(asc(packagesTable.sortOrder), asc(packagesTable.id));
    res.json(rows.map(formatPackage));
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admin/packages", requireAdmin, async (req, res) => {
  try {
    const parsed = packageBodySchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
    const d = parsed.data;
    const rows = await db.insert(packagesTable).values({
      name: d.name,
      description: d.description ?? "",
      icon: d.icon ?? "",
      price: String(d.price),
      includedItems: d.includedItems ?? [],
      isActive: d.isActive ?? true,
      sortOrder: d.sortOrder ?? 0,
    }).returning();
    res.status(201).json(formatPackage(rows[0]));
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/admin/packages/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    const parsed = packageBodySchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
    const d = parsed.data;
    const rows = await db.update(packagesTable).set({
      name: d.name,
      description: d.description ?? "",
      icon: d.icon ?? "",
      price: String(d.price),
      includedItems: d.includedItems ?? [],
      isActive: d.isActive ?? true,
      sortOrder: d.sortOrder ?? 0,
      updatedAt: new Date(),
    }).where(eq(packagesTable.id, id)).returning();
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json(formatPackage(rows[0]));
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/packages/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    const rows = await db.delete(packagesTable).where(eq(packagesTable.id, id)).returning();
    if (!rows[0]) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── Blocked Slots ────────────────────────────────────────────────────────────

const blockedSlotBodySchema = z.object({
  listingId: z.coerce.number().int(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.string().nullish(),
  reason: z.string().nullish(),
});

// Admin: list all blocked slots for a listing
router.get("/admin/blocked-slots/:listingId", requireAdmin, async (req, res) => {
  try {
    const listingId = parseInt(req.params.listingId, 10);
    if (isNaN(listingId)) { res.status(400).json({ error: "Invalid listing id" }); return; }
    const rows = await db.select().from(blockedSlotsTable)
      .where(eq(blockedSlotsTable.listingId, listingId))
      .orderBy(asc(blockedSlotsTable.date), asc(blockedSlotsTable.id));
    res.json(rows.map(r => ({ id: r.id, listingId: r.listingId, date: r.date, slot: r.slot ?? null, reason: r.reason ?? null, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch blocked slots");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin: add a blocked slot
router.post("/admin/blocked-slots", requireAdmin, async (req, res) => {
  try {
    const parsed = blockedSlotBodySchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
    const { listingId, date, slot, reason } = parsed.data;
    const rows = await db.insert(blockedSlotsTable)
      .values({ listingId, date, slot: slot ?? null, reason: reason ?? null })
      .returning();
    const r = rows[0];
    res.status(201).json({ id: r.id, listingId: r.listingId, date: r.date, slot: r.slot ?? null, reason: r.reason ?? null, createdAt: r.createdAt.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Failed to create blocked slot");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Admin: remove a blocked slot
router.delete("/admin/blocked-slots/:id", requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    await db.delete(blockedSlotsTable).where(eq(blockedSlotsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete blocked slot");
    res.status(500).json({ error: "Internal server error" });
  }
});

// Public: get blocked slots for a listing (for the booking UI)
router.get("/listings/:id/blocked-slots", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    const rows = await db.select().from(blockedSlotsTable)
      .where(eq(blockedSlotsTable.listingId, id))
      .orderBy(asc(blockedSlotsTable.date));
    res.json(rows.map(r => ({ id: r.id, date: r.date, slot: r.slot ?? null })));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch public blocked slots");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
