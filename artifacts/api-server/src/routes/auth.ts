import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, otpCodesTable, userSessionsTable, paymentSettingsTable } from "@workspace/db/schema";
import { eq, and, gt } from "drizzle-orm";
import crypto from "crypto";
import nodemailer from "nodemailer";

const router = Router();

// ── helpers ────────────────────────────────────────────────────────────────

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

async function getSmtpSettings() {
  const [row] = await db.select().from(paymentSettingsTable).limit(1);
  if (!row?.smtpEnabled || !row.smtpHost || !row.smtpUser || !row.smtpPass) return null;
  return row;
}

async function sendOtpEmail(to: string, otp: string, smtpRow: any) {
  const transporter = nodemailer.createTransport({
    host: smtpRow.smtpHost,
    port: parseInt(smtpRow.smtpPort || "587"),
    secure: parseInt(smtpRow.smtpPort || "587") === 465,
    auth: { user: smtpRow.smtpUser, pass: smtpRow.smtpPass },
  });
  await transporter.sendMail({
    from: smtpRow.smtpFrom || smtpRow.smtpUser,
    to,
    subject: "Your GYB Catalogue OTP",
    text: `Your one-time password is: ${otp}\n\nThis code expires in 10 minutes.`,
    html: `<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px">
      <h2 style="color:#0f172a">GYB Catalogue</h2>
      <p>Your one-time verification code is:</p>
      <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#2563eb;padding:16px 0">${otp}</div>
      <p style="color:#64748b;font-size:13px">This code expires in 10 minutes. If you didn't request this, you can ignore this email.</p>
    </div>`,
  });
}

// Middleware: require user auth
export async function requireUser(req: any, res: any, next: any) {
  const header = req.headers["authorization"] as string | undefined;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Unauthorized" });
  const token = header.slice(7);
  try {
    const [session] = await db
      .select()
      .from(userSessionsTable)
      .where(and(eq(userSessionsTable.token, token), gt(userSessionsTable.expiresAt, new Date())));
    if (!session) return res.status(401).json({ error: "Session expired" });
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, session.userId));
    if (!user) return res.status(401).json({ error: "User not found" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}

// ── routes ─────────────────────────────────────────────────────────────────

// POST /api/auth/request-otp
router.post("/auth/request-otp", async (req, res) => {
  const { email } = req.body as { email: string };
  if (!email || !email.includes("@")) return res.status(400).json({ error: "Valid email required" });

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Invalidate old OTPs for this email
  await db
    .update(otpCodesTable)
    .set({ used: true })
    .where(eq(otpCodesTable.email, email.toLowerCase()));

  await db.insert(otpCodesTable).values({ email: email.toLowerCase(), code: otp, expiresAt });

  const smtp = await getSmtpSettings();
  if (smtp) {
    try {
      await sendOtpEmail(email, otp, smtp);
      return res.json({ sent: true });
    } catch (e) {
      req.log.error(e, "SMTP send failed");
      // Fall through to preview mode
    }
  }

  // No SMTP or send failed — return OTP preview for screen display
  return res.json({ sent: false, preview: otp });
});

// POST /api/auth/verify-otp
router.post("/auth/verify-otp", async (req, res) => {
  const { email, code } = req.body as { email: string; code: string };
  if (!email || !code) return res.status(400).json({ error: "Email and code required" });

  const [otpRow] = await db
    .select()
    .from(otpCodesTable)
    .where(
      and(
        eq(otpCodesTable.email, email.toLowerCase()),
        eq(otpCodesTable.code, code.trim()),
        eq(otpCodesTable.used, false),
        gt(otpCodesTable.expiresAt, new Date()),
      ),
    );

  if (!otpRow) return res.status(400).json({ error: "Invalid or expired code" });

  // Mark OTP used
  await db.update(otpCodesTable).set({ used: true }).where(eq(otpCodesTable.id, otpRow.id));

  // Find or create user
  let [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase()));
  if (!user) {
    [user] = await db.insert(usersTable).values({ email: email.toLowerCase() }).returning();
  }

  // Create session (30 days)
  const token = generateToken();
  const sessionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db.insert(userSessionsTable).values({ userId: user.id, token, expiresAt: sessionExpiry });

  return res.json({ token, user });
});

// GET /api/auth/me
router.get("/auth/me", requireUser, (req: any, res) => {
  res.json(req.user);
});

// PUT /api/auth/profile
router.put("/auth/profile", requireUser, async (req: any, res) => {
  const { name, phone } = req.body as { name?: string; phone?: string };
  const [updated] = await db
    .update(usersTable)
    .set({ name: name ?? req.user.name, phone: phone ?? req.user.phone })
    .where(eq(usersTable.id, req.user.id))
    .returning();
  res.json(updated);
});

export default router;
