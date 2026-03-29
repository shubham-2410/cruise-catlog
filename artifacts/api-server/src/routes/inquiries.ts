import { Router, type IRouter } from "express";
import { db, inquiriesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";

const router: IRouter = Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

function verifyAdminToken(req: any): boolean {
  const token = req.headers["x-admin-token"] as string | undefined;
  if (!token) return false;
  const expectedToken = crypto
    .createHmac("sha256", ADMIN_PASSWORD)
    .update("gyw-admin")
    .digest("hex");
  return token === expectedToken;
}

function formatInquiry(row: typeof inquiriesTable.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    dateOfBooking: row.dateOfBooking ?? null,
    time: row.time ?? null,
    numberOfPeople: row.numberOfPeople ?? null,
    budget: row.budget ?? null,
    extraNote: row.extraNote ?? null,
    status: row.status,
    lostReason: row.lostReason ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

const inquiryBodySchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(1),
  dateOfBooking: z.string().nullish(),
  time: z.string().nullish(),
  numberOfPeople: z.coerce.number().int().nullish(),
  budget: z.string().nullish(),
  extraNote: z.string().nullish(),
});

router.post("/inquiries", async (req, res) => {
  try {
    const parsed = inquiryBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const data = parsed.data;
    const rows = await db
      .insert(inquiriesTable)
      .values({
        name: data.name,
        phone: data.phone,
        dateOfBooking: data.dateOfBooking ?? null,
        time: data.time ?? null,
        numberOfPeople: data.numberOfPeople ?? null,
        budget: data.budget ?? null,
        extraNote: data.extraNote ?? null,
      })
      .returning();
    res.status(201).json(formatInquiry(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to create inquiry");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/admin/inquiries", async (req, res) => {
  if (!verifyAdminToken(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const rows = await db
      .select()
      .from(inquiriesTable)
      .orderBy(desc(inquiriesTable.createdAt));
    res.json(rows.map(formatInquiry));
  } catch (err) {
    req.log.error({ err }, "Failed to get inquiries");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/admin/inquiries/:id/status", async (req, res) => {
  if (!verifyAdminToken(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const { status, lostReason } = req.body as { status: string; lostReason?: string };
    const validStatuses = ["new", "shared", "callback", "lost"];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: "Invalid status" });
      return;
    }
    const rows = await db
      .update(inquiriesTable)
      .set({ status, lostReason: lostReason ?? null })
      .where(eq(inquiriesTable.id, id))
      .returning();
    if (!rows[0]) {
      res.status(404).json({ error: "Inquiry not found" });
      return;
    }
    res.json(formatInquiry(rows[0]));
  } catch (err) {
    req.log.error({ err }, "Failed to update inquiry status");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admin/inquiries/:id", async (req, res) => {
  if (!verifyAdminToken(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    await db.delete(inquiriesTable).where(eq(inquiriesTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete inquiry");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
