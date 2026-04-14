import { useGetListings } from "@workspace/api-client-react";
import { ListingCard } from "@/components/ListingCard";
import { Search, Share, Check, Phone, Anchor } from "lucide-react";
import { toast } from "sonner";
import { FaWhatsapp } from "react-icons/fa";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useSEO } from "@/hooks/use-seo";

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
    fetch("/api/payment-settings").then(r => r.json()).then(d => { setPhones({ phone1: d.bookingPhone1 || "", phone2: d.bookingPhone2 || "" }); setInquiryWhatsapp(d.inquiryWhatsapp || ""); setHeroVideoUrl(d.heroVideoUrl || ""); }).catch(() => {});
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
      {/* Hero Section */}
      <section className="relative w-full h-[55vh] min-h-[360px] flex items-center justify-center overflow-hidden">
        {/* Mobile share button — top-right of banner */}
        <button
          onClick={handleCopy}
          className="sm:hidden absolute top-3 right-3 z-20 w-10 h-10 flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/30 transition-colors"
          title="Share"
        >
          {copied ? <Check className="w-5 h-5 text-green-400" /> : <Share className="w-5 h-5" />}
        </button>

        {/* Mobile phone numbers — centred in the top row (share btn is top-right) */}
        {(phones.phone1 || phones.phone2) && (
          <div className="sm:hidden absolute top-6 left-0 right-0 z-20 flex items-center justify-center pl-4 pr-14 gap-3">
            <Phone className="w-5 h-5 text-white shrink-0" />
            {phones.phone1 && (
              <a href={`tel:${phones.phone1}`} className="font-extrabold text-lg text-white hover:text-white/80 transition-colors">
                {phones.phone1}
              </a>
            )}
            {phones.phone2 && (
              <>
                <FaWhatsapp className="w-5 h-5 text-white shrink-0" />
                <a
                  href={`https://wa.me/${phones.phone2.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-extrabold text-lg text-white hover:text-white/80 transition-colors"
                >
                  {phones.phone2}
                </a>
              </>
            )}
          </div>
        )}
        {/* Cinematic video background */}
        {heroVideoUrl ? (
          <video
            key={heroVideoUrl}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover z-0"
            src={heroVideoUrl}
          />
        ) : (
          <div className="absolute inset-0 z-0 bg-gradient-to-b from-slate-800 via-slate-700/80 to-background/60" />
        )}
        {/* Cinematic dark overlay — always on top of video */}
        <div className="absolute inset-0 z-[1] bg-gradient-to-b from-black/60 via-black/40 to-black/70" />
        
        <div className="relative z-10 text-center px-4 w-full max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold text-white mb-6 drop-shadow-lg">
              Discover Ultimate <span className="text-accent">Luxury</span> with Goa Yacht Booking
            </h1>
            
            <div className="relative max-w-xl mx-auto group">
              <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-accent transition-colors">
                <Search className="w-5 h-5" />
              </div>
              <input 
                type="text" 
                placeholder="Search by yacht or cruise name..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-accent focus:bg-white/20 transition-all shadow-xl"
              />
            </div>

          </motion.div>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="py-10 px-4 flex-grow">
        <div className="container mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-display font-bold text-foreground">Featured Yachts</h2>
            <div className="h-px bg-border flex-grow ml-8 hidden md:block"></div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="bg-card rounded-2xl aspect-[3/4] animate-pulse border border-border"></div>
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
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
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
