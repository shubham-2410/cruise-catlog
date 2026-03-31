import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable, couponsTable, inquiriesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "./listings";
import { z } from "zod";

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

    // Auto-create inquiry record
    const extrasNames = data.selectedExtras.map(raw => {
      try { const p = JSON.parse(raw); return p.name || raw; } catch { return raw; }
    });

    await db.insert(inquiriesTable).values({
      name: data.customerName,
      phone: data.customerPhone,
      dateOfBooking: data.bookingDate || "",
      numberOfPeople: data.guests || null,
      extraNote: [
        `🚢 Yacht: ${data.listingName}`,
        extrasNames.length ? `🎁 Add-ons: ${extrasNames.join(", ")}` : "",
        data.extrasTotal && parseFloat(String(data.extrasTotal)) > 0 ? `➕ Extras Total: ₹${parseFloat(String(data.extrasTotal)).toLocaleString("en-IN")}` : "",
        `💰 Grand Total: ₹${parseFloat(String(data.totalPrice)).toLocaleString("en-IN")}`,
        data.discountAmount && parseFloat(String(data.discountAmount)) > 0 ? `🏷️ Discount${data.couponCode ? ` (${data.couponCode})` : ""}: -₹${parseFloat(String(data.discountAmount)).toLocaleString("en-IN")}` : "",
        data.paymentType ? `💳 Payment: ${data.paymentType.toUpperCase()} · ${data.paymentMode === "part" ? `Part — ₹${parseFloat(String(data.amountDue)).toLocaleString("en-IN")} due now` : "Full payment"}` : "",
      ].filter(Boolean).join("\n"),
      status: "new",
    });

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
