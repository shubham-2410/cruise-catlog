import { Link, useLocation } from "wouter";
import { PlayCircle, MessageCircle, ChevronRight, Anchor, Share2, Users, Download } from "lucide-react";
import type { Listing } from "@workspace/api-client-react";
import { formatPrice, getWhatsAppLink, getShareWhatsAppLink } from "@/lib/utils";
import { useState } from "react";
import { downloadListingPDF } from "@/lib/downloadPDF";
import { useCart } from "@/context/CartContext";

interface ListingCardProps {
  listing: Listing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [, navigate] = useLocation();
  const { addToCart } = useCart();

  const hasOffer = listing.offerPrice && listing.offerPrice > listing.sellingPrice;

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    try {
      await downloadListingPDF(listing);
    } finally {
      setDownloading(false);
    }
  };

  const stopBubble = (e: React.MouseEvent) => e.stopPropagation();
  
  return (
    <div
      className="group flex flex-col bg-card rounded-2xl overflow-hidden border border-border shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
      onClick={() => navigate(`/listing/${listing.id}`)}
    >
      {/* Image Carousel Area */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {listing.photos && listing.photos.length > 0 ? (
          <img 
            src={listing.photos[activeImage]} 
            alt={listing.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <Anchor className="w-12 h-12 opacity-20" />
          </div>
        )}
        
        {/* Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {hasOffer && (
            <span className="px-3 py-1 bg-accent text-accent-foreground text-xs font-bold rounded-full shadow-md backdrop-blur-md">
              Special Offer
            </span>
          )}
        </div>

        {/* Download PDF button */}
        <button
          onClick={handleDownload}
          title="Download as PDF"
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-primary transition-all shadow-md opacity-70 group-hover:opacity-100"
        >
          {downloading
            ? <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            : <Download className="w-3.5 h-3.5" />
          }
        </button>

        {/* Thumbnail Indicators */}
        {listing.photos && listing.photos.length > 1 && (
          <div className="absolute bottom-3 left-0 w-full flex justify-center gap-1.5 z-10">
            {listing.photos.slice(0, 5).map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveImage(idx); }}
                className={`w-2 h-2 rounded-full transition-all ${activeImage === idx ? 'bg-white w-4' : 'bg-white/50 hover:bg-white/80'}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="p-5 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-display text-xl font-bold text-foreground line-clamp-1">
            {listing.name}
          </h3>
          <div className="flex gap-2 shrink-0 ml-2">
            {listing.videoUrl && (
              <a href={listing.videoUrl} target="_blank" rel="noreferrer" onClick={stopBubble} className="text-muted-foreground hover:text-accent transition-colors" title="Watch Video">
                <PlayCircle className="w-5 h-5" />
              </a>
            )}
            {listing.whatsappNumber && (
              <a href={getWhatsAppLink(listing.whatsappNumber, `Hi, I'm interested in the ${listing.name}.`)} target="_blank" rel="noreferrer" onClick={stopBubble} className="text-muted-foreground hover:text-green-500 transition-colors" title="Contact on WhatsApp">
                <MessageCircle className="w-5 h-5" />
              </a>
            )}
            <a
              href={getShareWhatsAppLink(listing)}
              target="_blank"
              rel="noreferrer"
              onClick={stopBubble}
              className="text-muted-foreground hover:text-green-600 transition-colors"
              title="Share this listing on WhatsApp"
            >
              <Share2 className="w-5 h-5" />
            </a>
          </div>
        </div>

        {/* Pricing */}
        {(() => {
          const sp = Number(listing.sailingPrice ?? 0);
          const ap = Number(listing.anchoragePrice ?? 0);
          const isHourly = listing.hourlyEnabled && sp > 0;
          const hasSailing = sp > 0;
          // Minimum 2-hour price: cheaper of (sail+anchor) vs (sail×2)
          const min2hPrice = ap > 0 ? Math.min(sp + ap, sp * 2) : sp * 2;
          return (
            <div className="mt-auto pt-4 flex items-end justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">
                  Starting from
                </p>
                {listing.guestCapacity != null && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-2">
                    <Users className="w-4 h-4 text-primary shrink-0" />
                    <span>{listing.guestCapacity} Guests</span>
                  </div>
                )}
                {isHourly ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-primary">{formatPrice(sp)}</span>
                    <span className="text-sm text-muted-foreground font-medium">/hr</span>
                  </div>
                ) : hasSailing ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-primary">{formatPrice(min2hPrice)}</span>
                    <span className="text-sm text-muted-foreground font-medium">/2hrs</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-primary">
                      {formatPrice(listing.sellingPrice)}
                    </span>
                    {hasOffer && (
                      <span className="text-sm text-muted-foreground line-through decoration-destructive/50">
                        {formatPrice(listing.offerPrice!)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link 
            href={`/listing/${listing.id}`}
            onClick={stopBubble}
            className="flex items-center justify-center px-4 py-2.5 bg-secondary text-secondary-foreground rounded-xl text-sm font-semibold hover:bg-secondary/80 transition-colors"
          >
            View Details
          </Link>
          <button
            onClick={(e) => {
              stopBubble(e);
              addToCart({
                listingId: listing.id,
                listingName: listing.name,
                sellingPrice: listing.sellingPrice,
                offerPrice: listing.offerPrice ?? null,
                guests: 1,
                date: "",
                selectedExtras: [],
                selectedPackage: null,
                whatsappNumber: listing.whatsappNumber ?? "",
                paymentQrUrl: listing.paymentQrUrl ?? "",
                paymentLink: listing.paymentLink ?? "",
              });
              navigate("/cart");
            }}
            className="flex items-center justify-center gap-1 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 shadow-md hover:shadow-lg transition-all group/btn"
          >
            Book Now
            <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}
