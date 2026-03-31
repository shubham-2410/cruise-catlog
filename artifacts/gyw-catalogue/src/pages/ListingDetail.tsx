import { useRoute, useLocation } from "wouter";
import { useGetListing, useGetListings } from "@workspace/api-client-react";
import { formatPrice, getWhatsAppLink } from "@/lib/utils";
import { MessageCircle, PlayCircle, Instagram, Youtube, ExternalLink, QrCode, ArrowLeft, Image as ImageIcon, Share2, CheckCircle2, ShoppingCart, Users, ChevronRight, Clock, Anchor, Waves } from "lucide-react";
import { Link } from "wouter";
import { useState, useRef, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { motion, AnimatePresence } from "framer-motion";
import { useSEO } from "@/hooks/use-seo";

type SimilarListing = {
  id: number;
  name: string;
  sellingPrice?: number | null;
  offerPrice?: number | null;
  guestCapacity?: number | null;
  photos?: string[] | null;
  galleryUrls?: string[] | null;
};

function SimilarStrip({ similar }: { similar: SimilarListing[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const posRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const cards = similar.length > 0 ? [...similar, ...similar] : [];

  useEffect(() => {
    const track = trackRef.current;
    if (!track || cards.length === 0) return;

    const speed = 0.5;

    function tick() {
      if (!pausedRef.current && track) {
        posRef.current += speed;
        const half = track.scrollWidth / 2;
        if (posRef.current >= half) posRef.current = 0;
        track.style.transform = `translateX(-${posRef.current}px)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [cards.length]);

  return (
    <div className="py-12 overflow-hidden">
      <div className="px-4 max-w-6xl mx-auto mb-6 flex items-center justify-between">
        <h2 className="text-xl font-display font-bold">Similar Yachts</h2>
        <Link href="/" className="flex items-center gap-1 text-sm text-primary hover:underline">
          View all <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
      <div
        className="relative w-full overflow-hidden"
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; }}
        onTouchStart={() => { pausedRef.current = true; }}
        onTouchEnd={() => { pausedRef.current = false; }}
      >
        <div ref={trackRef} className="flex gap-4 w-max will-change-transform">
          {cards.map((s, i) => {
            const thumb = (s.photos?.[0] || s.galleryUrls?.[0]) ?? null;
            const hasOffer = s.offerPrice && s.offerPrice > (s.sellingPrice ?? 0);
            return (
              <Link
                key={`${s.id}-${i}`}
                href={`/listing/${s.id}`}
                className="group block bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 hover:shadow-lg transition-all duration-200 flex-shrink-0 w-52"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                  {thumb ? (
                    <img src={thumb} alt={s.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}
                  {hasOffer && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 bg-accent text-accent-foreground text-xs font-bold rounded-full">
                      Special Offer
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-sm leading-tight line-clamp-1 mb-1.5 group-hover:text-primary transition-colors">{s.name}</h3>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      {hasOffer && (
                        <p className="text-xs text-muted-foreground line-through leading-none">{formatPrice(s.offerPrice!)}</p>
                      )}
                      <p className="text-sm font-bold text-primary">{formatPrice(s.sellingPrice ?? 0)}</p>
                    </div>
                    {s.guestCapacity && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-lg flex-shrink-0">
                        <Users className="w-3 h-3" /> {s.guestCapacity}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ListingDetail() {
  const [, params] = useRoute("/listing/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const [, navigate] = useLocation();
  const { addToCart } = useCart();
  
  const { data: listing, isLoading, error } = useGetListing(id, { query: { enabled: !!id } });
  
  const { data: allListings } = useGetListings();

  const [activeImage, setActiveImage] = useState(0);
  const [showQr, setShowQr] = useState(false);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [packages, setPackages] = useState<any[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<any | null>(null);
  const [extrasMode, setExtrasMode] = useState<"addons" | "package">("addons");
  const [savedBanner, setSavedBanner] = useState<{ pkgName: string; saved: number } | null>(null);

  useEffect(() => {
    fetch("/api/packages").then(r => r.json()).then(data => {
      if (Array.isArray(data)) setPackages(data);
    }).catch(() => {});
  }, []);

  // Smart package suggestion: check when extras change in addons mode
  useEffect(() => {
    if (extrasMode !== "addons" || selectedExtras.length < 2 || packages.length === 0) return;
    const extraMatchesPkg = (name: string, item: string) =>
      item.toLowerCase().includes(name.toLowerCase());
    for (const pkg of packages) {
      const matchCount = selectedExtras.filter(name =>
        (pkg.includedItems as string[]).some(item => extraMatchesPkg(name, item))
      ).length;
      if (matchCount === selectedExtras.length && matchCount >= 2) {
        // Full match — auto-convert to package
        const individTotal = selectedExtras.reduce((sum, name) => {
          const found = extrasWithPrices.find(e => e.name === name);
          return sum + (found?.price ?? 0);
        }, 0);
        const saved = individTotal - Number(pkg.price);
        setExtrasMode("package");
        setSelectedPackage(pkg);
        setSelectedExtras([]);
        setSavedBanner({ pkgName: pkg.name, saved });
        return;
      }
    }
    setSavedBanner(null);
  }, [selectedExtras, packages, extrasMode]);

  async function handleCopyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  const toggleExtra = (name: string) =>
    setSelectedExtras(prev =>
      prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name]
    );

  function parseExtraItem(str: string): { icon: string; name: string; price: string; description: string } {
    try {
      const p = JSON.parse(str);
      if (p && typeof p === "object") return { icon: p.icon ?? "", name: p.name ?? "", price: p.price !== undefined && p.price !== null ? String(p.price) : "", description: p.description ?? "" };
    } catch {}
    // Legacy fallback
    const idx = str.indexOf('\n\n');
    if (idx !== -1) return { icon: "", name: str.slice(0, idx), price: "", description: str.slice(idx + 2).split('\n').filter(Boolean).join(', ') };
    return { icon: "", name: str, price: "", description: "" };
  }

  const allImages = [...(listing?.photos || []), ...(listing?.galleryUrls || [])].filter(Boolean);

  useSEO({
    title: listing ? `${listing.name} | GYW Catalogues – Goa Yacht World` : "GYW Catalogues",
    description: listing ? (listing.seoDescription || listing.description || `Book ${listing.name} in Goa – up to ${listing.guestCapacity ?? "?"} guests. Starting from ₹${listing.sellingPrice?.toLocaleString('en-IN')}.`) : undefined,
    keywords: listing?.seoKeywords?.length ? listing.seoKeywords : ["goa yacht", "yacht rental goa", "luxury yacht"],
    ogImage: allImages[0] || undefined,
    ogType: "product",
    canonicalUrl: listing ? `${window.location.origin}/listing/${listing.id}` : undefined,
  });

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div></div>;
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <h2 className="text-2xl font-bold text-destructive mb-4">Listing not found</h2>
        <Link href="/" className="text-primary hover:underline flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Catalog
        </Link>
      </div>
    );
  }

  const displayImage = allImages.length > 0 ? allImages[activeImage] : null;
  const hasOffer = listing.offerPrice && listing.offerPrice > listing.sellingPrice;

  const extrasWithPrices = (listing.linkedExtraChargeables ?? []).map(e => ({
    name: e.name,
    price: typeof e.price === "number" ? e.price : parseFloat(String(e.price ?? 0)) || 0,
  }));
  const extrasTotal = selectedExtras.reduce((sum, name) => {
    const found = extrasWithPrices.find(e => e.name === name);
    return sum + (found?.price ?? 0);
  }, 0);
  const packagePrice = selectedPackage ? (Number(selectedPackage.price) || 0) : 0;
  const grandTotal = (listing.sellingPrice ?? 0) + (extrasMode === "addons" ? extrasTotal : packagePrice);

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Top Nav inside page */}
      <div className="container mx-auto px-4 py-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Fleet
        </Link>
      </div>

      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Left Column: Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-card border border-border shadow-lg">
              {displayImage ? (
                <img 
                  src={displayImage} 
                  alt={listing.name} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <ImageIcon className="w-16 h-16 opacity-20" />
                </div>
              )}
              {hasOffer && (
                <div className="absolute top-4 right-4 bg-accent text-accent-foreground px-4 py-1.5 rounded-full font-bold text-sm shadow-lg">
                  Special Offer
                </div>
              )}
            </div>

            {/* Thumbnail Strip */}
            {allImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x-mandatory hide-scrollbar">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`relative flex-shrink-0 w-24 aspect-[4/3] rounded-xl overflow-hidden snap-center transition-all ${activeImage === idx ? 'ring-2 ring-primary ring-offset-2 scale-95' : 'opacity-70 hover:opacity-100'}`}
                  >
                    <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Details & Actions */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="bg-card rounded-3xl p-8 border border-border shadow-xl shadow-black/5 flex-grow">
              <div className="flex items-center gap-3 mb-4">
                <h1 className="text-4xl font-display font-bold text-foreground">{listing.name}</h1>
                <button
                  onClick={handleCopyLink}
                  title="Copy link to share"
                  className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
                >
                  {copiedLink ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <Share2 className="w-5 h-5" />}
                </button>
              </div>
              
              <div className="mb-8 pb-8 border-b border-border/50">
                <div className="flex items-end gap-3 mb-3">
                  <span className="text-4xl font-bold text-primary tracking-tight">
                    {formatPrice(listing.sellingPrice)}
                  </span>
                  {hasOffer && (
                    <span className="text-xl text-muted-foreground line-through decoration-destructive/50 mb-1">
                      {formatPrice(listing.offerPrice!)}
                    </span>
                  )}
                </div>
                {(listing.sailingPrice || listing.anchoragePrice) && (
                  <div className="flex flex-wrap gap-3">
                    {listing.sailingPrice ? (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/60 rounded-full px-3 py-1">
                        <Waves className="w-3.5 h-3.5 text-blue-400" />
                        <span>Sailing ₹{listing.sailingPrice.toLocaleString('en-IN')}</span>
                      </div>
                    ) : null}
                    {listing.anchoragePrice ? (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/60 rounded-full px-3 py-1">
                        <Anchor className="w-3.5 h-3.5 text-teal-400" />
                        <span>Anchorage ₹{listing.anchoragePrice.toLocaleString('en-IN')}</span>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {listing.description && (
                <div className="prose prose-sm sm:prose-base dark:prose-invert mb-6 text-muted-foreground">
                  <p className="whitespace-pre-wrap leading-relaxed">{listing.description}</p>
                </div>
              )}

              {/* Inclusions */}
              {listing.inclusions && listing.inclusions.length > 0 && (
                <div className="mb-6 rounded-2xl border border-green-100 bg-green-50 dark:bg-green-950/20 dark:border-green-900/40 p-5">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-green-700 dark:text-green-400 mb-3">What's Included</h3>
                  <ul className="space-y-2">
                    {listing.inclusions.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-green-900 dark:text-green-300">
                        <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extra Addons / Packages — mutually exclusive selection */}
              {(() => {
                const extras = (listing.linkedExtraChargeables && listing.linkedExtraChargeables.length > 0)
                  ? listing.linkedExtraChargeables.map(e => ({ id: String(e.id), icon: e.icon, name: e.name, price: e.price, description: e.description }))
                  : (listing.extraChargeable && listing.extraChargeable.length > 0)
                    ? listing.extraChargeable.map(raw => { const p = parseExtraItem(raw); return { id: p.name, ...p }; })
                    : [];
                const hasExtras = extras.length > 0;
                const hasPackages = packages.length > 0;
                if (!hasExtras && !hasPackages) return null;
                const showToggle = hasExtras && hasPackages;
                return (
                  <div className="mb-6 rounded-2xl border border-border bg-card p-5 space-y-4">
                    {/* Section header */}
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">Enhance Your Experience</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {showToggle ? "Choose individual add-ons or a ready-made package — not both." : hasPackages ? "Add a package to your booking." : "Select the add-ons you'd like."}
                      </p>
                    </div>

                    {/* Toggle (only when both exist) */}
                    {showToggle && (
                      <div className="flex rounded-xl border border-border overflow-hidden text-sm font-semibold w-full">
                        <button
                          type="button"
                          onClick={() => { setExtrasMode("addons"); setSelectedPackage(null); }}
                          className={`flex-1 py-2 transition-colors ${extrasMode === "addons" ? "bg-amber-500 text-white" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                        >
                          🛒 Individual Add-ons {selectedExtras.length > 0 && extrasMode === "addons" && <span className="ml-1 text-xs">({selectedExtras.length})</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setExtrasMode("package"); setSelectedExtras([]); }}
                          className={`flex-1 py-2 transition-colors ${extrasMode === "package" ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                        >
                          🎁 Package Deal {selectedPackage && extrasMode === "package" && <span className="ml-1 text-xs">✓</span>}
                        </button>
                      </div>
                    )}

                    {/* Individual add-ons */}
                    {(extrasMode === "addons" || !hasPackages) && hasExtras && (() => {
                      // Compute partial-match recommendation (2+ extras match a package but not all)
                      const extraMatchesPkg = (name: string, item: string) =>
                        item.toLowerCase().includes(name.toLowerCase());
                      const recommendation = hasPackages ? packages.map(pkg => {
                        const matched = selectedExtras.filter(name =>
                          (pkg.includedItems as string[]).some(item => extraMatchesPkg(name, item))
                        );
                        const individTotal = matched.reduce((sum, name) => {
                          const found = extrasWithPrices.find(e => e.name === name);
                          return sum + (found?.price ?? 0);
                        }, 0);
                        return { pkg, matchCount: matched.length, individTotal };
                      }).find(m => m.matchCount >= 2 && m.matchCount < selectedExtras.length) : null;

                      return (
                        <>
                          <ul className="space-y-2">
                            {extras.map((item) => {
                              const checked = selectedExtras.includes(item.name);
                              return (
                                <li key={item.id}>
                                  <label className={`flex items-start gap-3 cursor-pointer p-3 rounded-xl border transition-all ${checked ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30' : 'border-border bg-secondary hover:border-amber-300'}`}>
                                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-1 transition-colors ${checked ? 'bg-amber-500 border-amber-500' : 'border-muted-foreground/30 bg-background'}`}>
                                      {checked && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                    </div>
                                    <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggleExtra(item.name)} />
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        {item.icon && <span className="text-base leading-none">{item.icon}</span>}
                                        <span className="text-sm font-semibold">{item.name}</span>
                                        {item.price && (
                                          <span className="ml-auto text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-full whitespace-nowrap">
                                            +₹{item.price}
                                          </span>
                                        )}
                                      </div>
                                      {item.description && (
                                        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                                      )}
                                    </div>
                                  </label>
                                </li>
                              );
                            })}
                          </ul>

                          {/* Partial match: recommendation banner */}
                          {recommendation && (
                            <div className="mt-3 p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                              <div className="flex items-start gap-3">
                                <span className="text-xl flex-shrink-0">💡</span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-bold text-blue-800 dark:text-blue-300">
                                    Upgrade to save on more!
                                  </p>
                                  <p className="text-xs text-blue-700 dark:text-blue-400 mt-0.5">
                                    {recommendation.matchCount} of your add-ons are included in the <span className="font-semibold">{recommendation.pkg.name}</span> package.
                                    Switch to the package deal and get everything bundled together.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => { setExtrasMode("package"); setSelectedExtras([]); setSavedBanner(null); }}
                                    className="mt-2 text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                                  >
                                    🎁 View Package Deals
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}

                    {/* Packages */}
                    {(extrasMode === "package" || !hasExtras) && hasPackages && (
                      <div className="space-y-3">
                        {/* Congratulations banner — shown after auto-conversion */}
                        {savedBanner && (
                          <div className="p-4 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-300 dark:border-green-700 flex items-start gap-3">
                            <span className="text-2xl flex-shrink-0">🎉</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-green-800 dark:text-green-300">
                                Congratulations! You switched to <span className="underline">{savedBanner.pkgName}</span>
                              </p>
                              {savedBanner.saved > 0 ? (
                                <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">
                                  You saved <span className="font-bold">₹{savedBanner.saved.toLocaleString("en-IN")}</span> compared to buying add-ons individually!
                                </p>
                              ) : (
                                <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">
                                  All your selected add-ons are bundled in this package.
                                </p>
                              )}
                              <button
                                type="button"
                                onClick={() => { setSavedBanner(null); setExtrasMode("addons"); setSelectedPackage(null); }}
                                className="mt-1.5 text-xs text-green-700 dark:text-green-400 underline hover:opacity-70"
                              >
                                Go back to individual add-ons
                              </button>
                            </div>
                          </div>
                        )}
                        {packages.map(pkg => {
                          const isSelected = selectedPackage?.id === pkg.id;
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              onClick={() => setSelectedPackage(isSelected ? null : pkg)}
                              className={`w-full text-left p-4 rounded-xl border transition-all ${isSelected ? 'bg-accent/15 border-accent shadow-sm' : 'bg-secondary border-border hover:border-accent/50'}`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${isSelected ? 'bg-accent border-accent' : 'border-muted-foreground/30'}`}>
                                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                                    </div>
                                    <p className="font-semibold text-sm">{pkg.name}</p>
                                  </div>
                                  {pkg.description && <p className="text-xs text-muted-foreground mt-1 ml-6 leading-tight">{pkg.description}</p>}
                                  {pkg.includedItems?.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-2 ml-6">
                                      {pkg.includedItems.map((item: string, i: number) => (
                                        <span key={i} className="text-xs px-2.5 py-1 bg-primary/10 text-primary font-semibold rounded-full border border-primary/20">{item}</span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="text-right flex-shrink-0 ml-2">
                                  <p className="font-bold text-primary text-sm">+₹{Number(pkg.price).toLocaleString("en-IN")}</p>
                                  {isSelected && <span className="text-xs text-accent-foreground font-medium">✓ Selected</span>}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {listing.hourlyEnabled && listing.hourlySlots && listing.hourlySlots.length > 0 && (
                <div className="mb-6 rounded-2xl border border-blue-100 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-900/40 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-500" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">1-Hour Slots Available</h3>
                    </div>
                    {listing.sailingPrice && (
                      <span className="text-sm font-bold text-blue-700 dark:text-blue-400">₹{listing.sailingPrice.toLocaleString('en-IN')} / hr</span>
                    )}
                  </div>
                  <p className="text-xs text-blue-600 dark:text-blue-400 mb-3">Book a 1-hour slot on this yacht:</p>
                  <div className="flex flex-wrap gap-2">
                    {listing.hourlySlots.map((slot, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-xs font-medium text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        <Clock className="w-3 h-3" />
                        {slot}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Social & Media Links */}
              <div className="flex flex-wrap gap-3 mb-10">
                {listing.videoUrl && (
                  <a href={listing.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary/80 transition-colors">
                    <PlayCircle className="w-4 h-4 text-primary" /> Watch Video
                  </a>
                )}
                {listing.reelUrls && listing.reelUrls.filter(Boolean).map((url, idx) => (
                  <a key={idx} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pink-50 text-pink-600 dark:bg-pink-950/30 dark:text-pink-400 text-sm font-medium hover:opacity-80 transition-opacity">
                    <Instagram className="w-4 h-4" /> {listing.reelUrls!.filter(Boolean).length > 1 ? `Reel ${idx + 1}` : "Instagram Reel"}
                  </a>
                ))}
                {listing.instagramUrl && (
                  <a href={listing.instagramUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pink-50 text-pink-600 dark:bg-pink-950/30 dark:text-pink-400 text-sm font-medium hover:opacity-80 transition-opacity">
                    <Instagram className="w-4 h-4" /> View Profile
                  </a>
                )}
                {listing.youtubeUrl && (
                  <a href={listing.youtubeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400 text-sm font-medium hover:opacity-80 transition-opacity">
                    <Youtube className="w-4 h-4" /> YouTube
                  </a>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-4 mt-auto">
                {/* Add to Cart */}
                <button
                  onClick={() => {
                    const linkedExtras = listing.linkedExtraChargeables ?? [];
                    const parsedExtras = selectedExtras.map(name => {
                      const found = linkedExtras.find(e => e.name === name);
                      const price = found?.price !== undefined && found?.price !== null ? String(found.price) : "";
                      return {
                        icon: found?.icon ?? "",
                        name,
                        price,
                        description: found?.description ?? "",
                        raw: JSON.stringify(found ?? { name }),
                      };
                    });
                    addToCart({
                      listingId: listing.id,
                      listingName: listing.name,
                      sellingPrice: listing.sellingPrice ?? 0,
                      offerPrice: listing.offerPrice ?? null,
                      guests: 0,
                      date: "",
                      selectedExtras: extrasMode === "addons" ? parsedExtras : [],
                      selectedPackage: extrasMode === "package" && selectedPackage ? { id: selectedPackage.id, name: selectedPackage.name, price: selectedPackage.price, includedItems: selectedPackage.includedItems ?? [] } : null,
                      whatsappNumber: listing.whatsappNumber ?? "",
                      paymentQrUrl: listing.paymentQrUrl ?? "",
                      paymentLink: listing.paymentLink ?? "",
                    });
                    navigate("/cart");
                  }}
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 hover:-translate-y-0.5 transition-all"
                >
                  <ShoppingCart className="w-5 h-5" />
                  <span>
                    {selectedExtras.length > 0
                      ? `Add to Cart · ${selectedExtras.length} add-on${selectedExtras.length > 1 ? 's' : ''}`
                      : "Add to Cart"
                    }
                  </span>
                  <span className="ml-3 font-extrabold">({formatPrice(grandTotal)})</span>
                </button>

                <a 
                  href={getWhatsAppLink(
                    listing.whatsappNumber,
                    `Hi, I'm interested in booking the ${listing.name}.` +
                    (selectedExtras.length > 0
                      ? `\n\nExtra add-ons I'm interested in:\n${selectedExtras.map(e => `- ${e}`).join('\n')}`
                      : '')
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-[#128C7E] text-white rounded-xl font-bold shadow-lg shadow-[#128C7E]/20 hover:bg-[#0f7366] hover:-translate-y-0.5 transition-all"
                >
                  <MessageCircle className="w-5 h-5" />
                  {selectedExtras.length > 0 ? `Chat on WhatsApp (${selectedExtras.length} add-on${selectedExtras.length > 1 ? 's' : ''})` : 'Chat on WhatsApp'}
                </a>

                {listing.paymentLink && (
                  <a 
                    href={listing.paymentLink}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-primary text-primary-foreground rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 hover:-translate-y-0.5 transition-all"
                  >
                    <ExternalLink className="w-5 h-5" /> Secure Booking Link
                  </a>
                )}

                {listing.paymentQrUrl && (
                  <button 
                    onClick={() => setShowQr(true)}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-secondary text-secondary-foreground rounded-xl font-bold hover:bg-secondary/80 transition-colors"
                  >
                    <QrCode className="w-5 h-5 text-primary" /> View Payment QR
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      <AnimatePresence>
        {showQr && listing.paymentQrUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              onClick={() => setShowQr(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 bg-card p-6 rounded-3xl shadow-2xl border border-border max-w-sm w-full"
            >
              <h3 className="text-xl font-bold text-center mb-4">Scan to Pay</h3>
              <img src={listing.paymentQrUrl} alt="Payment QR" className="w-full aspect-square object-contain rounded-xl bg-white p-2" />
              <button 
                onClick={() => setShowQr(false)}
                className="mt-6 w-full py-3 bg-secondary text-secondary-foreground rounded-xl font-medium"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Similar Yachts */}
      {(() => {
        if (!listing || !allListings || allListings.length <= 1) return null;

        const price = listing.sellingPrice ?? 0;
        const capacity = listing.guestCapacity ?? 0;

        const similar = allListings
          .filter(l => l.id !== listing.id)
          .map(l => {
            const lPrice = l.sellingPrice ?? 0;
            const lCap = l.guestCapacity ?? 0;
            const priceDiff = price > 0 ? Math.abs(lPrice - price) / price : 0;
            const priceMatch = priceDiff <= 0.4;
            const capDiff = capacity > 0 && lCap > 0 ? Math.abs(lCap - capacity) / capacity : 0;
            const capMatch = capacity === 0 || lCap === 0 || capDiff <= 0.5;
            const score = priceDiff + (capacity > 0 && lCap > 0 ? capDiff : 0.2);
            return { listing: l, priceMatch, capMatch, score };
          })
          .filter(x => x.priceMatch || x.capMatch)
          .sort((a, b) => a.score - b.score)
          .slice(0, 8);

        if (similar.length === 0) return null;

        return <SimilarStrip similar={similar.map(x => x.listing)} />;
      })()}
    </div>
  );
}
