import { useCart, type CartExtra } from "@/context/CartContext";
import { useLocation } from "wouter";
import { ShoppingCart, Trash2, ArrowRight, CheckCircle2, ChevronLeft, Plus, Sparkles, Users, Tag, TrendingUp, Clock } from "lucide-react";
import { useState, useEffect, useRef } from "react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function ExtrasCarousel({ extras, selectedNames, pkgIncludedNames, onAdd }: {
  extras: CartExtra[];
  selectedNames: Set<string>;
  pkgIncludedNames: Set<string>;
  onAdd: (e: CartExtra) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const isPaused = useRef(false);
  const animRef = useRef<number>();
  const posRef = useRef(0);
  const dragStartX = useRef(0);
  const dragActive = useRef(false);
  const lastX = useRef(0);

  const items = extras.length > 0 ? [...extras, ...extras] : [];

  useEffect(() => {
    const track = trackRef.current;
    if (!track || extras.length === 0) return;
    const speed = 0.18;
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

  // Track drag on the scroll container only
  const onTrackMouseDown = (e: React.MouseEvent) => {
    dragActive.current = false;
    dragStartX.current = e.clientX;
    lastX.current = e.clientX;
    isPaused.current = true;

    const onMove = (ev: MouseEvent) => {
      const moved = Math.abs(ev.clientX - dragStartX.current);
      if (moved > 8) dragActive.current = true;
      if (dragActive.current) {
        const delta = lastX.current - ev.clientX;
        lastX.current = ev.clientX;
        posRef.current = clampPos(posRef.current + delta);
        if (trackRef.current) trackRef.current.style.transform = `translateX(-${posRef.current}px)`;
      }
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      setTimeout(() => { isPaused.current = false; dragActive.current = false; }, 300);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const onTrackTouchStart = (e: React.TouchEvent) => {
    dragActive.current = false;
    dragStartX.current = e.touches[0].clientX;
    lastX.current = e.touches[0].clientX;
    isPaused.current = true;

    const onMove = (ev: TouchEvent) => {
      const moved = Math.abs(ev.touches[0].clientX - dragStartX.current);
      if (moved > 10) dragActive.current = true;
      if (dragActive.current) {
        const delta = lastX.current - ev.touches[0].clientX;
        lastX.current = ev.touches[0].clientX;
        posRef.current = clampPos(posRef.current + delta);
        if (trackRef.current) trackRef.current.style.transform = `translateX(-${posRef.current}px)`;
      }
    };
    const onEnd = () => {
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      setTimeout(() => { isPaused.current = false; dragActive.current = false; }, 300);
    };
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
  };

  if (items.length === 0) return null;

  return (
    <div
      className="overflow-hidden select-none"
      onMouseDown={onTrackMouseDown}
      onTouchStart={onTrackTouchStart}
    >
      <div ref={trackRef} className="flex gap-3 w-max will-change-transform">
        {items.map((extra, i) => {
          const isAdded = selectedNames.has(extra.name);
          const inPackage = pkgIncludedNames.has(extra.name);
          const disabled = isAdded || inPackage;
          return (
            <div
              key={`${extra.name}-${i}`}
              onClick={() => { if (!disabled && !dragActive.current) onAdd(extra); }}
              className={`flex-shrink-0 w-32 rounded-2xl p-3 flex flex-col items-center gap-1.5 text-center transition-all
                ${inPackage ? "bg-primary/5 opacity-70" : "bg-secondary"}
                ${!disabled ? "cursor-pointer hover:bg-secondary/70 active:scale-95" : "cursor-default"}`}
            >
              {extra.icon
                ? <span className="text-3xl leading-none">{extra.icon}</span>
                : <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center"><Plus className="w-4 h-4 text-primary" /></div>
              }
              <p className="font-semibold text-xs leading-tight line-clamp-2 flex-1">{extra.name}</p>
              {extra.price && !inPackage && <p className="text-xs font-bold text-amber-600 dark:text-amber-400">₹{extra.price}</p>}
              <div
                className={`w-full mt-1 py-1.5 rounded-xl text-xs font-semibold text-center pointer-events-none ${
                  inPackage
                    ? "bg-primary/15 text-primary"
                    : isAdded
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      : "bg-primary text-primary-foreground"
                }`}
              >
                {inPackage ? "🎁 In package" : isAdded ? "✓ Added" : "+ Add"}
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
  const { cart, toggleExtra, selectPackage, updateCart, clearCart, extrasTotal, grandTotal } = useCart();
  const [, navigate] = useLocation();
  const [suggestedExtras, setSuggestedExtras] = useState<CartExtra[]>([]);
  const [guestCapacity, setGuestCapacity] = useState<number | null>(null);
  const [allPackages, setAllPackages] = useState<any[]>([]);
  const [allExtras, setAllExtras] = useState<any[]>([]);
  const [dismissedPkgId, setDismissedPkgId] = useState<number | null>(null);

  useEffect(() => {
    if (!cart) return;
    (async () => {
      try {
        const res = await fetch(`${BASE}/api/listings/${cart.listingId}`);
        const listing = await res.json();
        if (listing?.guestCapacity) setGuestCapacity(listing.guestCapacity);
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

  useEffect(() => {
    fetch(`${BASE}/api/packages`).then(r => r.json()).then(data => {
      if (Array.isArray(data)) setAllPackages(data);
    }).catch(() => {});
    fetch(`${BASE}/api/extra-chargeables`).then(r => r.json()).then(data => {
      if (Array.isArray(data)) setAllExtras(data);
    }).catch(() => {});
  }, []);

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
              {cart.duration && (
                <div className="flex items-center gap-1.5 mt-1">
                  <Clock className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-sm font-medium text-blue-700 dark:text-blue-400">{cart.duration}{cart.tripTime ? ` (${cart.tripTime})` : ""}</span>
                </div>
              )}
              {cart.date && <p className="text-sm text-muted-foreground mt-1">📅 {cart.date}</p>}
              {guestCapacity && (
                <div className="flex items-center gap-1.5 mt-1">
                  <Users className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Capacity: <span className="font-medium text-foreground">{guestCapacity} guests</span></span>
                </div>
              )}
            </div>
            <div className="text-right flex-shrink-0">
              {cart.offerPrice && cart.offerPrice > cart.sellingPrice && (
                <p className="text-xs text-muted-foreground line-through">{fmt(cart.offerPrice)}</p>
              )}
              <p className="text-lg font-bold text-primary">{fmt(cart.sellingPrice)}</p>
            </div>
          </div>
        </div>

        {/* Selected Package */}
        {cart.selectedPackage && (() => {
          const matchExtra = (itemStr: string) =>
            allExtras.find(e => itemStr.toLowerCase().includes(e.name.toLowerCase()));
          const totalIndividual = cart.selectedPackage.includedItems.reduce((sum, item) => {
            const matched = matchExtra(item);
            return sum + (matched ? Number(matched.price ?? 0) : 0);
          }, 0);
          const savings = totalIndividual - cart.selectedPackage.price;
          return (
            <div className="rounded-2xl overflow-hidden mb-4 border border-accent/30 shadow-md shadow-accent/5">
              {/* Header strip */}
              <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🎁</span>
                  <span className="text-xs font-bold uppercase tracking-widest text-white">Selected Package</span>
                </div>
                <button onClick={() => selectPackage(null)} className="text-white/70 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Name + price */}
              <div className="bg-card px-4 pt-3 pb-3 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-xl text-foreground leading-tight">{cart.selectedPackage.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{cart.selectedPackage.includedItems.length} items bundled</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-2xl font-extrabold text-primary leading-none">+{fmt(cart.selectedPackage.price)}</p>
                  {savings > 0 && (
                    <p className="text-xs text-muted-foreground line-through mt-0.5">{fmt(totalIndividual)}</p>
                  )}
                </div>
              </div>

              {/* Items grid */}
              {cart.selectedPackage.includedItems.length > 0 && (
                <div className="bg-card px-4 pb-4">
                  <div className="grid grid-cols-2 gap-2">
                    {cart.selectedPackage.includedItems.map((item, i) => {
                      const matched = matchExtra(item);
                      const emoji = item.match(/^\p{Emoji}/u)?.[0] ?? null;
                      const label = emoji ? item.replace(emoji, "").trim() : item;
                      return (
                        <div key={i} className="flex items-center gap-2.5 bg-secondary/50 rounded-xl px-3 py-2.5">
                          {emoji
                            ? <span className="text-xl leading-none flex-shrink-0">{emoji}</span>
                            : <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0"><Tag className="w-3.5 h-3.5 text-primary" /></div>
                          }
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground leading-tight truncate">{label}</p>
                            {matched?.price && (
                              <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">₹{Number(matched.price).toLocaleString("en-IN")}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Savings banner */}
              {savings > 0 && (
                <div className="bg-gradient-to-r from-green-600 to-green-500 dark:from-green-700 dark:to-green-600 px-4 py-3 flex items-center justify-center gap-2">
                  <Tag className="w-4 h-4 text-white flex-shrink-0" />
                  <p className="text-sm font-bold text-white">You're saving {fmt(savings)} with this package!</p>
                </div>
              )}
            </div>
          );
        })()}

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

        {/* Package recommendation — shown when 2+ cart add-ons match a package */}
        {!cart.selectedPackage && cart.selectedExtras.length >= 2 && (() => {
          const extraMatchesPkg = (name: string, item: string) =>
            item.toLowerCase().includes(name.toLowerCase());
          const best = allPackages
            .map(pkg => {
              const matched = cart.selectedExtras.filter(e =>
                (pkg.includedItems as string[]).some(item => extraMatchesPkg(e.name, item))
              );
              const individCost = matched.reduce((sum, e) => sum + (parseFloat(e.price) || 0), 0);
              const saved = individCost - Number(pkg.price);
              return { pkg, matchCount: matched.length, saved };
            })
            .filter(m => m.matchCount >= 2 && m.pkg.id !== dismissedPkgId)
            .sort((a, b) => b.matchCount - a.matchCount)[0];

          if (!best) return null;
          return (
            <div className="mb-4 rounded-2xl overflow-hidden border border-blue-200 dark:border-blue-800 shadow-sm">
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-2.5 flex items-center gap-2">
                <span className="text-sm">💡</span>
                <p className="text-xs font-bold uppercase tracking-widest text-white/90">Package Recommendation</p>
              </div>
              {/* Body */}
              <div className="bg-blue-50 dark:bg-blue-950/30 p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-base text-blue-900 dark:text-blue-200 leading-tight">{best.pkg.name}</p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                      {best.matchCount} of your add-ons are already included
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-blue-700 dark:text-blue-300 flex-shrink-0">{fmt(Number(best.pkg.price))}</p>
                </div>
                {best.saved > 0 && (
                  <div className="mb-3 inline-flex items-center gap-1.5 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-3 py-1.5 rounded-full text-xs font-bold">
                    <Tag className="w-3 h-3" /> Save {fmt(best.saved)} vs buying individually
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      selectPackage({ id: best.pkg.id, name: best.pkg.name, price: Number(best.pkg.price), includedItems: best.pkg.includedItems ?? [] });
                      updateCart({ selectedExtras: [] });
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors"
                  >
                    🎁 Switch to Package
                  </button>
                  <button
                    onClick={() => setDismissedPkgId(best.pkg.id)}
                    className="px-4 py-2.5 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-sm font-medium hover:opacity-70 transition-opacity"
                  >
                    No thanks
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Next higher package upgrade suggestion — shown when a package is already selected */}
        {cart.selectedPackage && (() => {
          const currentPrice = Number(cart.selectedPackage!.price);

          const nextPkg = allPackages
            .filter(p =>
              p.id !== cart.selectedPackage!.id &&
              Number(p.price) > currentPrice
            )
            .sort((a, b) => Number(a.price) - Number(b.price))[0];

          if (!nextPkg) return null;

          const upgradeCost = Number(nextPkg.price) - currentPrice;
          const extraItems = (nextPkg.includedItems as string[]).filter(item =>
            !cart.selectedPackage!.includedItems.some(cur =>
              cur.toLowerCase().includes(item.toLowerCase()) || item.toLowerCase().includes(cur.toLowerCase())
            )
          );

          return (
            <div className="mb-4 rounded-2xl overflow-hidden border border-violet-200 dark:border-violet-800 shadow-sm">
              {/* Header */}
              <div className="bg-gradient-to-r from-violet-500 to-violet-600 px-4 py-2.5 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-white flex-shrink-0" />
                <p className="text-xs font-bold uppercase tracking-widest text-white/90">Upgrade Available</p>
              </div>
              {/* Body */}
              <div className="bg-violet-50 dark:bg-violet-950/30 p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-base text-violet-900 dark:text-violet-200 leading-tight">{nextPkg.name}</p>
                    <p className="text-xs text-violet-600 dark:text-violet-400 mt-0.5">
                      {extraItems.length > 0 ? `+${extraItems.length} more item${extraItems.length > 1 ? "s" : ""} included` : "More items included"}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-lg font-extrabold text-violet-700 dark:text-violet-300">{fmt(Number(nextPkg.price))}</p>
                    <p className="text-[11px] text-violet-500 dark:text-violet-400">+{fmt(upgradeCost)} extra</p>
                  </div>
                </div>
                {extraItems.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {extraItems.slice(0, 5).map((item, i) => (
                      <span key={i} className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300 rounded-full border border-violet-200 dark:border-violet-700">
                        {item}
                      </span>
                    ))}
                    {extraItems.length > 5 && (
                      <span className="text-[11px] px-2 py-1 text-violet-500 dark:text-violet-400">+{extraItems.length - 5} more</span>
                    )}
                  </div>
                )}
                <button
                  onClick={() => selectPackage({ id: nextPkg.id, name: nextPkg.name, price: Number(nextPkg.price), includedItems: nextPkg.includedItems ?? [] })}
                  className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <TrendingUp className="w-4 h-4" /> Upgrade to {nextPkg.name} — {fmt(Number(nextPkg.price))}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Price Breakdown */}
        <div className="bg-card border border-border rounded-2xl p-4 mb-6">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Price Breakdown</p>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Yacht booking</span>
              <span className="font-medium">{fmt(cart.sellingPrice)}</span>
            </div>
            {cart.selectedPackage && (
              <div className="flex justify-between text-sm">
                <span>🎁 {cart.selectedPackage.name}</span>
                <span className="font-medium text-accent">+{fmt(cart.selectedPackage.price)}</span>
              </div>
            )}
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
              pkgIncludedNames={new Set(
                cart.selectedPackage
                  ? suggestedExtras
                      .filter(e => cart.selectedPackage!.includedItems.some(item => item.toLowerCase().includes(e.name.toLowerCase())))
                      .map(e => e.name)
                  : []
              )}
              onAdd={toggleExtra}
            />
          </div>
        )}
      </div>
    </div>
  );
}
