import { Router, type IRouter } from "express";
import { db, inquiriesTable } from "@workspace/db";
import { paymentSettingsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import crypto from "crypto";
import nodemailer from "nodemailer";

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

async function sendInquiryNotificationEmail(inquiry: typeof inquiriesTable.$inferSelect) {
  try {
    const [settings] = await db.select().from(paymentSettingsTable).limit(1);
    if (!settings?.smtpEnabled || !settings.smtpHost || !settings.smtpUser || !settings.smtpPass) return;

    const transporter = nodemailer.createTransport({
      host: settings.smtpHost,
      port: parseInt(settings.smtpPort || "587"),
      secure: parseInt(settings.smtpPort || "587") === 465,
      auth: { user: settings.smtpUser, pass: settings.smtpPass },
    });

    const adminEmail = settings.smtpFrom || settings.smtpUser;

    const lines = [
      `Name: ${inquiry.name}`,
      `Phone: ${inquiry.phone}`,
      inquiry.dateOfBooking ? `Date of Booking: ${inquiry.dateOfBooking}` : null,
      inquiry.time ? `Preferred Time: ${inquiry.time}` : null,
      inquiry.numberOfPeople ? `Number of People: ${inquiry.numberOfPeople}` : null,
      inquiry.budget ? `Tentative Budget: ${inquiry.budget}` : null,
      inquiry.extraNote ? `Note: ${inquiry.extraNote}` : null,
    ].filter(Boolean).join("\n");

    await transporter.sendMail({
      from: adminEmail,
      to: adminEmail,
      subject: `New Inquiry from ${inquiry.name}`,
      text: `You have a new inquiry:\n\n${lines}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px">
          <h2 style="color:#0f172a;margin-bottom:4px">New Inquiry Received</h2>
          <p style="color:#64748b;margin-top:0">Someone submitted an inquiry on GYB Catalogue.</p>
          <table style="width:100%;border-collapse:collapse;margin-top:16px">
            <tr><td style="padding:8px 0;color:#64748b;font-size:13px;width:140px">Name</td><td style="padding:8px 0;font-weight:600">${inquiry.name}</td></tr>
            <tr><td style="padding:8px 0;color:#64748b;font-size:13px">Phone</td><td style="padding:8px 0;font-weight:600">${inquiry.phone}</td></tr>
            ${inquiry.dateOfBooking ? `<tr><td style="padding:8px 0;color:#64748b;font-size:13px">Date of Booking</td><td style="padding:8px 0">${inquiry.dateOfBooking}</td></tr>` : ""}
            ${inquiry.time ? `<tr><td style="padding:8px 0;color:#64748b;font-size:13px">Preferred Time</td><td style="padding:8px 0">${inquiry.time}</td></tr>` : ""}
            ${inquiry.numberOfPeople ? `<tr><td style="padding:8px 0;color:#64748b;font-size:13px">People</td><td style="padding:8px 0">${inquiry.numberOfPeople}</td></tr>` : ""}
            ${inquiry.budget ? `<tr><td style="padding:8px 0;color:#64748b;font-size:13px">Tentative Budget</td><td style="padding:8px 0">${inquiry.budget}</td></tr>` : ""}
            ${inquiry.extraNote ? `<tr><td style="padding:8px 0;color:#64748b;font-size:13px">Note</td><td style="padding:8px 0">${inquiry.extraNote}</td></tr>` : ""}
          </table>
        </div>`,
    });
  } catch (err) {
    console.error("Failed to send inquiry notification email:", err);
  }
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
    // Fire-and-forget email notification to admin
    sendInquiryNotificationEmail(rows[0]);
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
