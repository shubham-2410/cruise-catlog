import { useCart, type CartExtra } from "@/context/CartContext";
import { useLocation } from "wouter";
import { ShoppingCart, Trash2, ArrowRight, CheckCircle2, MessageCircle, ChevronLeft, Plus, Sparkles } from "lucide-react";
import { useState, useEffect } from "react";

function parseExtra(raw: string): CartExtra {
  try {
    const p = JSON.parse(raw);
    if (p && typeof p === "object") return { icon: p.icon ?? "", name: p.name ?? "", price: p.price ?? "", description: p.description ?? "", raw };
  } catch {}
  return { icon: "", name: raw, price: "", description: "", raw };
}

export default function CartPage() {
  const { cart, toggleExtra, clearCart, extrasTotal, grandTotal } = useCart();
  const [, navigate] = useLocation();
  const [sending, setSending] = useState(false);
  const [suggestedExtras, setSuggestedExtras] = useState<CartExtra[]>([]);

  useEffect(() => {
    if (!cart) return;
    (async () => {
      try {
        const [listingRes, extrasRes] = await Promise.all([
          fetch(`/api/listings/${cart.listingId}`),
          fetch("/api/extra-chargeables"),
        ]);
        const listing = await listingRes.json();
        const allExtras: any[] = await extrasRes.json();
        const linkedIds: number[] = listing?.linkedExtraChargeableIds ?? [];
        const linked = linkedIds.length > 0
          ? allExtras.filter((e: any) => linkedIds.includes(e.id))
          : allExtras;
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
    setSending(true);
    const extrasText = cart.selectedExtras.length
      ? `\n\nAdd-ons:\n${cart.selectedExtras.map(e => `• ${e.icon} ${e.name}${e.price ? " — ₹" + e.price : ""}`).join("\n")}`
      : "";
    const discount = cart.offerPrice && cart.offerPrice > cart.sellingPrice
      ? `\nOffer Price: ₹${cart.sellingPrice.toLocaleString("en-IN")} (was ₹${cart.offerPrice.toLocaleString("en-IN")})`
      : `\nPrice: ₹${cart.sellingPrice.toLocaleString("en-IN")}`;
    const msg = `Hi! I'd like to book the *${cart.listingName}*.${discount}${extrasText}${cart.selectedExtras.length ? `\n\nTotal (incl. add-ons): ₹${grandTotal.toLocaleString("en-IN")}` : ""}\n\nDate: ${cart.date || "TBD"}\nGuests: ${cart.guests || "TBD"}`;

    // Create inquiry in DB
    try {
      await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "WhatsApp Cart Inquiry",
          phone: cart.whatsappNumber || "N/A",
          dateOfBooking: cart.date || "",
          numberOfPeople: cart.guests || null,
          extraNote: msg,
        }),
      });
    } catch {}

    const phone = (cart.whatsappNumber || "").replace(/\D/g, "");
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
    setSending(false);
  };

  return (
    <div className="min-h-screen bg-background pb-32">
      <div className="max-w-lg mx-auto px-4 pt-6">
        <button onClick={() => navigate(-1 as any)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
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
              {cart.guests ? <p className="text-sm text-muted-foreground">👥 {cart.guests} guests</p> : null}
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

        {/* Suggested Add-ons */}
        {(() => {
          const unselected = suggestedExtras.filter(
            s => !cart.selectedExtras.some(e => e.name === s.name)
          );
          if (unselected.length === 0) return null;
          return (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <p className="text-sm font-semibold text-foreground">Enhance your experience</p>
              </div>
              <div className="space-y-2">
                {unselected.map(extra => (
                  <div
                    key={extra.name}
                    className="bg-card border border-border rounded-2xl p-3.5 flex items-center gap-3"
                  >
                    {extra.icon && <span className="text-2xl leading-none flex-shrink-0">{extra.icon}</span>}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm leading-tight">{extra.name}</p>
                      {extra.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{extra.description}</p>
                      )}
                      {extra.price && (
                        <p className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-0.5">₹{extra.price}</p>
                      )}
                    </div>
                    <button
                      onClick={() => toggleExtra(extra)}
                      className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl text-xs font-semibold transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Actions */}
        <div className="flex flex-col gap-3">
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
            <MessageCircle className="w-4 h-4" />
            {sending ? "Sending..." : "Send Enquiry via WhatsApp"}
          </button>
          <button onClick={clearCart} className="text-sm text-muted-foreground hover:text-destructive transition-colors text-center py-2">
            Clear cart
          </button>
        </div>
      </div>
    </div>
  );
}
