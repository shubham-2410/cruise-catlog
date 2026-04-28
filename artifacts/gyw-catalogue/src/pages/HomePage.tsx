import { useGetListings } from "@workspace/api-client-react";
import { ListingCard } from "@/components/ListingCard";
import { Search, ChevronLeft, ChevronRight, Instagram, Facebook, Youtube, Phone, Mail, MapPin, Anchor as AnchorIcon } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useSEO } from "@/hooks/use-seo";

export default function HomePage() {
  const { data: listings, isLoading, error } = useGetListings();
  const [searchTerm, setSearchTerm] = useState("");
  const [inquiryWhatsapp, setInquiryWhatsapp] = useState("");
  const [heroVideoUrl, setHeroVideoUrl] = useState("");
  const [bannerImages, setBannerImages] = useState<string[]>([]);
  const [slideDuration, setSlideDuration] = useState(4);
  const [slideIdx, setSlideIdx] = useState(0);
  const slideTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [seoSettings, setSeoSettings] = useState<{ siteTitle?: string; siteDescription?: string; siteKeywords?: string[]; ogImage?: string | null; instagramUrl?: string | null; facebookUrl?: string | null; youtubeUrl?: string | null } | null>(null);

  useEffect(() => {
    fetch("/api/seo-settings").then(r => r.json()).then(setSeoSettings).catch(() => {});
    fetch("/api/payment-settings").then(r => r.json()).then(d => {
      setInquiryWhatsapp(d.inquiryWhatsapp || "");
      setHeroVideoUrl(d.heroVideoUrl || "");
      setSlideDuration(d.bannerSlideDuration ?? 4);
      try {
        const imgs: string[] = JSON.parse(d.bannerImages || "[]");
        setBannerImages(imgs.filter(Boolean));
      } catch { setBannerImages([]); }
    }).catch(() => {});
  }, []);

  // Auto-advance banner slideshow
  useEffect(() => {
    if (bannerImages.length <= 1) return;
    slideTimer.current = setInterval(() => {
      setSlideIdx(i => (i + 1) % bannerImages.length);
    }, slideDuration * 1000);
    return () => { if (slideTimer.current) clearInterval(slideTimer.current); };
  }, [bannerImages, slideDuration]);

  const goSlide = (dir: 1 | -1) => {
    if (slideTimer.current) clearInterval(slideTimer.current);
    setSlideIdx(i => (i + dir + bannerImages.length) % bannerImages.length);
    slideTimer.current = setInterval(() => {
      setSlideIdx(i => (i + 1) % bannerImages.length);
    }, slideDuration * 1000);
  };

  useSEO({
    title: seoSettings?.siteTitle || "GYW Catalogues | Goa Yacht World",
    description: seoSettings?.siteDescription || "Book luxury yachts and cruise experiences in Goa. Explore our fleet of premium yachts for private charters, sunset cruises, and special occasions.",
    keywords: seoSettings?.siteKeywords && seoSettings.siteKeywords.length > 0 ? seoSettings.siteKeywords : ["goa yacht rental", "luxury yacht goa", "yacht charter goa", "sunset cruise goa", "private yacht booking goa"],
    ogImage: seoSettings?.ogImage || undefined,
    canonicalUrl: window.location.origin,
  });

  const [sortOrder, setSortOrder] = useState<"" | "asc" | "desc">("");

  const filteredListings = (listings?.filter(l => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      l.name.toLowerCase().includes(q) ||
      (l.description ?? "").toLowerCase().includes(q) ||
      (l.seoKeywords ?? []).some(kw => kw.toLowerCase().includes(q))
    );
  }) || []).slice().sort((a, b) => {
    if (!sortOrder) return 0;
    const effectivePrice = (l: typeof a) => {
      const sp = Number(l.sailingPrice ?? 0);
      const ap = Number(l.anchoragePrice ?? 0);
      if (sp > 0) return ap > 0 ? Math.min(sp + ap, sp * 2) : sp * 2;
      return Number(l.sellingPrice ?? 0);
    };
    const pa = effectivePrice(a);
    const pb = effectivePrice(b);
    return sortOrder === "asc" ? pa - pb : pb - pa;
  });

  const hasBannerImages = bannerImages.length > 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Hero Section ── */}
      <section className="relative w-full h-[60vh] min-h-[420px] flex flex-col items-center justify-center overflow-hidden">

        {/* ── Background layer ── */}
        {heroVideoUrl ? (
          <>
            {/* Video: shown only on desktop (md+). Slideshow shown on mobile if available */}
            <video
              key={heroVideoUrl}
              autoPlay loop muted playsInline
              className="absolute inset-0 w-full h-full object-cover z-0 hidden md:block"
              src={heroVideoUrl}
            />
            {/* On mobile show slideshow or gradient behind the video hiding it */}
            {hasBannerImages ? (
              bannerImages.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  className={`absolute inset-0 w-full h-full object-cover z-0 md:hidden transition-opacity duration-700 ${i === slideIdx ? "opacity-100" : "opacity-0"}`}
                />
              ))
            ) : (
              <div className="absolute inset-0 z-0 md:hidden bg-primary" />
            )}
          </>
        ) : hasBannerImages ? (
          /* Banner slideshow — shown when no video */
          bannerImages.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              className={`absolute inset-0 w-full h-full object-cover z-0 transition-opacity duration-700 ${i === slideIdx ? "opacity-100" : "opacity-0"}`}
            />
          ))
        ) : (
          /* Logo-colour fallback: deep navy + gold accent (matches GYW logo palette) */
          <>
            <div className="absolute inset-0 z-0" style={{ background: "hsl(222,47%,10%)" }} />
            <div className="absolute inset-0 z-0"
              style={{ background: "linear-gradient(160deg, hsl(222,52%,18%) 0%, hsl(222,47%,8%) 100%)" }} />
            <div className="absolute inset-0 z-0"
              style={{ background: "radial-gradient(ellipse 90% 55% at 50% 105%, rgba(202,160,68,0.35) 0%, transparent 65%)" }} />
          </>
        )}

        {/* Overlay */}
        <div className={`absolute inset-0 z-[1] ${(heroVideoUrl || hasBannerImages) ? "bg-black/45" : "bg-black/10"}`} />

        {/* Slideshow nav arrows (only when banner images and multiple slides) */}
        {hasBannerImages && bannerImages.length > 1 && (
          <>
            <button
              onClick={() => goSlide(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/55 transition-all"
              aria-label="Previous banner"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => goSlide(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/55 transition-all"
              aria-label="Next banner"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            {/* Dot indicators */}
            <div className="absolute bottom-16 left-0 right-0 z-20 flex justify-center gap-2">
              {bannerImages.map((_, i) => (
                <button
                  key={i}
                  onClick={() => { if (slideTimer.current) clearInterval(slideTimer.current); setSlideIdx(i); }}
                  className={`h-1.5 rounded-full transition-all ${i === slideIdx ? "bg-white w-5" : "bg-white/50 w-1.5"}`}
                />
              ))}
            </div>
          </>
        )}

        {/* Wave divider at bottom */}
        <div className="absolute bottom-0 left-0 right-0 z-[2] leading-none">
          <svg viewBox="0 0 1440 60" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" className="w-full h-12 md:h-16">
            <path d="M0,40 C360,80 1080,0 1440,40 L1440,60 L0,60 Z" fill="hsl(var(--background))" />
          </svg>
        </div>

        {/* Hero content */}
        <div className="relative z-10 text-center px-4 w-full max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          >
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-display font-bold text-white mb-4 leading-tight drop-shadow-xl">
              Discover Ultimate{" "}
              <span className="text-accent italic">Luxury</span>{" "}
              <br className="hidden sm:block" />
              with Goa Yacht Booking
            </h1>

            <p className="text-white/70 text-sm sm:text-base mb-7 max-w-lg mx-auto">
              Private charters · Sunset cruises · Special occasions
            </p>

            {/* Search bar */}
            <div className="relative max-w-xl mx-auto group">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-white/50 group-focus-within:text-accent transition-colors">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                placeholder="Search yacht or cruise name…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/12 backdrop-blur-xl border border-white/25 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-accent focus:bg-white/20 transition-all shadow-2xl text-sm"
              />
            </div>

          </motion.div>
        </div>

        {/* Social icons — pinned to bottom of hero, above the wave */}
        {(seoSettings?.instagramUrl || seoSettings?.facebookUrl || seoSettings?.youtubeUrl) && (
          <div className="absolute bottom-14 left-0 right-0 z-[3] flex items-center justify-center gap-4">
            {seoSettings?.instagramUrl && (
              <a href={seoSettings.instagramUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center w-11 h-11 rounded-full bg-white/10 border border-white/25 backdrop-blur-xl text-white shadow-lg hover:bg-gradient-to-br hover:from-pink-500 hover:via-rose-500 hover:to-amber-500 hover:border-transparent hover:scale-110 transition-all duration-300"
                aria-label="Instagram">
                <Instagram className="w-5 h-5 drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
              </a>
            )}
            {seoSettings?.facebookUrl && (
              <a href={seoSettings.facebookUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center w-11 h-11 rounded-full bg-white/10 border border-white/25 backdrop-blur-xl text-white shadow-lg hover:bg-blue-600 hover:border-transparent hover:scale-110 transition-all duration-300"
                aria-label="Facebook">
                <Facebook className="w-5 h-5 drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
              </a>
            )}
            {seoSettings?.youtubeUrl && (
              <a href={seoSettings.youtubeUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center w-11 h-11 rounded-full bg-white/10 border border-white/25 backdrop-blur-xl text-white shadow-lg hover:bg-red-600 hover:border-transparent hover:scale-110 transition-all duration-300"
                aria-label="YouTube">
                <Youtube className="w-5 h-5 drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
              </a>
            )}
          </div>
        )}
      </section>

      {/* ── Catalog Section ── */}
      <section className="py-10 px-4 sm:px-6 lg:px-8 xl:px-10 flex-grow">
          <div className="flex items-center gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground whitespace-nowrap">
              {searchTerm ? "Search Results" : "Featured Yachts"}
            </h2>
            <div className="h-px bg-border flex-grow" />
            {searchTerm && (
              <span className="text-sm text-muted-foreground whitespace-nowrap">{filteredListings.length} found</span>
            )}
            <select
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value as "" | "asc" | "desc")}
              className="text-sm border border-border rounded-lg px-3 py-1.5 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer whitespace-nowrap"
            >
              <option value="">Sort by Price</option>
              <option value="asc">Price: Low to High</option>
              <option value="desc">Price: High to Low</option>
            </select>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="bg-card rounded-2xl aspect-[3/4] animate-pulse border border-border" />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-20 text-destructive">
              Failed to load catalog. Please try again later.
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="text-center py-32 flex flex-col items-center">
              <AnchorIcon className="w-16 h-16 text-muted mb-4" />
              <h3 className="text-xl font-bold text-foreground mb-2">No listings found</h3>
              <p className="text-muted-foreground">Try adjusting your search criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredListings.map((listing, idx) => (
                <motion.div
                  key={listing.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: idx * 0.08 }}
                >
                  <ListingCard listing={listing} bookingWhatsapp={inquiryWhatsapp} />
                </motion.div>
              ))}
            </div>
          )}
      </section>

      {/* Footer */}
      <footer className="bg-primary text-primary-foreground mt-auto">
        {/* Main footer grid */}
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

            {/* Brand column */}
            <div className="lg:col-span-1 space-y-4">
              <div className="flex items-center gap-2">
                <AnchorIcon className="w-6 h-6 text-accent shrink-0" />
                <span className="font-display text-xl font-bold tracking-tight">Goa Yacht World</span>
              </div>
              <p className="text-sm text-primary-foreground/70 leading-relaxed">
                Luxury yacht charters, sunset cruises &amp; private boat experiences along the stunning Goa coastline.
              </p>
              {/* Social icons */}
              <div className="flex items-center gap-3 pt-1">
                <a href="https://www.instagram.com/goayachtworld" target="_blank" rel="noreferrer"
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-primary-foreground/10 hover:bg-accent hover:text-accent-foreground transition-all">
                  <Instagram className="w-4 h-4" />
                </a>
                <a href="https://www.facebook.com/goayachtworld" target="_blank" rel="noreferrer"
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-primary-foreground/10 hover:bg-accent hover:text-accent-foreground transition-all">
                  <Facebook className="w-4 h-4" />
                </a>
                <a href="https://www.youtube.com/@goayachtworld" target="_blank" rel="noreferrer"
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-primary-foreground/10 hover:bg-accent hover:text-accent-foreground transition-all">
                  <Youtube className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-accent">Quick Links</h4>
              <ul className="space-y-2.5 text-sm text-primary-foreground/75">
                <li><a href="/" className="hover:text-accent transition-colors">Home</a></li>
                <li><a href="/#fleet" className="hover:text-accent transition-colors">Our Fleet</a></li>
                <li><a href="/cart" className="hover:text-accent transition-colors">My Cart</a></li>
                <li><a href="/my-bookings" className="hover:text-accent transition-colors">My Bookings</a></li>
                <li><a href="https://www.goayachtworld.com" target="_blank" rel="noreferrer" className="hover:text-accent transition-colors">Main Website</a></li>
              </ul>
            </div>

            {/* Experiences */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-accent">Experiences</h4>
              <ul className="space-y-2.5 text-sm text-primary-foreground/75">
                <li>Sunset Cruises</li>
                <li>Private Yacht Charter</li>
                <li>Corporate Events</li>
                <li>Anniversary &amp; Celebrations</li>
                <li>Fishing Trips</li>
              </ul>
            </div>

            {/* Contact */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-accent">Contact Us</h4>
              <ul className="space-y-3 text-sm text-primary-foreground/75">
                <li>
                  <a href="tel:+919876543210" className="flex items-start gap-2.5 hover:text-accent transition-colors">
                    <Phone className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>+91 98765 43210</span>
                  </a>
                </li>
                <li>
                  <a href="mailto:info@goayachtworld.com" className="flex items-start gap-2.5 hover:text-accent transition-colors">
                    <Mail className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>info@goayachtworld.com</span>
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-accent" />
                  <span>Panaji, Goa, India — 403 001</span>
                </li>
              </ul>
            </div>

          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-primary-foreground/10">
          <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-primary-foreground/50">
            <p>&copy; 2026 Goayachtworld. All rights reserved.</p>
            <p>Unit of <a href="https://www.goayachtworld.com" target="_blank" rel="noreferrer" className="hover:text-accent transition-colors underline underline-offset-2">www.goayachtworld.com</a></p>
          </div>
        </div>
      </footer>
    </div>
  );
}
