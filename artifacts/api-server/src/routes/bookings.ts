import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable, couponsTable } from "@workspace/db/schema";
import { paymentSettingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "./listings";
import { z } from "zod";
import nodemailer from "nodemailer";

const router = Router();

const bookingSchema = z.object({
  listingId: z.number().int(),
  listingName: z.string().min(1),
  customerName: z.string().min(1),
  customerPhone: z.string().min(1),
  customerEmail: z.string().nullable().optional(),
  bookingDate: z.string().nullable().optional(),
  bookingTime: z.string().nullable().optional(),
  guests: z.number().int().nullable().optional(),
  basePrice: z.number(),
  selectedExtras: z.array(z.string()).default([]),
  extrasTotal: z.number().default(0),
  couponCode: z.string().nullable().optional(),
  discountAmount: z.number().default(0),
  totalPrice: z.number(),
  paymentType: z.string().default("cash"),
  paymentMode: z.string().default("full"),
  amountDue: z.number(),
  notes: z.string().nullable().optional(),
  whatsappSent: z.boolean().default(false),
});

async function getSmtp() {
  const [row] = await db.select().from(paymentSettingsTable).limit(1);
  return row ?? null;
}

function fmt(n: string | number | null | undefined) {
  if (n == null) return "—";
  const num = typeof n === "string" ? parseFloat(n) : n;
  return `₹${num.toLocaleString("en-IN")}`;
}

async function sendBookingConfirmationEmail(booking: typeof bookingsTable.$inferSelect) {
  const settings = await getSmtp();
  if (!settings?.smtpEnabled || !settings.smtpHost || !settings.smtpUser || !settings.smtpPass) return;

  const transporter = nodemailer.createTransport({
    host: settings.smtpHost,
    port: parseInt(settings.smtpPort || "587"),
    secure: parseInt(settings.smtpPort || "587") === 465,
    auth: { user: settings.smtpUser, pass: settings.smtpPass },
  });

  const adminEmail = settings.smtpFrom || settings.smtpUser;

  const row = (label: string, value: string) =>
    `<tr><td style="padding:8px 12px;color:#64748b;font-size:13px;width:140px;vertical-align:top">${label}</td><td style="padding:8px 12px;font-size:13px;font-weight:500">${value}</td></tr>`;

  const extrasHtml = booking.selectedExtras.length > 0
    ? booking.selectedExtras.map(e => `<li style="margin:2px 0">${e}</li>`).join("")
    : "<li style='color:#94a3b8'>None</li>";

  const html = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
      <div style="background:#0f172a;padding:24px 28px">
        <h2 style="color:#fff;margin:0;font-size:20px">🛥️ Booking Confirmed</h2>
        <p style="color:#94a3b8;margin:6px 0 0;font-size:13px">Booking #${booking.id} — ${booking.listingName}</p>
      </div>
      <div style="padding:24px 28px">
        <p style="margin:0 0 16px;color:#334155">Hi <strong>${booking.customerName}</strong>, your booking request has been received. Here are your details:</p>
        <table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:10px;overflow:hidden">
          ${row("Yacht / Cruise", booking.listingName)}
          ${booking.bookingDate ? row("Date", booking.bookingDate) : ""}
          ${booking.bookingTime ? row("Time Slot", booking.bookingTime) : ""}
          ${booking.guests ? row("Guests", String(booking.guests)) : ""}
          ${row("Base Price", fmt(booking.basePrice))}
          ${parseFloat(booking.extrasTotal) > 0 ? row("Extras Total", fmt(booking.extrasTotal)) : ""}
          ${booking.couponCode ? row("Coupon", booking.couponCode) : ""}
          ${parseFloat(booking.discountAmount) > 0 ? row("Discount", `- ${fmt(booking.discountAmount)}`) : ""}
          ${row("Total Price", fmt(booking.totalPrice))}
          ${row("Payment Type", booking.paymentType.toUpperCase())}
          ${row("Payment Mode", booking.paymentMode === "full" ? "Full Payment" : "Part Payment")}
          ${row("Amount Due", fmt(booking.amountDue))}
          ${row("Status", "⏳ Pending Confirmation")}
        </table>

        ${booking.selectedExtras.length > 0 ? `
        <div style="margin-top:16px">
          <p style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin:0 0 6px">Add-ons / Package</p>
          <ul style="margin:0;padding:0 0 0 18px;font-size:13px;color:#334155">${extrasHtml}</ul>
        </div>` : ""}

        ${booking.notes ? `
        <div style="margin-top:16px;padding:12px;background:#f1f5f9;border-radius:8px">
          <p style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin:0 0 4px">Note</p>
          <p style="margin:0;font-size:13px;color:#334155">${booking.notes}</p>
        </div>` : ""}

        <div style="margin-top:20px;padding:14px;background:#fefce8;border:1px solid #fde68a;border-radius:8px">
          <p style="margin:0;font-size:13px;color:#92400e">Our team will review your booking and confirm it shortly. You can track the status at <strong>My Bookings</strong> on our website.</p>
        </div>
      </div>
      <div style="background:#f8fafc;padding:14px 28px;border-top:1px solid #e2e8f0">
        <p style="margin:0;font-size:12px;color:#94a3b8">Goa Yacht World &bull; www.goayachtworld.com</p>
      </div>
    </div>`;

  const text = `Booking Confirmed — #${booking.id}
Yacht: ${booking.listingName}
Customer: ${booking.customerName} | ${booking.customerPhone}
Date: ${booking.bookingDate || "—"} | Time: ${booking.bookingTime || "—"}
Guests: ${booking.guests ?? "—"}
Base Price: ${fmt(booking.basePrice)} | Extras: ${fmt(booking.extrasTotal)}
Coupon: ${booking.couponCode || "—"} | Discount: ${fmt(booking.discountAmount)}
Total: ${fmt(booking.totalPrice)} | Amount Due: ${fmt(booking.amountDue)}
Payment: ${booking.paymentType} / ${booking.paymentMode}
Status: Pending Confirmation
${booking.selectedExtras.length > 0 ? `\nAdd-ons:\n${booking.selectedExtras.join("\n")}` : ""}
${booking.notes ? `\nNote: ${booking.notes}` : ""}`;

  const subject = `Booking Confirmed — ${booking.listingName} (#${booking.id})`;
  const recipients: string[] = [];

  if (booking.customerEmail) recipients.push(booking.customerEmail);

  // Always notify admin
  if (!recipients.includes(adminEmail)) recipients.push(adminEmail);

  await Promise.all(
    recipients.map(to =>
      transporter.sendMail({ from: adminEmail, to, subject, text, html }).catch(() => {})
    )
  );
}

// Public: create booking
router.post("/bookings", async (req, res) => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const data = parsed.data;

    // Apply coupon usage count increment
    if (data.couponCode) {
      const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.code, data.couponCode));
      if (coupon) {
        await db
          .update(couponsTable)
          .set({ usedCount: coupon.usedCount + 1 })
          .where(eq(couponsTable.id, coupon.id));
      }
    }

    // Create booking record
    const [booking] = await db
      .insert(bookingsTable)
      .values({
        ...data,
        basePrice: String(data.basePrice),
        extrasTotal: String(data.extrasTotal),
        discountAmount: String(data.discountAmount),
        totalPrice: String(data.totalPrice),
        amountDue: String(data.amountDue),
      })
      .returning();

    // Send confirmation email (non-blocking)
    sendBookingConfirmationEmail(booking).catch(() => {});

    res.status(201).json(booking);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed to create booking" });
  }
});

// Admin: list all bookings
router.get("/admin/bookings", requireAdmin, async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(bookingsTable)
      .orderBy(bookingsTable.createdAt);
    res.json(rows.reverse());
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

// Admin: update booking status
router.put("/admin/bookings/:id/status", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { status } = req.body as { status: string };
  try {
    const [row] = await db
      .update(bookingsTable)
      .set({ status })
      .where(eq(bookingsTable.id, id))
      .returning();
    res.json(row);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

// Admin: delete a cancelled booking
router.delete("/admin/bookings/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [existing] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, id));
    if (!existing) return res.status(404).json({ error: "Booking not found" });
    if (existing.status !== "cancelled") return res.status(400).json({ error: "Only cancelled bookings can be deleted" });
    await db.delete(bookingsTable).where(eq(bookingsTable.id, id));
    res.json({ success: true });
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

export default router;
