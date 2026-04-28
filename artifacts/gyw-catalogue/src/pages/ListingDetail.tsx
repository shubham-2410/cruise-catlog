import { useRoute, useLocation } from "wouter";
import { useGetListing, useGetListings } from "@workspace/api-client-react";
import { formatPrice, getWhatsAppLink } from "@/lib/utils";
import { MessageCircle, PlayCircle, Instagram, Youtube, ExternalLink, QrCode, ArrowLeft, Image as ImageIcon, Share2, CheckCircle2, ShoppingCart, Users, ChevronRight, ChevronDown, ChevronUp, Clock, Anchor, Waves, CalendarDays, X, Download, MapPin } from "lucide-react";
import { downloadListingPDF } from "@/lib/downloadPDF";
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

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function MiniCalendar({ value, onChange, onClose }: { value: string; onChange: (v: string) => void; onClose: () => void }) {
  const todayD = new Date(); todayD.setHours(0, 0, 0, 0);
  const selected = value ? new Date(value + "T00:00:00") : null;

  const [viewYear, setViewYear] = useState(selected ? selected.getFullYear() : todayD.getFullYear());
  const [viewMonth, setViewMonth] = useState(selected ? selected.getMonth() : todayD.getMonth());

  function prevMonth() { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); }
  function nextMonth() { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); }

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  function pick(day: number) {
    const m = String(viewMonth + 1).padStart(2, "0");
    const d = String(day).padStart(2, "0");
    onChange(`${viewYear}-${m}-${d}`);
    onClose();
  }

  function isPast(day: number) {
    const d = new Date(viewYear, viewMonth, day); d.setHours(0, 0, 0, 0);
    return d < todayD;
  }
  function isToday(day: number) {
    return viewYear === todayD.getFullYear() && viewMonth === todayD.getMonth() && day === todayD.getDate();
  }
  function isSelected(day: number) {
    return !!selected && viewYear === selected.getFullYear() && viewMonth === selected.getMonth() && day === selected.getDate();
  }

  return (
    <div className="p-4 select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary transition-colors text-foreground">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <span className="font-semibold text-sm text-foreground">{MONTHS[viewMonth]} {viewYear}</span>
        <button type="button" onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary transition-colors text-foreground">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS.map(d => (
          <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const past = isPast(day);
          const today = isToday(day);
          const sel = isSelected(day);
          return (
            <button
              key={i}
              type="button"
              disabled={past}
              onClick={() => pick(day)}
              className={[
                "w-full aspect-square rounded-lg text-sm font-medium transition-colors flex items-center justify-center",
                past ? "text-muted-foreground/40 cursor-not-allowed" : "hover:bg-secondary cursor-pointer",
                sel ? "!bg-primary !text-primary-foreground hover:!bg-primary/90" : "",
                today && !sel ? "ring-1 ring-primary text-primary font-bold" : "",
              ].filter(Boolean).join(" ")}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type TripPeriod = "morning" | "afternoon" | "evening";

const TRIP_PERIODS: { id: TripPeriod; label: string; sub: string; emoji: string; startH: number; endH: number }[] = [
  { id: "morning",   label: "Morning Trip",   sub: "6 AM – 11 AM",  emoji: "🌅", startH: 6,  endH: 11 },
  { id: "afternoon", label: "Afternoon Trip",  sub: "11 AM – 3 PM",  emoji: "☀️", startH: 11, endH: 15 },
  { id: "evening",   label: "Evening Trip",    sub: "3 PM – 12 AM",  emoji: "🌆", startH: 15, endH: 30 },
];

/** Parse a slot string like "6:00 AM - 9:00 AM" → start hour in 24h */
function slotStartHour(slot: string): number {
  const startPart = slot.split(" - ")[0].trim();          // "6:00 AM"
  const [timePart, ampm] = startPart.split(" ");
  const [h] = timePart.split(":").map(Number);
  let h24 = h % 12 + (ampm === "PM" ? 12 : 0);
  return h24;
}

function slotMatchesPeriod(slot: string, period: TripPeriod): boolean {
  const h = slotStartHour(slot);
  const p = TRIP_PERIODS.find(x => x.id === period)!;
  if (period === "evening") return h >= p.startH || h < 6; // 3 PM onwards + overnight
  return h >= p.startH && h < p.endH;
}

function generateSlots(startTime: string, endTime: string, durationHours: number): string[] {
  if (!startTime || !endTime) return [];
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const startMins = sh * 60 + (sm || 0);
  let endMins = eh * 60 + (em || 0);
  if (endMins <= startMins) endMins += 24 * 60; // overnight: end is next day
  const durationMins = durationHours * 60;
  if (endMins <= startMins || durationMins <= 0) return [];
  const fmt = (mins: number) => {
    const h24 = Math.floor(mins / 60) % 24; // normalize overnight (e.g. 25h → 1 AM)
    const m = mins % 60;
    const ampm = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
  };
  const slots: string[] = [];
  for (let t = startMins; t + durationMins <= endMins; t += 60) {
    slots.push(`${fmt(t)} - ${fmt(t + durationMins)}`);
  }
  return slots;
}

function SimilarStrip({ similar }: { similar: SimilarListing[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const posRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartPos = useRef(0);

  const cards = similar.length > 0 ? [...similar, ...similar] : [];

  useEffect(() => {
    const track = trackRef.current;
    if (!track || cards.length === 0) return;

    const speed = 0.5;

    function tick() {
      if (!pausedRef.current && !isDragging.current && track) {
        posRef.current += speed;
        const half = track.scrollWidth / 2;
        if (posRef.current >= half) posRef.current = 0;
        if (posRef.current < 0) posRef.current = half - 1;
        track.style.transform = `translateX(-${posRef.current}px)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [cards.length]);

  const onDragStart = (clientX: number) => {
    isDragging.current = true;
    dragStartX.current = clientX;
    dragStartPos.current = posRef.current;
  };

  const onDragMove = (clientX: number) => {
    if (!isDragging.current || !trackRef.current) return;
    const delta = dragStartX.current - clientX;
    const track = trackRef.current;
    const half = track.scrollWidth / 2;
    let next = dragStartPos.current + delta;
    if (next < 0) next = 0;
    if (next >= half) next = half - 1;
    posRef.current = next;
    track.style.transform = `translateX(-${posRef.current}px)`;
  };

  const onDragEnd = () => {
    isDragging.current = false;
  };

  return (
    <div className="py-12 overflow-hidden">
      <div className="px-4 max-w-6xl mx-auto mb-6 flex items-center justify-between">
        <h2 className="text-xl font-display font-bold">Similar Yachts</h2>
        <Link href="/" className="flex items-center gap-1 text-sm text-primary hover:underline">
          View all <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
      <div
        className="relative w-full overflow-hidden cursor-grab active:cursor-grabbing select-none"
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; isDragging.current = false; }}
        onMouseDown={e => onDragStart(e.clientX)}
        onMouseMove={e => { if (isDragging.current) { e.preventDefault(); onDragMove(e.clientX); } }}
        onMouseUp={onDragEnd}
        onTouchStart={e => onDragStart(e.touches[0].clientX)}
        onTouchMove={e => onDragMove(e.touches[0].clientX)}
        onTouchEnd={onDragEnd}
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
  const [downloading, setDownloading] = useState(false);
  const [packages, setPackages] = useState<any[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<any | null>(null);
  const [extrasMode, setExtrasMode] = useState<"addons" | "package">("addons");
  const [selectedDurationId, setSelectedDurationId] = useState<string | null>(null);
  const [customHours, setCustomHours] = useState(4);
  const [tripDate, setTripDate] = useState("");
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [tripPeriod, setTripPeriod] = useState<TripPeriod | null>(null);
  const [overlapNotice, setOverlapNotice] = useState<string | null>(null); // next-day date string
  const [showCalendar, setShowCalendar] = useState(false);
  const [showStickyCalendar, setShowStickyCalendar] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [paySettings, setPaySettings] = useState<{ similarCapacityTolerance?: number; similarPriceTolerance?: number } | null>(null);
  useEffect(() => {
    fetch("/api/packages").then(r => r.json()).then(data => {
      if (Array.isArray(data)) setPackages(data);
    }).catch(() => {});
    fetch("/api/payment-settings").then(r => r.json()).then(d => setPaySettings(d)).catch(() => {});
  }, []);

  // Calendar close-on-outside handled via backdrop (see BookingPanel)

  // Auto-select first duration when trip date is picked; reset when cleared
  useEffect(() => {
    if (tripDate && hasDurationPricing && durationOptions.length > 0 && selectedDurationId === null) {
      setSelectedDurationId(durationOptions[0].id);
    }
    if (!tripDate) {
      setSelectedDurationId(null);
    }
  }, [tripDate]);

  // Reset period & slot when duration type changes
  useEffect(() => {
    setTripPeriod(null);
    setSelectedSlot(null);
  }, [selectedDurationId]);

  // Auto-advance date for overnight (early-AM) slots
  useEffect(() => {
    if (!selectedSlot || !tripDate) { setOverlapNotice(null); return; }
    const h = slotStartHour(selectedSlot);
    if (h < 6) { // midnight → 5:59 AM slots cross into the next day
      const d = new Date(tripDate + "T00:00:00");
      d.setDate(d.getDate() + 1);
      // Use local date parts to avoid UTC conversion shifting the date in non-UTC timezones
      const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      setTripDate(next);
      setOverlapNotice(next);
    } else {
      setOverlapNotice(null);
    }
  }, [selectedSlot]);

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

  // --- Duration-based pricing ---
  const sp = Number(listing.sailingPrice ?? 0);
  const ap = Number(listing.anchoragePrice ?? 0);
  const hasDurationPricing = sp > 0;

  type DurOpt = { id: string; label: string; sub: string; hours: number; price: number };
  const durationOptions: DurOpt[] = [
    ...(listing.hourlyEnabled && sp > 0 ? [{ id: "1h", label: "1 Hour", sub: "Sailing only", hours: 1, price: sp }] : []),
    ...(sp > 0 && ap > 0 ? [{ id: "2h-sa", label: "2 Hours", sub: "1 Sailing + 1 Anchorage", hours: 2, price: sp + ap }] : []),
    ...(sp > 0 ? [{ id: "2h-ss", label: "2 Hours", sub: "Sailing only", hours: 2, price: sp * 2 }] : []),
    ...(sp > 0 && ap > 0 ? [{ id: "3h-ssa", label: "3 Hours", sub: "2 Sailing + 1 Anchorage", hours: 3, price: sp * 2 + ap }] : []),
    ...(sp > 0 && ap > 0 ? [{ id: "3h-1515", label: "3 Hours", sub: "1.5 Sailing + 1.5 Anchorage", hours: 3, price: sp * 1.5 + ap * 1.5 }] : []),
    ...(sp > 0 ? [{ id: "custom", label: "Custom", sub: "4+ hours", hours: 0, price: 0 }] : []),
  ];

  const effectiveDurationId = selectedDurationId ?? (durationOptions[0]?.id ?? null);

  const durationPrice = (() => {
    if (!hasDurationPricing || !effectiveDurationId) return listing.sellingPrice ?? 0;
    if (effectiveDurationId === "custom") {
      const sailH = ap > 0 ? customHours / 2 : customHours;
      const ancH = ap > 0 ? customHours / 2 : 0;
      return sailH * sp + ancH * ap;
    }
    return durationOptions.find(d => d.id === effectiveDurationId)?.price ?? listing.sellingPrice ?? 0;
  })();

  const basePrice = hasDurationPricing ? durationPrice : (listing.sellingPrice ?? 0);
  const grandTotal = basePrice + (extrasMode === "addons" ? extrasTotal : packagePrice);

  // --- Slot picker (dynamic, based on yacht start/end time + selected duration) ---
  // Slot picker:
  // 1-hour → use admin-curated listing.hourlySlots (explicit list); no generation needed
  // 2h/4h/custom → generate dynamically from start/end time when slotsOnlineEnabled
  const is1h = effectiveDurationId === "1h";
  const slotDurationHours = effectiveDurationId === "custom"
    ? customHours
    : (durationOptions.find(d => d.id === effectiveDurationId)?.hours ?? 1);
  const generatedSlots: string[] = is1h
    ? (listing.hourlyEnabled && listing.hourlySlots?.length > 0 ? listing.hourlySlots : [])
    : (listing.slotsOnlineEnabled && listing.slotStartTime && listing.slotEndTime
        ? generateSlots(listing.slotStartTime, listing.slotEndTime, slotDurationHours)
        : []);

  // Pre-compute extras data for reuse in both mobile and desktop panels
  const extrasData = (() => {
    const extras = (listing.linkedExtraChargeables && listing.linkedExtraChargeables.length > 0)
      ? listing.linkedExtraChargeables.map(e => ({ id: String(e.id), icon: e.icon, name: e.name, price: e.price, description: e.description }))
      : (listing.extraChargeable && listing.extraChargeable.length > 0)
        ? listing.extraChargeable.map(raw => { const p = parseExtraItem(raw); return { id: p.name, ...p }; })
        : [];
    return { extras, hasExtras: extras.length > 0, hasPackages: packages.length > 0 };
  })();

  const BookingPanel = () => (
    <div className="space-y-5">
      {/* Trip Date + Duration Picker */}
      <div className="pb-4 border-b border-border/50 space-y-4">

        {/* Trip Date */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">Create Bookings</h3>
            {!tripDate && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-red-500 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full animate-pulse">
                Start here
              </span>
            )}
          </div>
          <div className="relative">
            {/* Transparent backdrop — closes calendar on outside tap/click */}
            {showCalendar && (
              <div
                className="fixed inset-0 z-40"
                onMouseDown={() => setShowCalendar(false)}
                onTouchStart={() => setShowCalendar(false)}
              />
            )}

            {/* Trigger button */}
            <button
              type="button"
              onClick={() => setShowCalendar(v => !v)}
              className={`w-full flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 text-sm transition-all text-left ${
                !tripDate
                  ? "border-accent bg-accent/5 text-muted-foreground shadow-[0_0_0_3px_hsl(43,74%,49%,0.15)] hover:shadow-[0_0_0_4px_hsl(43,74%,49%,0.25)]"
                  : "border-border bg-background text-foreground"
              }`}
            >
              <CalendarDays className={`w-4 h-4 shrink-0 ${!tripDate ? "text-accent" : "text-primary"}`} />
              <span className="flex-1">
                {tripDate
                  ? new Date(tripDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" })
                  : "Select your trip date"}
              </span>
              {tripDate && (
                <span
                  role="button"
                  onClick={e => { e.stopPropagation(); setTripDate(""); setShowCalendar(false); }}
                  className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </span>
              )}
            </button>

            {/* Calendar popover */}
            <AnimatePresence>
              {showCalendar && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 z-50 mt-2 rounded-2xl border border-border bg-card shadow-xl overflow-hidden"
                  onMouseDown={e => e.stopPropagation()}
                  onTouchStart={e => e.stopPropagation()}
                >
                  <MiniCalendar
                    value={tripDate}
                    onChange={setTripDate}
                    onClose={() => setShowCalendar(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Duration Picker */}
        {hasDurationPricing && durationOptions.length > 0 && !!tripDate && (
          <div className="space-y-2">
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">Choose Trip Duration</h3>
            <div className="grid grid-cols-2 gap-2">
              {durationOptions.map(opt => {
                const isSelected = effectiveDurationId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!tripDate}
                    onClick={() => { setSelectedDurationId(opt.id); setSelectedSlot(null); }}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      isSelected
                        ? "border-primary bg-primary/5 shadow-sm shadow-primary/10"
                        : "border-border bg-secondary hover:border-primary/40"
                    }`}
                  >
                    <p className={`text-sm font-bold leading-tight ${isSelected ? "text-primary" : "text-foreground"}`}>{opt.label}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{opt.sub}</p>
                    {opt.id !== "custom" && (
                      <p className={`text-sm font-extrabold mt-1.5 ${isSelected ? "text-primary" : "text-foreground/80"}`}>
                        ₹{opt.price.toLocaleString("en-IN")}
                      </p>
                    )}
                    {opt.id === "custom" && (
                      <p className="text-[11px] text-muted-foreground mt-1 italic">You choose hours</p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Trip Period Selector + Time Slot Picker */}
            {effectiveDurationId && generatedSlots.length > 0 && (
              <div className="rounded-xl border border-border bg-secondary/40 p-4 space-y-4">

                {/* Step 1: pick a period */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    When would you like to go?
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {TRIP_PERIODS.map(period => {
                      const slotsInPeriod = generatedSlots.filter(s => slotMatchesPeriod(s, period.id));
                      const active = tripPeriod === period.id;
                      return (
                        <button
                          key={period.id}
                          type="button"
                          disabled={slotsInPeriod.length === 0}
                          onClick={() => {
                            setTripPeriod(active ? null : period.id);
                            setSelectedSlot(null);
                          }}
                          className={`flex flex-col items-center gap-0.5 py-2.5 px-1 rounded-xl border-2 text-xs font-medium transition-all disabled:opacity-35 disabled:cursor-not-allowed ${
                            active
                              ? "border-accent bg-accent/10 text-foreground"
                              : "border-border bg-background text-foreground hover:border-accent/50"
                          }`}
                        >
                          <span className="text-lg leading-none">{period.emoji}</span>
                          <span className="font-semibold mt-0.5">{period.label}</span>
                          <span className="text-[10px] text-muted-foreground">{period.sub}</span>
                          {slotsInPeriod.length > 0 && (
                            <span className={`text-[10px] mt-0.5 ${active ? "text-accent" : "text-muted-foreground"}`}>
                              {slotsInPeriod.length} slot{slotsInPeriod.length > 1 ? "s" : ""}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 2: filtered slots — only shown after period is chosen */}
                {tripPeriod && (() => {
                  const filtered = generatedSlots.filter(s => slotMatchesPeriod(s, tripPeriod));
                  return (
                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Select Start Time ({slotDurationHours}h slot)
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {filtered.map((slot) => {
                          const active = selectedSlot === slot;
                          return (
                            <button
                              key={slot}
                              type="button"
                              onClick={() => setSelectedSlot(active ? null : slot)}
                              className={`flex items-center justify-center px-3 py-1.5 rounded-full text-xs font-medium border transition-all w-full ${
                                active
                                  ? "bg-accent text-accent-foreground border-accent shadow-sm"
                                  : "bg-background border-border text-foreground hover:border-accent/50"
                              }`}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                      {!selectedSlot && (
                        <p className="text-xs text-amber-500 flex items-center gap-1">⚠ Please select a time slot to continue</p>
                      )}
                      {overlapNotice && (
                        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-800">
                          <span className="text-base leading-none mt-0.5">📅</span>
                          <div>
                            <p className="font-semibold">Date overlap — booking moved to next day</p>
                            <p className="text-amber-700 mt-0.5">
                              This slot crosses midnight. Your booking date has been updated to{" "}
                              <strong>{new Date(overlapNotice + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long" })}</strong>.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Prompt to pick a period when none selected yet */}
                {!tripPeriod && (
                  <p className="text-xs text-muted-foreground text-center">
                    Select a trip period above to see available time slots
                  </p>
                )}
              </div>
            )}

            {/* Custom hours stepper */}
            {effectiveDurationId === "custom" && (
              <div className="bg-secondary rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Select Hours</p>
                    <p className="text-xs text-muted-foreground">Minimum 4 hours</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setCustomHours(h => Math.max(4, h - 1))}
                      className="w-9 h-9 rounded-full border border-border bg-background flex items-center justify-center text-lg font-bold hover:border-primary/60 transition-colors disabled:opacity-40"
                      disabled={customHours <= 4}
                    >−</button>
                    <span className="text-xl font-bold w-8 text-center">{customHours}</span>
                    <button
                      onClick={() => setCustomHours(h => Math.min(12, h + 1))}
                      className="w-9 h-9 rounded-full border border-border bg-background flex items-center justify-center text-lg font-bold hover:border-primary/60 transition-colors disabled:opacity-40"
                      disabled={customHours >= 12}
                    >+</button>
                  </div>
                </div>
                {ap > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Split: {customHours / 2}h sailing + {customHours / 2}h anchorage
                  </p>
                )}
                <div className="pt-1 border-t border-border flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Estimated price</span>
                  <span className="text-lg font-bold text-primary">₹{durationPrice.toLocaleString("en-IN")}</span>
                </div>
              </div>
            )}

            {/* Selected price display */}
            {effectiveDurationId !== "custom" && (
              <div className="flex items-center justify-between px-1">
                <span className="text-xs text-muted-foreground">Trip price</span>
                <span className="text-2xl font-bold text-primary">₹{durationPrice.toLocaleString("en-IN")}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Extras / Packages — shown sequentially: date → duration → slot → extras */}
      {(extrasData.hasExtras || extrasData.hasPackages) && !!tripDate && (!hasDurationPricing || selectedDurationId !== null) && (generatedSlots.length === 0 || !!selectedSlot) && (() => {
        const { extras, hasExtras, hasPackages } = extrasData;
        const showToggle = hasExtras && hasPackages;
        return (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">Enhance Your Experience</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {showToggle ? "Choose individual add-ons or a package — not both." : hasPackages ? "Add a package to your booking." : "Select the add-ons you'd like."}
              </p>
            </div>
            {showToggle && (
              <div className="flex rounded-xl bg-secondary p-1 gap-1 text-sm font-semibold w-full relative">
                {/* Sliding pill */}
                {extrasMode === "addons" ? (
                  <motion.div layoutId="extras-pill" className="absolute inset-y-1 left-1 w-[calc(50%-4px)] bg-card rounded-lg shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 35 }} />
                ) : (
                  <motion.div layoutId="extras-pill" className="absolute inset-y-1 right-1 w-[calc(50%-4px)] bg-card rounded-lg shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 35 }} />
                )}
                <button type="button" onClick={() => { setExtrasMode("addons"); setSelectedPackage(null); }}
                  className={`flex-1 py-2 px-3 rounded-lg z-10 relative transition-colors duration-150 ${extrasMode === "addons" ? "text-foreground" : "text-muted-foreground"}`}>
                  Add-ons {selectedExtras.length > 0 && extrasMode === "addons" && <span className="ml-1 text-xs font-bold text-primary">({selectedExtras.length})</span>}
                </button>
                <button type="button" onClick={() => { setExtrasMode("package"); setSelectedExtras([]); }}
                  className={`flex-1 py-2 px-3 rounded-lg z-10 relative transition-colors duration-150 ${extrasMode === "package" ? "text-foreground" : "text-muted-foreground"}`}>
                  Packages {selectedPackage && extrasMode === "package" && <span className="ml-1 text-xs font-bold text-primary">✓</span>}
                </button>
              </div>
            )}
            {(extrasMode === "addons" || !hasPackages) && hasExtras && (
              <div className="space-y-2">
                {extras.map((item) => {
                  const checked = selectedExtras.includes(item.name);
                  return (
                    <label key={item.id} className={`flex items-center gap-3 cursor-pointer p-3.5 rounded-2xl border-2 transition-all duration-150 ${
                      checked
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border bg-card hover:border-primary/40 hover:bg-secondary/60"
                    }`}>
                      {/* Checkbox */}
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-150 ${
                        checked ? "bg-primary border-primary" : "border-muted-foreground/30 bg-background"
                      }`}>
                        {checked && (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                      <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggleExtra(item.name)} />

                      {/* Icon */}
                      {item.icon && (
                        <span className={`text-xl leading-none flex-shrink-0 transition-transform duration-150 ${checked ? "scale-110" : ""}`}>
                          {item.icon}
                        </span>
                      )}

                      {/* Text */}
                      <div className="flex-1 min-w-0">
                        <span className={`text-sm font-semibold leading-tight ${checked ? "text-primary" : "text-foreground"}`}>
                          {item.name}
                        </span>
                        {item.description && (
                          <p className="text-xs text-muted-foreground leading-relaxed mt-0.5 line-clamp-1">{item.description}</p>
                        )}
                      </div>

                      {/* Price */}
                      {item.price && (
                        <span className={`text-sm font-bold flex-shrink-0 transition-colors ${checked ? "text-primary" : "text-foreground/70"}`}>
                          +₹{Number(item.price).toLocaleString("en-IN")}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
            {(extrasMode === "package" || !hasExtras) && hasPackages && (
              <div className="space-y-3">
                {packages.map((pkg, idx) => {
                  const isSelected = selectedPackage?.id === pkg.id;
                  const accentColors = [
                    { bar: "from-amber-400 to-orange-500", badge: "bg-amber-500", ring: "ring-amber-400", bg: "bg-amber-50 dark:bg-amber-950/20", text: "text-amber-700 dark:text-amber-400", chip: "bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800" },
                    { bar: "from-violet-500 to-purple-600", badge: "bg-violet-500", ring: "ring-violet-400", bg: "bg-violet-50 dark:bg-violet-950/20", text: "text-violet-700 dark:text-violet-400", chip: "bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-800" },
                    { bar: "from-teal-400 to-emerald-500", badge: "bg-teal-500", ring: "ring-teal-400", bg: "bg-teal-50 dark:bg-teal-950/20", text: "text-teal-700 dark:text-teal-400", chip: "bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800" },
                    { bar: "from-rose-400 to-pink-500", badge: "bg-rose-500", ring: "ring-rose-400", bg: "bg-rose-50 dark:bg-rose-950/20", text: "text-rose-700 dark:text-rose-400", chip: "bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800" },
                  ];
                  const color = accentColors[idx % accentColors.length];
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackage(isSelected ? null : pkg)}
                      className={`w-full text-left rounded-2xl border-2 overflow-hidden transition-all duration-200 ${
                        isSelected
                          ? `border-transparent ring-2 ${color.ring} shadow-lg`
                          : "border-border hover:border-border/80 shadow-sm hover:shadow-md"
                      }`}
                    >
                      {/* Coloured top bar */}
                      <div className={`h-1.5 w-full bg-gradient-to-r ${color.bar}`} />

                      <div className={`p-4 ${isSelected ? color.bg : "bg-card"} transition-colors`}>
                        {/* Header row */}
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${isSelected ? `${color.badge} border-transparent` : "border-muted-foreground/30 bg-background"}`}>
                              {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                            <p className={`font-bold text-base leading-tight ${isSelected ? color.text : "text-foreground"}`}>{pkg.name}</p>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <p className={`text-lg font-extrabold ${isSelected ? color.text : "text-primary"}`}>
                              +₹{Number(pkg.price).toLocaleString("en-IN")}
                            </p>
                          </div>
                        </div>

                        {/* Description */}
                        {pkg.description && (
                          <p className="text-xs text-muted-foreground mb-2.5 leading-relaxed pl-7">{pkg.description}</p>
                        )}

                        {/* Included items as checkmark list */}
                        {pkg.includedItems?.length > 0 && (
                          <div className="pl-7 flex flex-wrap gap-1.5">
                            {pkg.includedItems.map((item: string, i: number) => (
                              <span key={i} className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${color.chip}`}>
                                <span className="text-[10px]">✓</span>{item.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}]\s*/u, '')}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Grand Total */}
      <div className="flex items-center justify-between py-3 border-t border-border">
        <span className="text-sm font-semibold text-muted-foreground">Total</span>
        <span className="text-2xl font-bold text-primary">{formatPrice(grandTotal)}</span>
      </div>

      {/* CTA Buttons */}
      <div className="flex flex-col gap-3">
        {(() => {
          const needsSlot = generatedSlots.length > 0;
          const cartDisabled = !tripDate || (hasDurationPricing && selectedDurationId === null) || (needsSlot && !selectedSlot);
          return (
        <button
          disabled={cartDisabled}
          onClick={() => {
            if (cartDisabled) return;
            const linkedExtras = listing.linkedExtraChargeables ?? [];
            const parsedExtras = selectedExtras.map(name => {
              const found = linkedExtras.find(e => e.name === name);
              return { icon: found?.icon ?? "", name, price: found?.price !== undefined ? String(found.price) : "", description: found?.description ?? "", raw: JSON.stringify(found ?? { name }) };
            });
            const durLabel = effectiveDurationId === "custom"
              ? `Custom ${customHours}h`
              : durationOptions.find(d => d.id === effectiveDurationId)?.label ?? "";
            addToCart({ listingId: listing.id, listingName: listing.name, sellingPrice: basePrice, offerPrice: listing.offerPrice ?? null, guests: 0, date: tripDate, duration: hasDurationPricing ? durLabel : undefined, tripTime: selectedSlot ?? undefined, selectedExtras: extrasMode === "addons" ? parsedExtras : [], selectedPackage: extrasMode === "package" && selectedPackage ? { id: selectedPackage.id, name: selectedPackage.name, price: selectedPackage.price, includedItems: selectedPackage.includedItems ?? [] } : null, whatsappNumber: listing.whatsappNumber ?? "", paymentQrUrl: listing.paymentQrUrl ?? "", paymentLink: listing.paymentLink ?? "" });
            navigate("/cart");
          }}
          className={`w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-bold transition-all ${cartDisabled ? "bg-muted text-muted-foreground cursor-not-allowed opacity-50" : "bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90"}`}
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="md:hidden">{selectedExtras.length > 0 ? `Cart · ${selectedExtras.length} add-on${selectedExtras.length > 1 ? 's' : ''}` : "Cart"}</span>
          <span className="hidden md:inline">{selectedExtras.length > 0 ? `Add to Cart · ${selectedExtras.length} add-on${selectedExtras.length > 1 ? 's' : ''}` : "Add to Cart"}</span>
          <span className="ml-2 font-extrabold">({formatPrice(grandTotal)})</span>
        </button>
          );
        })()}
        {tripDate && (
          <a
            href={getWhatsAppLink(listing.whatsappNumber, `Hi, I'm interested in booking the ${listing.name}.` + (selectedExtras.length > 0 ? `\n\nExtra add-ons:\n${selectedExtras.map(e => `- ${e}`).join('\n')}` : ''))}
            target="_blank" rel="noreferrer"
            className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-[#128C7E] text-white rounded-xl font-bold shadow-lg shadow-[#128C7E]/20 hover:bg-[#0f7366] transition-all"
          >
            <MessageCircle className="w-5 h-5" />
            {selectedExtras.length > 0 ? `Chat on WhatsApp (${selectedExtras.length} add-on${selectedExtras.length > 1 ? 's' : ''})` : 'Chat on WhatsApp'}
          </a>
        )}
        {listing.paymentLink && (
          <a href={listing.paymentLink} target="_blank" rel="noreferrer"
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-secondary text-secondary-foreground rounded-xl font-semibold hover:bg-secondary/80 transition-colors">
            <ExternalLink className="w-4 h-4" /> Secure Booking Link
          </a>
        )}
        {listing.paymentQrUrl && (
          <button onClick={() => setShowQr(true)}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-secondary text-secondary-foreground rounded-xl font-semibold hover:bg-secondary/80 transition-colors">
            <QrCode className="w-4 h-4 text-primary" /> View Payment QR
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8">
      {/* Back link */}
      <div className="container mx-auto px-4 py-5">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Fleet
        </Link>
      </div>

      <div className="container mx-auto px-4 max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">

          {/* LEFT: Gallery + Content */}
          <div className="md:col-span-7 space-y-5">
            {/* Gallery */}
            <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-card border border-border shadow-lg">
              {displayImage ? (
                <img src={displayImage} alt={listing.name} className="w-full h-full object-cover" />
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
              {/* Price overlay — bottom right of hero image */}
              {(() => {
                const sp = Number(listing.sailingPrice ?? 0);
                const ap = Number(listing.anchoragePrice ?? 0);
                const isHourly = listing.hourlyEnabled && sp > 0;
                const hasSailing = sp > 0;
                const min2hPrice = ap > 0 ? Math.min(sp + ap, sp * 2) : sp * 2;
                const displayPrice = hasSailing ? min2hPrice : listing.sellingPrice;
                const unit = isHourly ? "/hr" : "/2hrs";
                return (
                  <div className="absolute bottom-4 right-4 bg-black/50 backdrop-blur-md text-white rounded-2xl px-4 py-2 shadow-lg">
                    <p className="text-[10px] font-semibold uppercase tracking-wider opacity-75 leading-none mb-0.5">Starting from</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl font-bold">{formatPrice(displayPrice)}</span>
                      <span className="text-xs opacity-75 font-medium">{unit}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Thumbnails */}
            {allImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1 hide-scrollbar">
                {allImages.map((img, idx) => (
                  <button key={idx} onClick={() => setActiveImage(idx)}
                    className={`relative flex-shrink-0 w-20 md:w-24 aspect-[4/3] rounded-xl overflow-hidden transition-all ${activeImage === idx ? 'ring-2 ring-primary ring-offset-2 scale-95' : 'opacity-60 hover:opacity-100'}`}>
                    <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Yacht name + specs + description */}
            <div className="bg-card rounded-2xl border border-border px-5 py-4 space-y-4">

              {/* Name row + action buttons */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold text-foreground leading-tight">{listing.name}</h1>
                  <p className="flex items-center gap-1 text-sm font-medium text-primary mt-0.5"><MapPin className="w-3.5 h-3.5 shrink-0" /> Goa, India</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      if (downloading) return;
                      setDownloading(true);
                      await new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
                      try { await downloadListingPDF(listing); } finally { setDownloading(false); }
                    }}
                    title="Download PDF brochure"
                    className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                  >
                    {downloading
                      ? <span className="w-3.5 h-3.5 border-2 border-muted-foreground/40 border-t-foreground rounded-full animate-spin" />
                      : <Download className="w-4 h-4" />
                    }
                  </button>
                  <button
                    onClick={() => { if (navigator.share) { navigator.share({ title: listing.name, url: window.location.href }); } else { navigator.clipboard.writeText(window.location.href); } }}
                    className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Specifications chips */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Specifications</p>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary/50 text-sm text-foreground font-medium">
                    <Anchor className="w-3.5 h-3.5 text-primary" /> Yacht
                  </span>
                  {listing.guestCapacity != null && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary/50 text-sm text-foreground font-medium">
                      <Users className="w-3.5 h-3.5 text-primary" /> {listing.guestCapacity} Guests
                    </span>
                  )}
                  {Number(listing.sailingPrice ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary/50 text-sm text-foreground font-medium">
                      <Waves className="w-3.5 h-3.5 text-primary" /> Sailing
                    </span>
                  )}
                  {Number(listing.anchoragePrice ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary/50 text-sm text-foreground font-medium">
                      <Anchor className="w-3.5 h-3.5 text-primary/70" /> Anchorage
                    </span>
                  )}
                  {listing.hourlyEnabled && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-secondary/50 text-sm text-foreground font-medium">
                      <Clock className="w-3.5 h-3.5 text-primary" /> Hourly
                    </span>
                  )}
                </div>
              </div>

              {/* Description */}
              {listing.description && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">Description</p>
                  <div className={`text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed ${!descExpanded ? "line-clamp-4" : ""}`}>
                    {listing.description}
                  </div>
                  {listing.description.length > 180 && (
                    <button
                      onClick={() => setDescExpanded(v => !v)}
                      className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      {descExpanded
                        ? <><ChevronUp className="w-4 h-4" /> Show less</>
                        : <><ChevronDown className="w-4 h-4" /> Show more</>
                      }
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Inclusions — inline outline chips */}
            {listing.inclusions && listing.inclusions.length > 0 && (
              <div className="bg-card rounded-2xl border border-border p-5">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">What's Included</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {listing.inclusions.map((item, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background border border-border text-sm text-foreground font-medium">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Mobile booking panel — replaced by sticky bar on mobile */}
            <div id="booking-panel" className="hidden">
              <BookingPanel />
            </div>

              {/* Social & Media Links */}
              {(listing.videoUrl || listing.reelUrls?.length || listing.instagramUrl || listing.youtubeUrl) && (
                <div className="flex flex-wrap gap-2">
                  {listing.videoUrl && (
                    <a href={listing.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary/80 transition-colors">
                      <PlayCircle className="w-4 h-4 text-primary" /> Watch Video
                    </a>
                  )}
                  {listing.reelUrls?.filter(Boolean).map((url, idx) => (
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
              )}
          </div>
          {/* End left column */}

          {/* RIGHT: Sticky booking panel — desktop/tablet only */}
          <div className="hidden md:block md:col-span-5">
            <div className="md:sticky md:top-24 bg-card rounded-3xl border border-border shadow-xl p-6">
              <BookingPanel />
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

      {/* ── Mobile sticky bottom bar ── */}
      {(() => {
        const sp2 = Number(listing.sailingPrice ?? 0);
        const ap2 = Number(listing.anchoragePrice ?? 0);
        const isHourly2 = listing.hourlyEnabled && sp2 > 0;
        const displayPrice2 = sp2 > 0 ? (ap2 > 0 ? Math.min(sp2 + ap2, sp2 * 2) : sp2 * 2) : (listing.sellingPrice ?? 0);
        const unit2 = isHourly2 ? "/hr" : "/2hrs";
        return (
          <>
            {/* Calendar floating above sticky bar */}
            <AnimatePresence>
              {showStickyCalendar && (
                <>
                  <div
                    className="fixed inset-0 z-[44] md:hidden"
                    onMouseDown={() => setShowStickyCalendar(false)}
                    onTouchStart={() => setShowStickyCalendar(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 16 }}
                    transition={{ duration: 0.18 }}
                    className="fixed bottom-[72px] left-2 right-2 z-[45] md:hidden rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
                    onMouseDown={e => e.stopPropagation()}
                    onTouchStart={e => e.stopPropagation()}
                  >
                    <MiniCalendar
                      value={tripDate}
                      onChange={v => { setTripDate(v); setShowStickyCalendar(false); }}
                      onClose={() => setShowStickyCalendar(false)}
                    />
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* Sticky bar */}
            <div className="fixed bottom-0 left-0 right-0 md:hidden z-[46] bg-card/95 backdrop-blur-sm border-t border-border px-4 py-3 shadow-2xl">
              {tripDate ? (
                /* Date selected — show date chip + Add to Cart */
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowStickyCalendar(v => !v)}
                    className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl border-2 border-border bg-background text-sm font-medium text-foreground"
                  >
                    <CalendarDays className="w-4 h-4 text-primary shrink-0" />
                    <span className="flex-1 text-left">
                      {new Date(tripDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long" })}
                    </span>
                    <X
                      className="w-3.5 h-3.5 text-muted-foreground"
                      onClick={e => { e.stopPropagation(); setTripDate(""); }}
                    />
                  </button>
                  <button
                    onClick={() => {
                      addToCart({
                        listingId: listing.id,
                        listingName: listing.name,
                        sellingPrice: listing.sellingPrice ?? 0,
                        offerPrice: listing.offerPrice ?? null,
                        guests: 0,
                        date: tripDate,
                        duration: undefined,
                        tripTime: undefined,
                        selectedExtras: [],
                        selectedPackage: null,
                        whatsappNumber: listing.whatsappNumber ?? "",
                        paymentQrUrl: listing.paymentQrUrl ?? "",
                        paymentLink: listing.paymentLink ?? "",
                      });
                      navigate("/cart");
                    }}
                    className="flex-shrink-0 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-lg hover:bg-primary/90 transition-colors"
                  >
                    Add to Cart
                  </button>
                </div>
              ) : (
                /* No date — show price + wide Book Now */
                <div className="flex items-center gap-3">
                  <div className="min-w-0 shrink-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground leading-none mb-0.5">From</p>
                    <div className="flex items-baseline gap-0.5">
                      <span className="text-base font-bold text-primary">{formatPrice(displayPrice2)}</span>
                      <span className="text-xs text-muted-foreground font-medium">{unit2}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowStickyCalendar(true)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg hover:bg-primary/90 transition-colors"
                  >
                    Book Now
                  </button>
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* Similar Yachts */}
      {(() => {
        if (!listing || !allListings || allListings.length <= 1) return null;

        const manualIds: number[] = (listing as any).similarYachtIds ?? [];
        let similar: typeof allListings;

        if (manualIds.length > 0) {
          // Priority 1: manually linked yachts (in the order specified)
          similar = manualIds
            .map(id => allListings.find(l => l.id === id))
            .filter((l): l is NonNullable<typeof l> => !!l);
        } else {
          // Priority 2: auto-match using admin-defined tolerances
          const capTol = paySettings?.similarCapacityTolerance ?? 2;
          const priceTol = paySettings?.similarPriceTolerance ?? 5000;
          const price = listing.sellingPrice ?? 0;
          const capacity = listing.guestCapacity ?? 0;

          similar = allListings
            .filter(l => l.id !== listing.id)
            .filter(l => {
              const capMatch = !capacity || !l.guestCapacity ||
                Math.abs((l.guestCapacity ?? 0) - capacity) <= capTol;
              const priceMatch = Math.abs((l.sellingPrice ?? 0) - price) <= priceTol;
              return capMatch && priceMatch;
            })
            .slice(0, 8);
        }

        if (similar.length === 0) return null;

        return <SimilarStrip similar={similar} />;
      })()}
    </div>
  );
}
