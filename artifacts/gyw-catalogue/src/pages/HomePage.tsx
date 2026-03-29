import { useGetListings } from "@workspace/api-client-react";
import { ListingCard } from "@/components/ListingCard";
import { Anchor, Search, Share2 } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";

function shareCatalogOnWhatsApp() {
  const url = window.location.href;
  const message = `🛥️ *GYW Yacht & Cruise Catalogue*\n\nExplore our exclusive collection of premium yachts and cruise experiences.\n\n👉 Browse the full catalog:\n${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
}

export default function HomePage() {
  const { data: listings, isLoading, error } = useGetListings();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredListings = listings?.filter(l => 
    l.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Hero Section */}
      <section className="relative w-full h-[50vh] min-h-[400px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-yacht.png`} 
            alt="Luxury Yacht" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-background"></div>
        </div>
        
        <div className="relative z-10 text-center px-4 w-full max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold text-white mb-6 drop-shadow-lg">
              Discover Ultimate <span className="text-accent">Luxury</span>
            </h1>
            <p className="text-lg md:text-xl text-white/90 font-medium mb-10 max-w-2xl mx-auto drop-shadow-md">
              Explore our exclusive collection of premium yachts and curated cruise experiences.
            </p>
            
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

            <div className="mt-6">
              <button
                onClick={shareCatalogOnWhatsApp}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white rounded-full font-semibold shadow-lg hover:bg-[#20bd5a] hover:-translate-y-0.5 transition-all"
              >
                <Share2 className="w-4 h-4" /> Share Catalog on WhatsApp
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="py-20 px-4 flex-grow">
        <div className="container mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-3xl font-display font-bold text-foreground">Featured Fleet</h2>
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
                  <ListingCard listing={listing} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
