import { Link, useLocation } from "wouter";
import { Shield, Share2, Check, PhoneCall, ShoppingCart, BookMarked } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { InquireModal } from "@/components/InquireModal";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const { cart } = useCart();
  const [copied, setCopied] = useState(false);
  const [showInquire, setShowInquire] = useState(false);
  const [, navigate] = useLocation();

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <div className="w-full px-4 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 group">
            <img
              src="/gyw-logo-nobg.png"
              alt="GYB Logo"
              className="w-10 h-10 object-contain group-hover:scale-105 transition-transform duration-300"
            />
            <span className="font-display font-bold text-xl tracking-wide text-primary">
              GYB <span className="text-accent">Catalogue</span>
            </span>
          </a>

          <nav className="flex items-center gap-5">
            {/* Call Agent Icon */}
            <button
              onClick={() => setShowInquire(true)}
              className="text-muted-foreground hover:text-primary transition-colors"
              title="Call / Inquire"
            >
              <PhoneCall className="w-5 h-5" />
            </button>

            {/* Cart Icon */}
            <button
              onClick={() => navigate("/cart")}
              className="relative text-muted-foreground hover:text-primary transition-colors"
              title="View cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {cart && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-primary text-primary-foreground rounded-full text-[10px] font-bold flex items-center justify-center leading-none">
                  1
                </span>
              )}
            </button>

            {/* My Bookings */}
            <button
              onClick={() => navigate("/my-bookings")}
              className="text-muted-foreground hover:text-primary transition-colors"
              title="My Bookings"
            >
              <BookMarked className="w-5 h-5" />
            </button>

            <button
              onClick={handleCopy}
              className="text-muted-foreground hover:text-primary transition-colors"
              title="Copy catalog URL"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Share2 className="w-4 h-4" />}
            </button>
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <Link href="/admin" className="text-sm font-medium text-accent hover:text-accent/80 transition-colors">
                  Dashboard
                </Link>
                <button
                  onClick={logout}
                  className="text-sm font-medium text-muted-foreground hover:text-destructive transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link href="/admin" className="text-muted-foreground hover:text-primary transition-colors">
                <Shield className="w-4 h-4" />
              </Link>
            )}
          </nav>
        </div>
      </header>
      {showInquire && <InquireModal onClose={() => setShowInquire(false)} />}
    </>
  );
}
