import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ChevronLeft, CheckCircle2, Loader2, Edit2, X, CalendarDays, Users, FileText, Clock, Ban, Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useUserAuth, UserProfile } from "@/hooks/use-user-auth";
import { useSEO } from "@/hooks/use-seo";

export default function MyBookingsPage() {
  useSEO({ title: "My Bookings — GYB Catalogue" });

  const [, navigate] = useLocation();
  const { token, user, loading: authLoading, setToken, setUser, logout } = useUserAuth();

  // Post-booking WhatsApp banner
  const [waUrl, setWaUrl] = useState<string | null>(() => {
    const url = sessionStorage.getItem("gyw_whatsapp_url") || null;
    if (url) sessionStorage.removeItem("gyw_whatsapp_url");
    return url;
  });

  // OTP flow state
  const [step, setStep] = useState<"email" | "otp" | "profile" | "ready">("email");
  const [email, setEmail] = useState(() => sessionStorage.getItem("gyw_claim_email") || "");
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Bookings state
  const [bookings, setBookings] = useState<any[]>([]);
  const [bkLoading, setBkLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [editListingSlots, setEditListingSlots] = useState<string[]>([]);
  const [editSlotsLoading, setEditSlotsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [savedBanner, setSavedBanner] = useState("");

  // Lock body scroll when modal is open
  useEffect(() => {
    if (editingId !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [editingId]);

  // Once authenticated, go to ready — but if booking was made with a different email, force re-auth
  useEffect(() => {
    if (!authLoading && token && user) {
      const claimEmail = sessionStorage.getItem("gyw_claim_email");
      if (claimEmail && claimEmail.toLowerCase() !== user.email.toLowerCase()) {
        logout();
        return;
      }
      if (!user.name || !user.phone) {
        // Don't override profile fields here — verifyOtp pre-fills them from the booking
        setStep("profile");
      } else {
        setStep("ready");
      }
    }
  }, [authLoading, token, user]);

  // Load bookings when ready
  useEffect(() => {
    if (step === "ready" && token) {
      setBkLoading(true);
      fetch("/api/user/bookings", { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(setBookings).catch(() => {}).finally(() => setBkLoading(false));
    }
  }, [step, token]);

  const sendOtp = async () => {
    if (!email.includes("@")) { setOtpError("Enter a valid email"); return; }
    setSending(true); setOtpError("");
    try {
      const r = await fetch("/api/auth/request-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await r.json();
      if (!r.ok) { setOtpError(data.error || "Failed to send"); return; }
      setOtpPreview(data.preview || null);
      setStep("otp");
    } catch { setOtpError("Network error"); }
    setSending(false);
  };

  const verifyOtp = async () => {
    if (otpCode.length !== 6) { setOtpError("Enter the 6-digit code"); return; }
    setVerifying(true); setOtpError("");
    try {
      const r = await fetch("/api/auth/verify-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otpCode }),
      });
      const data = await r.json();
      if (!r.ok) { setOtpError(data.error || "Invalid code"); setVerifying(false); return; }

      // Pre-fetch booking data BEFORE setting auth state so profile fields are ready
      // when the useEffect fires and sets step="profile"
      if (!data.user.name || !data.user.phone) {
        let prefillName = data.user.name || "";
        let prefillPhone = data.user.phone || "";
        try {
          const bkRes = await fetch("/api/user/bookings", {
            headers: { Authorization: `Bearer ${data.token}` },
          });
          if (bkRes.ok) {
            const bks = await bkRes.json();
            if (Array.isArray(bks) && bks.length > 0) {
              const latest = bks[bks.length - 1]; // most recent booking
              if (!prefillName && latest.customerName) prefillName = latest.customerName;
              if (!prefillPhone && latest.customerPhone) prefillPhone = latest.customerPhone;
            }
          }
        } catch {}
        setProfileName(prefillName);
        setProfilePhone(prefillPhone);
      }

      sessionStorage.removeItem("gyw_claim_email");
      setToken(data.token);
      setUser(data.user);
    } catch { setOtpError("Network error"); }
    setVerifying(false);
  };

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      const r = await fetch("/api/auth/profile", {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      const updated = await r.json();
      setUser(updated);
      setStep("ready");
    } catch {}
    setSavingProfile(false);
  };

  function genSlots(startTime: string, endTime: string, durationHours: number): string[] {
    if (!startTime || !endTime) return [];
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const startMins = sh * 60 + (sm || 0);
    let endMins = eh * 60 + (em || 0);
    if (endMins <= startMins) endMins += 24 * 60;
    const durMins = durationHours * 60;
    if (endMins <= startMins || durMins <= 0) return [];
    const fmt = (m: number) => {
      const h24 = Math.floor(m / 60) % 24;
      const mn = m % 60;
      const ap = h24 >= 12 ? "PM" : "AM";
      const h12 = h24 % 12 || 12;
      return `${h12}:${String(mn).padStart(2, "0")} ${ap}`;
    };
    const slots: string[] = [];
    for (let t = startMins; t + durMins <= endMins; t += 60)
      slots.push(`${fmt(t)} - ${fmt(t + durMins)}`);
    return slots;
  }

  function detectDuration(bookingTime: string): number {
    if (!bookingTime?.includes(" - ")) return 1;
    const parseAP = (t: string) => {
      const [time, ap] = t.trim().split(" ");
      const [h, m] = time.split(":").map(Number);
      let hrs = h % 12;
      if (ap === "PM") hrs += 12;
      return hrs * 60 + (m || 0);
    };
    const parts = bookingTime.split(" - ");
    const s = parseAP(parts[0]);
    let e = parseAP(parts[1]);
    if (e <= s) e += 24 * 60;
    return Math.max(1, Math.round((e - s) / 60));
  }

  const openEdit = async (bk: any) => {
    setEditingId(bk.id);
    setEditForm({ bookingDate: bk.bookingDate || "", bookingTime: bk.bookingTime || "", guests: bk.guests || "", notes: bk.notes || "" });
    setSaveMsg("");
    setEditListingSlots([]);
    if (bk.listingId) {
      setEditSlotsLoading(true);
      try {
        const r = await fetch(`/api/listings/${bk.listingId}`);
        if (r.ok) {
          const listing = await r.json();
          const slots = new Set<string>();
          const dur = detectDuration(bk.bookingTime || "");
          if (listing.hourlyEnabled && listing.hourlySlots?.length > 0)
            listing.hourlySlots.forEach((s: string) => slots.add(s));
          if (listing.slotsOnlineEnabled && listing.slotStartTime && listing.slotEndTime)
            genSlots(listing.slotStartTime, listing.slotEndTime, dur).forEach(s => slots.add(s));
          if (bk.bookingTime) slots.add(bk.bookingTime);
          setEditListingSlots(Array.from(slots));
        }
      } catch {}
      setEditSlotsLoading(false);
    }
  };

  const saveEdit = async () => {
    setSaving(true); setSaveMsg("");
    try {
      const r = await fetch(`/api/user/bookings/${editingId}`, {
        method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...editForm, guests: parseInt(editForm.guests) || undefined }),
      });
      const data = await r.json();
      if (!r.ok) { setSaveMsg(data.error || "Failed to save"); setSaving(false); return; }
      setBookings(bs => bs.map(b => b.id === editingId ? data : b));
      setEditingId(null);
      setSavedBanner("Booking updated successfully!");
      setTimeout(() => setSavedBanner(""), 4000);
    } catch { setSaveMsg("Network error"); }
    setSaving(false);
  };

  const statusColor = (s: string) => {
    if (s === "confirmed") return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
    if (s === "cancelled") return "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400";
    return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-500";
  };

  const statusIcon = (s: string) => {
    if (s === "confirmed") return <Check className="w-3 h-3" />;
    if (s === "cancelled") return <Ban className="w-3 h-3" />;
    return <Clock className="w-3 h-3" />;
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-lg mx-auto px-4 pt-6">
        <button onClick={() => navigate("/")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back to Fleet
        </button>

        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold">My Bookings</h1>
          {savedBanner && (
            <div className="mt-3 flex items-center gap-2 px-4 py-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 text-sm font-medium">
              <Check className="w-4 h-4 flex-shrink-0" />
              {savedBanner}
            </div>
          )}
        </div>

        {/* ── Post-booking success banner ── */}
        {waUrl && (
          <div className="mb-5 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-semibold text-sm">Booking Submitted!</p>
                  <p className="text-xs text-green-600 dark:text-green-500 mt-0.5">Verify your email below to track your booking status.</p>
                </div>
              </div>
              <button onClick={() => setWaUrl(null)} className="text-green-600 dark:text-green-500 hover:text-green-800 dark:hover:text-green-300 shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors"
            >
              <FaWhatsapp className="w-4 h-4" />
              Send Booking via WhatsApp
            </a>
          </div>
        )}

        {/* ── STEP: Email ── */}
        {step === "email" && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="text-center space-y-2 mb-2">
              <CalendarDays className="w-10 h-10 text-primary mx-auto" />
              <h2 className="font-bold text-lg">Track your booking</h2>
              <p className="text-sm text-muted-foreground">Enter the email you used while booking to see your status.</p>
            </div>
            <input
              type="email"
              value={email}
              onChange={e => { setEmail(e.target.value); setOtpError(""); }}
              onKeyDown={e => e.key === "Enter" && sendOtp()}
              placeholder="your@email.com"
              className="w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
            />
            {otpError && <p className="text-sm text-destructive">{otpError}</p>}
            <button onClick={sendOtp} disabled={sending}
              className="w-full h-11 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-50">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Send Verification Code
            </button>
          </div>
        )}

        {/* ── STEP: OTP ── */}
        {step === "otp" && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <button onClick={() => { setStep("email"); setOtpError(""); setOtpCode(""); }} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
              <ChevronLeft className="w-3 h-3" /> Change email
            </button>
            <div className="text-center space-y-1">
              <h2 className="font-bold text-lg">Enter your code</h2>
              <p className="text-sm text-muted-foreground">Sent to <span className="font-medium text-foreground">{email}</span></p>
            </div>

            {otpPreview && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-center">
                <p className="text-xs text-amber-700 dark:text-amber-400 mb-1">Email not configured — your code is:</p>
                <p className="text-3xl font-bold tracking-[0.3em] text-amber-800 dark:text-amber-300">{otpPreview}</p>
              </div>
            )}

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={e => { setOtpCode(e.target.value.replace(/\D/g, "")); setOtpError(""); }}
              onKeyDown={e => e.key === "Enter" && verifyOtp()}
              placeholder="6-digit code"
              className="w-full h-12 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-center text-2xl font-bold tracking-[0.4em]"
            />
            {otpError && <p className="text-sm text-destructive text-center">{otpError}</p>}
            <button onClick={verifyOtp} disabled={verifying || otpCode.length < 6}
              className="w-full h-11 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-50">
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Verify & Continue
            </button>
          </div>
        )}

        {/* ── STEP: Profile Setup ── */}
        {step === "profile" && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="text-center space-y-1 mb-2">
              <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
              <h2 className="font-bold text-lg">You're verified!</h2>
              <p className="text-sm text-muted-foreground">Complete your profile to continue.</p>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Your Name</label>
              <input
                value={profileName}
                onChange={e => setProfileName(e.target.value)}
                placeholder="Full name"
                className="w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 block">Phone Number</label>
              <input
                type="tel"
                value={profilePhone}
                onChange={e => setProfilePhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
              />
            </div>
            <button onClick={saveProfile} disabled={savingProfile}
              className="w-full h-11 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-50">
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Save & View Bookings
            </button>
            <button onClick={() => setStep("ready")} className="w-full text-sm text-muted-foreground hover:text-foreground py-1">
              Skip for now
            </button>
          </div>
        )}

        {/* ── STEP: Bookings List ── */}
        {step === "ready" && (
          <div className="space-y-4">
            {/* Profile strip */}
            {user && (
              <div className="bg-card border border-border rounded-2xl px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{user.name || "—"}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <button
                  onClick={() => { setProfileName(user.name || ""); setProfilePhone(user.phone || ""); setStep("profile"); }}
                  className="text-xs text-primary hover:underline"
                >
                  Edit profile
                </button>
              </div>
            )}

            {bkLoading ? (
              <div className="p-12 text-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto" /></div>
            ) : bookings.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-12 text-center text-muted-foreground">
                <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p>No bookings found for this email.</p>
                <p className="text-xs mt-1">Make sure you enter the email used during checkout.</p>
              </div>
            ) : (
              bookings.map(bk => (
                <div key={bk.id} className="bg-card border border-border rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="font-bold">{bk.listingName || "Booking"}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Booked on {new Date(bk.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${statusColor(bk.status)}`}>
                      {statusIcon(bk.status)} {bk.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Trip Date</p>
                      <p className="font-medium">
                        {bk.bookingDate
                          ? new Date(bk.bookingDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Time</p>
                      <p className="font-medium">{bk.bookingTime || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Guests</p>
                      <p className="font-medium">{bk.guests || "—"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Total</p>
                      <p className="font-bold text-primary">₹{parseFloat(bk.totalPrice).toLocaleString("en-IN")}</p>
                    </div>
                  </div>

                  {bk.status === "pending" && (
                    <button
                      onClick={() => openEdit(bk)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-semibold hover:bg-primary/20 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Modify Booking
                    </button>
                  )}

                  {bk.status === "confirmed" && (
                    <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Your booking is confirmed!
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingId !== null && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-sm p-5 space-y-4 overflow-hidden">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Modify Booking</h3>
              <button onClick={() => setEditingId(null)}><X className="w-4 h-4 text-muted-foreground" /></button>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5"><CalendarDays className="w-3 h-3" /> Date</label>
              <input
                type="date"
                value={editForm.bookingDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={e => setEditForm((p: any) => ({ ...p, bookingDate: e.target.value }))}
                className="w-full max-w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm appearance-none box-border"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5"><Clock className="w-3 h-3" /> Time Slot</label>
              {editSlotsLoading ? (
                <div className="w-full h-11 px-4 rounded-xl bg-secondary flex items-center">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              ) : editListingSlots.length > 0 ? (
                <select
                  value={editForm.bookingTime}
                  onChange={e => setEditForm((p: any) => ({ ...p, bookingTime: e.target.value }))}
                  className="w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                >
                  <option value="">— Select time slot —</option>
                  {editListingSlots.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="time"
                  step={1800}
                  value={editForm.bookingTime}
                  onChange={e => setEditForm((p: any) => ({ ...p, bookingTime: e.target.value }))}
                  className="w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                />
              )}
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5"><Users className="w-3 h-3" /> Guests</label>
              <input
                type="number" min={1}
                value={editForm.guests}
                onChange={e => setEditForm((p: any) => ({ ...p, guests: e.target.value }))}
                className="w-full h-11 px-4 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5 flex items-center gap-1.5"><FileText className="w-3 h-3" /> Note</label>
              <textarea
                value={editForm.notes}
                onChange={e => setEditForm((p: any) => ({ ...p, notes: e.target.value }))}
                rows={2}
                className="w-full px-4 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
              />
            </div>

            {saveMsg && <p className="text-sm text-center text-destructive">{saveMsg}</p>}

            <button onClick={saveEdit} disabled={saving}
              className="w-full h-11 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
