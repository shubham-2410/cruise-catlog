import { useGetListings } from "@workspace/api-client-react";
import { ListingCard } from "@/components/ListingCard";
import { Search, Share, Check, Phone } from "lucide-react";
import { toast } from "sonner";
import { FaWhatsapp } from "react-icons/fa";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useSEO } from "@/hooks/use-seo";
import { Anchor } from "lucide-react";

export default function HomePage() {
  const { data: listings, isLoading, error } = useGetListings();
  const [searchTerm, setSearchTerm] = useState("");
  const [copied, setCopied] = useState(false);
  const [phones, setPhones] = useState<{ phone1?: string; phone2?: string }>({});
  const [inquiryWhatsapp, setInquiryWhatsapp] = useState("");
  const [heroVideoUrl, setHeroVideoUrl] = useState("");
  const [seoSettings, setSeoSettings] = useState<{ siteTitle?: string; siteDescription?: string; siteKeywords?: string[]; ogImage?: string | null } | null>(null);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }

  useEffect(() => {
    fetch("/api/seo-settings").then(r => r.json()).then(setSeoSettings).catch(() => {});
    fetch("/api/payment-settings").then(r => r.json()).then(d => {
      setPhones({ phone1: d.bookingPhone1 || "", phone2: d.bookingPhone2 || "" });
      setInquiryWhatsapp(d.inquiryWhatsapp || "");
      setHeroVideoUrl(d.heroVideoUrl || "");
    }).catch(() => {});
  }, []);

  useSEO({
    title: seoSettings?.siteTitle || "GYW Catalogues | Goa Yacht World",
    description: seoSettings?.siteDescription || "Book luxury yachts and cruise experiences in Goa. Explore our fleet of premium yachts for private charters, sunset cruises, and special occasions.",
    keywords: seoSettings?.siteKeywords && seoSettings.siteKeywords.length > 0 ? seoSettings.siteKeywords : ["goa yacht rental", "luxury yacht goa", "yacht charter goa", "sunset cruise goa", "private yacht booking goa"],
    ogImage: seoSettings?.ogImage || undefined,
    canonicalUrl: window.location.origin,
  });

  const filteredListings = listings?.filter(l => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      l.name.toLowerCase().includes(q) ||
      (l.description ?? "").toLowerCase().includes(q) ||
      (l.seoKeywords ?? []).some(kw => kw.toLowerCase().includes(q))
    );
  }) || [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Hero Section ── */}
      <section className="relative w-full h-[60vh] min-h-[420px] flex flex-col items-center justify-center overflow-hidden">

        {/* Background: video or rich gradient */}
        {heroVideoUrl ? (
          <video
            key={heroVideoUrl}
            autoPlay loop muted playsInline
            className="absolute inset-0 w-full h-full object-cover z-0"
            src={heroVideoUrl}
          />
        ) : (
          <>
            {/* Multi-layer gradient */}
            <div className="absolute inset-0 z-0"
              style={{ background: "linear-gradient(160deg, #0a1628 0%, #0d2545 30%, #0f3460 60%, #1a1a2e 100%)" }}
            />
            {/* Radial glow — golden centre */}
            <div className="absolute inset-0 z-0"
              style={{ background: "radial-gradient(ellipse 80% 50% at 50% 60%, rgba(202,160,68,0.12) 0%, transparent 70%)" }}
            />
            {/* Animated shimmer orbs */}
            <div className="absolute top-[15%] left-[10%] w-72 h-72 rounded-full z-0 blur-3xl opacity-20 animate-pulse"
              style={{ background: "radial-gradient(circle, #1a6eb5, transparent)" }} />
            <div className="absolute bottom-[10%] right-[8%] w-56 h-56 rounded-full z-0 blur-3xl opacity-15 animate-pulse"
              style={{ background: "radial-gradient(circle, #caa044, transparent)", animationDelay: "1.2s" }} />
            {/* Diagonal light ray */}
            <div className="absolute inset-0 z-0 opacity-10"
              style={{ background: "linear-gradient(115deg, transparent 40%, rgba(202,160,68,0.4) 50%, transparent 60%)" }} />
          </>
        )}

        {/* Always-on dark overlay */}
        <div className="absolute inset-0 z-[1] bg-gradient-to-b from-black/50 via-black/30 to-black/65" />

        {/* Wave divider at bottom */}
        <div className="absolute bottom-0 left-0 right-0 z-[2] leading-none">
          <svg viewBox="0 0 1440 60" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" className="w-full h-12 md:h-16">
            <path d="M0,40 C360,80 1080,0 1440,40 L1440,60 L0,60 Z" fill="hsl(var(--background))" />
          </svg>
        </div>

        {/* Contact pill — top of hero */}
        {(phones.phone1 || phones.phone2) && (
          <div className="absolute top-4 left-0 right-0 z-10 flex items-center justify-center gap-2 px-4">
            <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 shadow-lg">
              {phones.phone1 && (
                <a href={`tel:${phones.phone1}`}
                  className="flex items-center gap-1.5 text-white font-semibold text-sm hover:text-accent transition-colors">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  {phones.phone1}
                </a>
              )}
              {phones.phone1 && phones.phone2 && (
                <span className="w-px h-4 bg-white/30" />
              )}
              {phones.phone2 && (
                <a href={`https://wa.me/${phones.phone2.replace(/\D/g, "")}`}
                  target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 text-white font-semibold text-sm hover:text-[#25D366] transition-colors">
                  <FaWhatsapp className="w-3.5 h-3.5 shrink-0" />
                  {phones.phone2}
                </a>
              )}
            </div>
            {/* Share button */}
            <button onClick={handleCopy}
              className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/25 transition-colors"
              title="Share">
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Share className="w-4 h-4" />}
            </button>
          </div>
        )}

        {/* Hero content */}
        <div className="relative z-10 text-center px-4 w-full max-w-3xl mx-auto mt-6">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          >
            {/* Eyebrow tag */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/20 border border-accent/40 text-accent text-xs font-semibold uppercase tracking-widest mb-5">
              <Anchor className="w-3 h-3" />
              Goa Yacht World
            </div>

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
      </section>

      {/* ── Catalog Section ── */}
      <section className="py-10 px-4 flex-grow">
        <div className="container mx-auto max-w-7xl">
          <div className="flex items-center gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground whitespace-nowrap">
              {searchTerm ? "Search Results" : "Featured Yachts"}
            </h2>
            <div className="h-px bg-border flex-grow" />
            {searchTerm && (
              <span className="text-sm text-muted-foreground whitespace-nowrap">{filteredListings.length} found</span>
            )}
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
              <Anchor className="w-16 h-16 text-muted mb-4" />
              <h3 className="text-xl font-bold text-foreground mb-2">No listings found</h3>
              <p className="text-muted-foreground">Try adjusting your search criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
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
        </div>
      </section>
    </div>
  );
}
