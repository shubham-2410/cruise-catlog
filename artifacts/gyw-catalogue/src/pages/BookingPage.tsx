import { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { useLocation } from "wouter";
import { ChevronLeft, Tag, CheckCircle2, CreditCard, Smartphone, Banknote, Loader2, X, Users } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

interface Coupon {
  id: number;
  code: string;
  serviceName?: string;
  discountType: string;
  discountValue: string;
  minPax: number;
  expiryDate?: string;
}
interface PaymentSettings {
  onlinePaymentEnabled: boolean;
  upiEnabled: boolean;
  cardEnabled: boolean;
  cashEnabled: boolean;
  partPaymentEnabled: boolean;
  partPaymentType: string;
  partPaymentValue: string;
  inquiryWhatsapp?: string | null;
  timeSlots?: string | null;
}

export default function BookingPage() {
  const { cart, grandTotal, extrasTotal, clearCart } = useCart();
  const [, navigate] = useLocation();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [paymentType, setPaymentType] = useState<"upi" | "card" | "cash">("upi");
  const [paymentMode, setPaymentMode] = useState<"full" | "part">("full");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [visibleCoupons, setVisibleCoupons] = useState<Coupon[]>([]);
  const [paySettings, setPaySettings] = useState<PaymentSettings | null>(null);
  const [bookingDate, setBookingDate] = useState(cart?.date || "");
  const [tripTime, setTripTime] = useState("");
  const [guestCount, setGuestCount] = useState<string>(cart?.guests ? String(cart.guests) : "");
  const [guestError, setGuestError] = useState("");
  const [maxGuests, setMaxGuests] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/coupons").then(r => r.json()).then(setVisibleCoupons).catch(() => {});
    fetch("/api/payment-settings").then(r => r.json()).then(setPaySettings).catch(() => {});
    if (cart?.listingId) {
      fetch(`/api/listings/${cart.listingId}`)
        .then(r => r.json())
        .then(l => { if (l?.guestCapacity) setMaxGuests(l.guestCapacity); })
        .catch(() => {});
    }
  }, []);

  if (!cart) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <p className="text-muted-foreground">No booking in progress.</p>
        <button onClick={() => navigate("/")} className="text-primary underline">Browse Fleet</button>
      </div>
    );
  }

  const fmt = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  const computeDiscount = () => {
    if (!appliedCoupon) return 0;
    const v = parseFloat(appliedCoupon.discountValue);
    if (appliedCoupon.discountType === "percent") return Math.round(grandTotal * v / 100);
    return Math.min(v, grandTotal);
  };

  const discount = computeDiscount();
  const finalTotal = Math.max(0, grandTotal - discount);

  const partAmount = (() => {
    if (!paySettings?.partPaymentEnabled || paymentMode !== "part") return finalTotal;
    const v = parseFloat(paySettings.partPaymentValue || "30");
    if (paySettings.partPaymentType === "percent") return Math.round(finalTotal * v / 100);
    return Math.min(v, finalTotal);
  })();

  const amountDue = paymentMode === "part" ? partAmount : finalTotal;

  const applyCoupon = async (code: string) => {
    setCouponError("");
    setCouponLoading(true);
    try {
      const r = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, guests: parseInt(guestCount) || cart.guests || undefined }),
      });
      const data = await r.json();
      if (!r.ok) { setCouponError(data.error || "Invalid coupon"); setAppliedCoupon(null); }
      else { setAppliedCoupon(data.coupon); setCouponInput(data.coupon.code); }
    } catch { setCouponError("Could not validate coupon"); }
    setCouponLoading(false);
  };

  const handleSubmit = async () => {
    if (!name.trim() || !phone.trim()) { setError("Name and phone are required."); return; }
    if (bookingDate) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const selected = new Date(bookingDate);
      if (selected < today) { setError("Booking date cannot be in the past."); return; }
    }
    const guests = parseInt(guestCount) || 0;
    if (maxGuests !== null && guests > maxGuests) {
      setGuestError(`Maximum capacity is ${maxGuests} guests`);
      return;
    }
    setError("");
    setGuestError("");

    // Build WhatsApp URL synchronously (before async) so popup blocker doesn't block it
    const waPhone = (paySettings?.inquiryWhatsapp || cart.whatsappNumber || "").replace(/\D/g, "");
    let waUrl = "";
    if (waPhone) {
      const extrasText = cart.selectedExtras.length
        ? `\n\nAdd-ons:\n${cart.selectedExtras.map(e => `• ${e.icon || ""} ${e.name}${e.price ? " — ₹" + e.price : ""}`).join("\n")}`
        : "";
      const msg = `Hi! *Booking Request*\n\nYacht: ${cart.listingName}\nDate: ${bookingDate || "TBD"}${tripTime ? `\nStart Time: ${tripTime}` : ""}\nGuests: ${guests || "TBD"}\n\nCustomer: ${name}\nPhone: ${phone}${email ? `\nEmail: ${email}` : ""}${extrasText}\n\nSubtotal: ${fmt(grandTotal)}${discount > 0 ? `\nDiscount (${appliedCoupon?.code}): -${fmt(discount)}` : ""}\n*Total: ${fmt(finalTotal)}*\nPaying: ${fmt(amountDue)} via ${paymentType}`;
      waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
    }

    setSubmitting(true);
    try {
      const body = {
        listingId: cart.listingId,
        listingName: cart.listingName,
        customerName: name,
        customerPhone: phone,
        customerEmail: email || null,
        bookingDate: bookingDate || null,
        bookingTime: tripTime || null,
        guests: guests || null,
        basePrice: cart.sellingPrice,
        selectedExtras: cart.selectedExtras.map(e => e.raw),
        extrasTotal,
        couponCode: appliedCoupon?.code || null,
        discountAmount: discount,
        totalPrice: finalTotal,
        paymentType,
        paymentMode,
        amountDue,
        notes: `Payment: ${paymentType} — ${paymentMode === "part" ? `Part payment ₹${amountDue.toLocaleString("en-IN")}` : "Full payment"}`,
        whatsappSent: false,
      };

      const r = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error("Booking failed");

      setWhatsappUrl(waUrl);
      setSuccess(true);
      clearCart();
      if (email) sessionStorage.setItem("gyw_claim_email", email);
    } catch (e) {
      setError("Something went wrong. Please try again.");
    }
    setSubmitting(false);
  };

  if (success) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-8 text-center">
        <CheckCircle2 className="w-20 h-20 text-green-500" />
        <h2 className="text-2xl font-display font-bold">Booking Submitted!</h2>
        <p className="text-muted-foreground max-w-sm">Your booking request has been received. We'll confirm shortly.</p>
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full max-w-xs flex items-center justify-center gap-2 py-3.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition-colors shadow-md"
          >
            <FaWhatsapp className="w-5 h-5" />
            Send Booking via WhatsApp
          </a>
        )}
        <button
          onClick={() => navigate("/my-bookings")}
          className="w-full max-w-xs flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors"
        >
          Track My Booking
        </button>
        <button onClick={() => navigate("/")} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          Back to Fleet
        </button>
      </div>
    );
  }

  const onlineEnabled = !paySettings || paySettings.onlinePaymentEnabled;

  return (
    <div className="min-h-screen bg-background pb-32">
      <div className="max-w-lg mx-auto px-4 pt-6">
        <button onClick={() => navigate("/cart")} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back to Cart
        </button>
        <h1 className="text-2xl font-display font-bold mb-6">Complete Booking</h1>

        {/* Order Summary */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Booking Summary</p>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span>{cart.listingName}</span><span className="font-medium">{fmt(cart.sellingPrice)}</span></div>
            {extrasTotal > 0 && <div className="flex justify-between text-amber-600"><span>Add-ons</span><span>+{fmt(extrasTotal)}</span></div>}
            {discount > 0 && <div className="flex justify-between text-green-600"><span>Discount ({appliedCoupon?.code})</span><span>-{fmt(discount)}</span></div>}
            <div className="border-t border-border pt-2 flex justify-between font-bold text-base"><span>Total</span><span className="text-primary">{fmt(finalTotal)}</span></div>
          </div>
        </div>

        {/* Trip Details */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Trip Details</p>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base pointer-events-none select-none">📅</span>
            <input
              type="date"
              value={bookingDate}
              min={new Date().toISOString().split("T")[0]}
              onChange={e => setBookingDate(e.target.value)}
              className="w-full h-11 pl-9 pr-3 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm appearance-none"
            />
          </div>
          {(() => {
            const slots: string[] = (() => { try { return JSON.parse(paySettings?.timeSlots || "[]"); } catch { return []; } })();
            const isOneHour = cart?.duration === "1h";
            if (isOneHour && slots.length > 0) {
              return (
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base pointer-events-none select-none">⏰</span>
                  <select
                    value={tripTime}
                    onChange={e => setTripTime(e.target.value)}
                    className="w-full h-11 pl-9 pr-3 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm appearance-none"
                  >
                    <option value="">Select trip start time</option>
                    {slots.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              );
            }
            return (
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base pointer-events-none select-none">⏰</span>
                <input
                  type="time"
                  value={tripTime}
                  onChange={e => setTripTime(e.target.value)}
                  className="w-full h-11 pl-9 pr-3 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm appearance-none"
                />
                {!tripTime && (
                  <span className="absolute left-9 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none select-none">
                    Trip start time
                  </span>
                )}
              </div>
            );
          })()}
          <div>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="number"
                min={1}
                max={maxGuests ?? undefined}
                value={guestCount}
                onChange={e => {
                  setGuestCount(e.target.value);
                  const n = parseInt(e.target.value);
                  if (maxGuests && n > maxGuests) setGuestError(`Maximum capacity is ${maxGuests} guests`);
                  else setGuestError("");
                }}
                placeholder={maxGuests ? `Number of guests (max ${maxGuests})` : "Number of guests"}
                className={`w-full h-11 pl-9 pr-3 rounded-xl bg-secondary border focus:ring-2 focus:ring-primary outline-none text-sm ${guestError ? "border-destructive" : "border-transparent"}`}
              />
            </div>
            {guestError && <p className="text-xs text-destructive mt-1 flex items-center gap-1">⚠ {guestError}</p>}
          </div>
        </div>

        {/* Customer Details */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Your Details</p>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Full Name *" className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm" />
          <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone Number *" type="tel" className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm" />
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email (optional)" type="email" className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm" />
        </div>

        {/* Coupon */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Coupon / Referral Code</p>
          <div className="flex gap-2">
            <input value={couponInput} onChange={e => { setCouponInput(e.target.value.toUpperCase()); setCouponError(""); }}
              placeholder="Enter code"
              className="flex-1 px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-mono tracking-widest"
            />
            {appliedCoupon ? (
              <button onClick={() => { setAppliedCoupon(null); setCouponInput(""); }} className="px-3 py-2.5 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors">
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={() => applyCoupon(couponInput)} disabled={!couponInput || couponLoading}
                className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50">
                {couponLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
              </button>
            )}
          </div>
          {appliedCoupon && <p className="text-xs text-green-600 mt-2 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {appliedCoupon.discountType === "percent" ? `${appliedCoupon.discountValue}% off` : `₹${appliedCoupon.discountValue} off`} applied!</p>}
          {couponError && <p className="text-xs text-destructive mt-2">{couponError}</p>}

          {visibleCoupons.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground mb-2">Available offers:</p>
              <div className="flex flex-wrap gap-2">
                {visibleCoupons.map(c => (
                  <button key={c.id} onClick={() => applyCoupon(c.code)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-medium transition-colors ${appliedCoupon?.code === c.code ? 'bg-green-100 border-green-400 text-green-700 dark:bg-green-900/30' : 'border-dashed border-primary/50 text-primary hover:bg-primary/5'}`}>
                    <Tag className="w-3 h-3" />{c.code}
                    <span className="text-muted-foreground font-normal">
                      {c.discountType === "percent" ? ` — ${c.discountValue}% off` : ` — ₹${c.discountValue} off`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Payment Type */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Payment Method</p>
          <div className="grid grid-cols-3 gap-2">
            {onlineEnabled && (!paySettings || paySettings.upiEnabled) && (
              <button type="button" onClick={() => setPaymentType("upi")}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${paymentType === "upi" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                <Smartphone className="w-5 h-5" />
                <span className="text-xs font-medium">UPI / QR</span>
                <span className="text-[10px] text-muted-foreground">GPay · Paytm · PhonePe</span>
              </button>
            )}
            {onlineEnabled && (!paySettings || paySettings.cardEnabled) && (
              <button type="button" onClick={() => setPaymentType("card")}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${paymentType === "card" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                <CreditCard className="w-5 h-5" />
                <span className="text-xs font-medium">Card</span>
                <span className="text-[10px] text-muted-foreground">Debit / Credit</span>
              </button>
            )}
            {(!paySettings || paySettings.cashEnabled) && (
              <button type="button" onClick={() => setPaymentType("cash")}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${paymentType === "cash" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                <Banknote className="w-5 h-5" />
                <span className="text-xs font-medium">Cash</span>
                <span className="text-[10px] text-muted-foreground">On approval</span>
              </button>
            )}
          </div>
          {paymentType === "cash" && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2">
              Cash bookings are confirmed after admin approval. You'll receive confirmation via WhatsApp.
            </p>
          )}
        </div>

        {/* Full / Part Payment */}
        {paySettings?.partPaymentEnabled && (
          <div className="bg-card border border-border rounded-2xl p-4 mb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Payment Amount</p>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setPaymentMode("full")}
                className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${paymentMode === "full" ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/40"}`}>
                Full {fmt(finalTotal)}
              </button>
              <button onClick={() => setPaymentMode("part")}
                className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${paymentMode === "part" ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/40"}`}>
                Part {fmt(partAmount)}
                {paySettings.partPaymentType === "percent" && <span className="block text-[10px] text-muted-foreground">{paySettings.partPaymentValue}% now</span>}
              </button>
            </div>
          </div>
        )}

        {/* UPI QR */}
        {paymentType === "upi" && cart.paymentQrUrl && (
          <div className="bg-card border border-border rounded-2xl p-4 mb-4 text-center">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Scan to Pay {fmt(amountDue)}</p>
            <img src={cart.paymentQrUrl} alt="Payment QR" className="w-48 h-48 mx-auto rounded-xl object-contain border border-border" />
            <p className="text-xs text-muted-foreground mt-2">Scan with GPay, Paytm, PhonePe, or any UPI app</p>
          </div>
        )}

        {paymentType === "upi" && cart.paymentLink && (
          <a href={cart.paymentLink} target="_blank" rel="noreferrer"
            className="block w-full text-center py-3 bg-green-600 text-white rounded-xl font-semibold mb-4 hover:bg-green-700 transition-colors">
            Pay {fmt(amountDue)} via UPI Link
          </a>
        )}

        {error && <p className="text-sm text-destructive text-center mb-3">{error}</p>}

        <button onClick={handleSubmit} disabled={submitting}
          className="w-full flex items-center justify-center gap-2 py-4 bg-primary text-primary-foreground rounded-xl font-bold text-base hover:bg-primary/90 transition-colors shadow-lg disabled:opacity-60">
          {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <FaWhatsapp className="w-5 h-5" />}
          {submitting ? "Processing..." : `Confirm Booking — ${fmt(amountDue)}`}
        </button>
        <p className="text-xs text-muted-foreground text-center mt-3">By booking you agree to our cancellation policy. Confirmation via WhatsApp.</p>
      </div>
    </div>
  );
}
