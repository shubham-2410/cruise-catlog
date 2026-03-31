import { useCart, type CartExtra } from "@/context/CartContext";
import { useLocation } from "wouter";
import { ShoppingCart, Trash2, ArrowRight, CheckCircle2, ChevronLeft, Plus, Sparkles, Users } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useState, useEffect, useRef } from "react";

function ExtrasCarousel({ extras, selectedNames, onAdd }: {
  extras: CartExtra[];
  selectedNames: Set<string>;
  onAdd: (e: CartExtra) => void;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const isPaused = useRef(false);
  const animRef = useRef<number>();
  const posRef = useRef(0);
  const dragStartX = useRef(0);
  const isDragging = useRef(false);
  const dragDist = useRef(0);

  const items = extras.length > 0 ? [...extras, ...extras] : [];

  useEffect(() => {
    const track = trackRef.current;
    if (!track || extras.length === 0) return;

    const speed = 0.4;

    const tick = () => {
      if (!isPaused.current && track) {
        posRef.current += speed;
        const half = track.scrollWidth / 2;
        if (posRef.current >= half) posRef.current = 0;
        track.style.transform = `translateX(-${posRef.current}px)`;
      }
      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [extras.length]);

  const clampPos = (p: number) => {
    const track = trackRef.current;
    if (!track) return p;
    const half = track.scrollWidth / 2;
    let n = p % half;
    if (n < 0) n += half;
    return n;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    isDragging.current = true;
    dragDist.current = 0;
    dragStartX.current = e.clientX;
    isPaused.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return;
    const delta = dragStartX.current - e.clientX;
    dragDist.current += Math.abs(delta);
    dragStartX.current = e.clientX;
    posRef.current = clampPos(posRef.current + delta);
    if (trackRef.current) trackRef.current.style.transform = `translateX(-${posRef.current}px)`;
  };

  const onPointerUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    setTimeout(() => { isPaused.current = false; }, 300);
  };

  if (items.length === 0) return null;

  return (
    <div
      ref={outerRef}
      className="overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div ref={trackRef} className="flex gap-3 w-max will-change-transform">
      {items.map((extra, i) => {
        const isAdded = selectedNames.has(extra.name);
        return (
          <div
            key={`${extra.name}-${i}`}
            onClick={() => { if (!isAdded && dragDist.current < 8) onAdd(extra); }}
            className={`flex-shrink-0 w-32 bg-secondary rounded-2xl p-3 flex flex-col items-center gap-1.5 text-center transition-all ${!isAdded ? "cursor-pointer hover:bg-secondary/70 active:scale-95" : ""}`}
          >
            {extra.icon
              ? <span className="text-3xl leading-none">{extra.icon}</span>
              : <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center"><Plus className="w-4 h-4 text-primary" /></div>
            }
            <p className="font-semibold text-xs leading-tight line-clamp-2 flex-1">{extra.name}</p>
            {extra.price && <p className="text-xs font-bold text-amber-600 dark:text-amber-400">₹{extra.price}</p>}
            <div
              className={`w-full mt-1 py-1.5 rounded-xl text-xs font-semibold text-center pointer-events-none ${
                isAdded
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              {isAdded ? "✓ Added" : "+ Add"}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

function parseExtra(raw: string): CartExtra {
  try {
    const p = JSON.parse(raw);
    if (p && typeof p === "object") return { icon: p.icon ?? "", name: p.name ?? "", price: p.price ?? "", description: p.description ?? "", raw };
  } catch {}
  return { icon: "", name: raw, price: "", description: "", raw };
}

export default function CartPage() {
  const { cart, updateCart, toggleExtra, clearCart, extrasTotal, grandTotal } = useCart();
  const [, navigate] = useLocation();
  const [sending, setSending] = useState(false);
  const [suggestedExtras, setSuggestedExtras] = useState<CartExtra[]>([]);
  const [inquiryWhatsapp, setInquiryWhatsapp] = useState("");

  useEffect(() => {
    fetch("/api/payment-settings")
      .then(r => r.json())
      .then(s => { if (s?.inquiryWhatsapp) setInquiryWhatsapp(s.inquiryWhatsapp); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!cart) return;
    (async () => {
      try {
        const res = await fetch(`/api/listings/${cart.listingId}`);
        const listing = await res.json();
        const linked: any[] = listing?.linkedExtraChargeables ?? [];
        setSuggestedExtras(
          linked.map((e: any): CartExtra => ({
            icon: e.icon ?? "",
            name: e.name,
            price: e.price ? String(e.price) : "",
            description: e.description ?? "",
            raw: JSON.stringify(e),
          }))
        );
      } catch {}
    })();
  }, [cart?.listingId]);

  if (!cart) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-8">
        <ShoppingCart className="w-16 h-16 text-muted-foreground opacity-30" />
        <h2 className="text-xl font-semibold text-muted-foreground">Your cart is empty</h2>
        <button onClick={() => navigate("/")} className="px-6 py-2 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors">
          Browse Fleet
        </button>
      </div>
    );
  }

  const fmt = (n: number) => n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  const handleWhatsApp = async () => {
    // Build URL & open BEFORE async calls so popup blocker doesn't suppress it
    const extrasText = cart.selectedExtras.length
      ? `\n\nAdd-ons:\n${cart.selectedExtras.map(e => `• ${e.icon} ${e.name}${e.price ? " — ₹" + e.price : ""}`).join("\n")}`
      : "";
    const discount = cart.offerPrice && cart.offerPrice > cart.sellingPrice
      ? `\nOffer Price: ₹${cart.sellingPrice.toLocaleString("en-IN")} (was ₹${cart.offerPrice.toLocaleString("en-IN")})`
      : `\nPrice: ₹${cart.sellingPrice.toLocaleString("en-IN")}`;
    const msg = `Hi! I'd like to book the *${cart.listingName}*.${discount}${extrasText}${cart.selectedExtras.length ? `\n\nTotal (incl. add-ons): ₹${grandTotal.toLocaleString("en-IN")}` : ""}\n\nDate: ${cart.date || "TBD"}\nGuests: ${cart.guests || "TBD"}`;
    const phone = (inquiryWhatsapp || cart.whatsappNumber || "").replace(/\D/g, "");
    if (phone) window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");

    setSending(true);
    try {
      await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "WhatsApp Cart Inquiry",
          phone: phone || "N/A",
          dateOfBooking: cart.date || "",
          numberOfPeople: cart.guests || null,
          extraNote: msg,
        }),
      });
    } catch {}
    setSending(false);
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      <div className="max-w-lg mx-auto px-4 pt-6">
        <button onClick={() => navigate(`/listing/${cart.listingId}`)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>

        <h1 className="text-2xl font-display font-bold mb-6">Your Cart</h1>

        {/* Yacht Card */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Yacht</p>
              <h2 className="font-semibold text-lg leading-tight">{cart.listingName}</h2>
              {cart.date && <p className="text-sm text-muted-foreground mt-1">📅 {cart.date}</p>}
              <div className="flex items-center gap-2 mt-1">
                <Users className="w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={cart.guests || ""}
                  placeholder="Add guests"
                  onChange={e => {
                    const v = parseInt(e.target.value);
                    updateCart({ guests: isNaN(v) || v < 1 ? 0 : v });
                  }}
                  className="w-20 text-sm px-2 py-0.5 rounded-lg border border-border bg-background focus:ring-1 focus:ring-primary outline-none"
                />
                <span className="text-sm text-muted-foreground">guests</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              {cart.offerPrice && cart.offerPrice > cart.sellingPrice && (
                <p className="text-xs text-muted-foreground line-through">{fmt(cart.offerPrice)}</p>
              )}
              <p className="text-lg font-bold text-primary">{fmt(cart.sellingPrice)}</p>
            </div>
          </div>
        </div>

        {/* Extra Add-ons */}
        {cart.selectedExtras.length > 0 && (
          <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-2xl p-4 mb-4">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-3">Selected Add-ons</p>
            <ul className="space-y-2">
              {cart.selectedExtras.map(e => (
                <li key={e.name} className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <span className="flex-1 text-sm">
                    {e.icon && <span className="mr-1">{e.icon}</span>}
                    {e.name}
                  </span>
                  <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">{e.price ? `₹${e.price}` : ""}</span>
                  <button onClick={() => toggleExtra(e)} className="text-destructive hover:text-destructive/80 p-0.5">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Price Breakdown */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-6">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Price Breakdown</p>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Yacht booking</span>
              <span className="font-medium">{fmt(cart.sellingPrice)}</span>
            </div>
            {extrasTotal > 0 && (
              <div className="flex justify-between text-sm">
                <span>Add-ons ({cart.selectedExtras.length})</span>
                <span className="font-medium text-amber-600">+{fmt(extrasTotal)}</span>
              </div>
            )}
            <div className="border-t border-border pt-2 flex justify-between font-bold text-base">
              <span>Total</span>
              <span className="text-primary">{fmt(grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 mb-6">
          <button
            onClick={() => navigate("/booking")}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors shadow-md"
          >
            Proceed to Booking <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={handleWhatsApp}
            disabled={sending}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition-colors"
          >
            <FaWhatsapp className="w-4 h-4" />
            {sending ? "Sending..." : "Send Enquiry via WhatsApp"}
          </button>
          <button onClick={clearCart} className="text-sm text-muted-foreground hover:text-destructive transition-colors text-center py-2">
            Clear cart
          </button>
        </div>

        {/* Suggested Add-ons Carousel */}
        {suggestedExtras.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-4 overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <p className="text-sm font-semibold text-foreground">Enhance your experience</p>
            </div>
            <ExtrasCarousel
              extras={suggestedExtras}
              selectedNames={new Set(cart.selectedExtras.map(e => e.name))}
              onAdd={toggleExtra}
            />
          </div>
        )}
      </div>
    </div>
  );
}
