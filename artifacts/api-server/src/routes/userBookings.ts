import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "./auth";
import { z } from "zod";

const router = Router();

// GET /api/user/bookings — all bookings matching the user's email
router.get("/user/bookings", requireUser, async (req: any, res) => {
  try {
    const rows = await db
      .select()
      .from(bookingsTable)
      .where(eq(bookingsTable.customerEmail, req.user.email))
      .orderBy(bookingsTable.createdAt);
    res.json(rows.reverse());
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

const updateSchema = z.object({
  bookingDate: z.string().optional(),
  bookingTime: z.string().nullable().optional(),
  guests: z.number().int().min(1).optional(),
  notes: z.string().optional(),
});

// PUT /api/user/bookings/:id — update a pending booking
router.put("/user/bookings/:id", requireUser, async (req: any, res) => {
  const id = parseInt(req.params.id);
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const [existing] = await db
      .select()
      .from(bookingsTable)
      .where(and(eq(bookingsTable.id, id), eq(bookingsTable.customerEmail, req.user.email)));

    if (!existing) return res.status(404).json({ error: "Booking not found" });
    if (existing.status !== "pending") return res.status(400).json({ error: "Only pending bookings can be modified" });

    const [updated] = await db
      .update(bookingsTable)
      .set(parsed.data)
      .where(eq(bookingsTable.id, id))
      .returning();

    res.json(updated);
  } catch (e) {
    req.log.error(e);
    res.status(500).json({ error: "Failed" });
  }
});

export default router;
