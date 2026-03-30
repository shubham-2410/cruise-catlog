import { Router } from "express";
import { db } from "@workspace/db";
import { couponsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "./listings";
import { z } from "zod";

const router = Router();

// Public: get all visible active coupons
router.get("/coupons", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];
    const rows = await db
      .select()
      .from(couponsTable)
      .where(eq(couponsTable.isActive, true));
    const visible = rows.filter(c =>
      c.showInBooking &&
      (!c.expiryDate || c.expiryDate >= today) &&
      (c.maxBookings == null || c.usedCount < c.maxBookings)
    );
    res.json(visible);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to fetch coupons" });
  }
});

// Public: validate a coupon code
router.post("/coupons/validate", async (req, res) => {
  const { code, guests, total } = req.body as { code: string; guests?: number; total?: number };
  if (!code) return res.status(400).json({ error: "Code required" });
  try {
    const today = new Date().toISOString().split("T")[0];
    const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, code.toUpperCase()));
    if (!coupon) return res.status(404).json({ error: "Coupon not found" });
    if (!coupon.isActive) return res.status(400).json({ error: "Coupon is inactive" });
    if (coupon.expiryDate && coupon.expiryDate < today) return res.status(400).json({ error: "Coupon has expired" });
    if (coupon.maxBookings != null && coupon.usedCount >= coupon.maxBookings) return res.status(400).json({ error: "Coupon usage limit reached" });
    if (guests != null && guests < coupon.minPax) return res.status(400).json({ error: `Minimum ${coupon.minPax} guests required for this coupon` });
    res.json({ valid: true, coupon });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Validation failed" });
  }
});

const couponSchema = z.object({
  code: z.string().min(1),
  serviceName: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  discountType: z.enum(["percent", "fixed"]).default("percent"),
  discountValue: z.coerce.number().min(0),
  minPax: z.coerce.number().int().min(1).default(1),
  maxBookings: z.coerce.number().int().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
  showInBooking: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

// Admin: list all coupons
router.get("/admin/coupons", requireAdmin, async (req, res) => {
  try {
    const rows = await db.select().from(couponsTable).orderBy(couponsTable.createdAt);
    res.json(rows);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

// Admin: create coupon
router.post("/admin/coupons", requireAdmin, async (req, res) => {
  const parsed = couponSchema.safeParse({ ...req.body, code: (req.body.code || "").toUpperCase() });
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const [row] = await db.insert(couponsTable).values(parsed.data).returning();
    res.status(201).json(row);
  } catch (e: any) {
    req.log.error(e);
    if (e.code === "23505") return res.status(409).json({ error: "Coupon code already exists" });
    res.status(500).json({ error: "Failed" });
  }
});

// Admin: update coupon
router.put("/admin/coupons/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = couponSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const [row] = await db.update(couponsTable).set(parsed.data).where(eq(couponsTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

// Admin: delete coupon
router.delete("/admin/coupons/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(couponsTable).where(eq(couponsTable.id, id));
    res.status(204).end();
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

export default router;
