import { Link, useLocation } from "wouter";
import { PlayCircle, MessageCircle, Anchor, Share2, Users, X, CalendarDays, Copy, Check, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import type { Listing } from "@workspace/api-client-react";
import { formatPrice, getWhatsAppLink, getShareWhatsAppLink } from "@/lib/utils";
import { useState, useRef } from "react";
interface ListingCardProps {
  listing: Listing;
  bookingWhatsapp?: string;
}

export function ListingCard({ listing, bookingWhatsapp }: ListingCardProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingName, setBookingName] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingGuests, setBookingGuests] = useState("");
  const [, navigate] = useLocation();

  const hasOffer = listing.offerPrice && listing.offerPrice > listing.sellingPrice;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const slug = listing.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const url = `${window.location.origin}/listing/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const stopBubble = (e: React.MouseEvent) => e.stopPropagation();

  const photos = listing.photos ?? [];
  const totalPhotos = photos.length;

  const dragStartX = useRef<number | null>(null);
  const dragMoved = useRef(false);
  const SWIPE_THRESHOLD = 40;

  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImage(i => (i - 1 + totalPhotos) % totalPhotos);
  };

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImage(i => (i + 1) % totalPhotos);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    dragStartX.current = e.clientX;
    dragMoved.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 8) dragMoved.current = true;
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    if (Math.abs(delta) >= SWIPE_THRESHOLD && totalPhotos > 1) {
      e.preventDefault();
      e.stopPropagation();
      if (delta < 0) {
        setActiveImage(i => (i + 1) % totalPhotos);
      } else {
        setActiveImage(i => (i - 1 + totalPhotos) % totalPhotos);
      }
    }
    dragStartX.current = null;
  };

  const handleMouseLeave = () => {
    dragStartX.current = null;
  };

  const handleBookNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    setBookingName("");
    setBookingDate("");
    setBookingGuests("");
    setShowBookingModal(true);
  };

  const handleSendWhatsApp = () => {
    const name = bookingName.trim() || "Guest";
    const date = bookingDate
      ? new Date(bookingDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
      : "a date to be confirmed";
    const guests = bookingGuests.trim() || "some";
    const yacht = listing.name;
    const phone = bookingWhatsapp || listing.whatsappNumber;

    const msg = `Hello, I am ${name} looking to Book ${yacht} on ${date} for ${guests} People. Please can you let me know the availability and Details.`;
    const url = `https://wa.me/${(phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noreferrer");
    setShowBookingModal(false);
  };

  return (
    <>
      {/* Booking Details Modal */}
      {showBookingModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setShowBookingModal(false)}
        >
          <div
            className="w-full max-w-sm bg-card rounded-2xl border border-border shadow-2xl p-5 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-base text-foreground">Book via WhatsApp</h3>
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{listing.name}</p>
              </div>
              <button
                onClick={() => setShowBookingModal(false)}
                className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Your Name</label>
              <input
                type="text"
                value={bookingName}
                onChange={e => setBookingName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                autoFocus
              />
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" /> Trip Date
              </label>
              <input
                type="date"
                value={bookingDate}
                onChange={e => setBookingDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm appearance-none"
              />
            </div>

            {/* Guests */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Number of Guests
              </label>
              <input
                type="number"
                value={bookingGuests}
                onChange={e => setBookingGuests(e.target.value)}
                placeholder={listing.guestCapacity ? `Max ${listing.guestCapacity}` : "e.g. 8"}
                min={1}
                max={listing.guestCapacity ?? undefined}
                className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
              />
            </div>

            {/* Preview message */}
            {(bookingName || bookingDate || bookingGuests) && (
              <div className="bg-[#25D366]/10 border border-[#25D366]/20 rounded-xl px-3 py-2.5 text-xs text-muted-foreground leading-relaxed">
                <span className="font-semibold text-[#25D366]">Preview: </span>
                Hello, I am {bookingName || "Guest"} looking to Book {listing.name} on{" "}
                {bookingDate ? new Date(bookingDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "…"}{" "}
                for {bookingGuests || "…"} People. Please can you let me know the availability and Details.
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => setShowBookingModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-secondary text-secondary-foreground text-sm font-semibold hover:bg-secondary/80 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSendWhatsApp}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#25D366] text-white text-sm font-semibold hover:bg-[#1ebe5d] transition-colors shadow-md"
              >
                <FaWhatsapp className="w-4 h-4" />
                Send on WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className="group flex flex-col bg-card rounded-2xl overflow-hidden border border-border shadow-lg shadow-black/5 hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
        onClick={() => { if (!dragMoved.current) navigate(`/listing/${listing.id}`); }}
      >
        {/* Image Carousel Area */}
        <div
          className="relative aspect-[4/3] w-full overflow-hidden bg-muted select-none"
          style={{ cursor: totalPhotos > 1 ? "grab" : "default" }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onDragStart={e => e.preventDefault()}
        >
          {totalPhotos > 0 ? (
            <img 
              src={photos[activeImage]} 
              alt={listing.name}
              draggable={false}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 pointer-events-none"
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

          {/* Copy link button */}
          <button
            onClick={handleCopy}
            title={copied ? "Link copied!" : "Copy listing link"}
            className={`absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full backdrop-blur-sm transition-all shadow-md opacity-70 group-hover:opacity-100 ${copied ? "bg-green-500 text-white" : "bg-black/40 text-white hover:bg-primary"}`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {/* Prev / Next arrows */}
          {totalPhotos > 1 && (
            <>
              <button
                onClick={goPrev}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm opacity-50 sm:opacity-0 group-hover:opacity-100 hover:bg-black/65 transition-all shadow-md"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={goNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm opacity-50 sm:opacity-0 group-hover:opacity-100 hover:bg-black/65 transition-all shadow-md"
                aria-label="Next photo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Dot indicators */}
          {totalPhotos > 1 && (
            <div className="absolute bottom-3 left-0 w-full flex justify-center gap-1.5 z-10">
              {photos.slice(0, 5).map((_, idx) => (
                <button
                  key={idx}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setActiveImage(idx); }}
                  className={`h-1.5 rounded-full transition-all ${activeImage === idx ? 'bg-white w-4' : 'bg-white/50 w-1.5 hover:bg-white/80'}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="p-5 flex flex-col flex-grow">
          <div className="flex justify-between items-start mb-2">
            <div className="min-w-0 flex-1 mr-2">
              <h3 className="font-display text-xl font-bold text-foreground line-clamp-1">
                {listing.name}
              </h3>
              <p className="flex items-center gap-1 text-xs font-medium text-primary/80 mt-0.5"><MapPin className="w-3 h-3 shrink-0" /> Goa, India</p>
            </div>
            <div className="flex gap-2 shrink-0">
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
            const min2hPrice = ap > 0 ? Math.min(sp + ap, sp * 2) : sp * 2;
            return (
              <div className="mt-auto pt-4 flex items-end justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider mb-1">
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
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-primary">
                          {formatPrice(hasSailing ? min2hPrice : listing.sellingPrice)}
                        </span>
                        <span className="text-sm text-muted-foreground font-medium">/2hrs</span>
                      </div>
                      {hasOffer && !hasSailing && (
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

          <div className="mt-5 space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleBookNow}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#25D366] text-white rounded-xl text-sm font-semibold hover:bg-[#1ebe5d] shadow-md hover:shadow-lg transition-all"
              >
                <FaWhatsapp className="w-4 h-4" />
                Book Now
              </button>
              <Link 
                href={`/listing/${listing.id}`}
                onClick={stopBubble}
                className="flex items-center justify-center px-4 py-2.5 bg-secondary text-secondary-foreground rounded-xl text-sm font-semibold hover:bg-secondary/80 transition-colors"
              >
                View Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
