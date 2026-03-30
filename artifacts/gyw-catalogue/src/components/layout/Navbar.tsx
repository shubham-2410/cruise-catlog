import { Link, useLocation } from "wouter";
import { Shield, Share2, Check, MessageSquare, ShoppingCart, BookMarked, Phone, LogOut, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect } from "react";
import { InquireModal } from "@/components/InquireModal";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const { cart } = useCart();
  const [copied, setCopied] = useState(false);
  const [showInquire, setShowInquire] = useState(false);
  const [phones, setPhones] = useState<{ phone1?: string; phone2?: string }>({});
  const [, navigate] = useLocation();

  useEffect(() => {
    fetch("/api/payment-settings")
      .then(r => r.json())
      .then(d => setPhones({ phone1: d.bookingPhone1 || "", phone2: d.bookingPhone2 || "" }))
      .catch(() => {});
  }, []);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const hasPhones = phones.phone1 || phones.phone2;

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
        <div className="w-full px-4 h-16 flex items-center gap-3">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2 group shrink-0">
            <img
              src="/gyw-logo-nobg.png"
              alt="GYB Logo"
              className="w-10 h-10 object-contain group-hover:scale-105 transition-transform duration-300"
            />
            <span className="font-display font-bold text-xl tracking-wide text-primary">
              GYB <span className="text-accent hidden sm:inline">Catalogue</span>
            </span>
          </a>

          {/* Phone numbers — sits right after logo, pushes icons to the far right */}
          {hasPhones && (
            <div className="flex-1 flex items-center pl-5">
              {/* Desktop */}
              <div className="hidden sm:flex items-center gap-3">
                {phones.phone1 && (
                  <a href={`tel:${phones.phone1}`} className="flex items-center gap-1.5 hover:text-primary transition-colors group">
                    <Phone className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" />
                    <span className="font-bold text-sm text-foreground group-hover:text-primary">{phones.phone1}</span>
                  </a>
                )}
                {phones.phone2 && (
                  <a href={`tel:${phones.phone2}`} className="flex items-center gap-1.5 hover:text-primary transition-colors group">
                    <Phone className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" />
                    <span className="font-bold text-sm text-foreground group-hover:text-primary">{phones.phone2}</span>
                  </a>
                )}
              </div>
              {/* Mobile */}
              <div className="flex sm:hidden items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="flex flex-col leading-tight items-center">
                  {phones.phone1 && (
                    <a href={`tel:${phones.phone1}`} className="font-bold text-xs text-foreground hover:text-primary transition-colors">
                      {phones.phone1}
                    </a>
                  )}
                  {phones.phone2 && (
                    <a href={`tel:${phones.phone2}`} className="font-bold text-xs text-foreground hover:text-primary transition-colors">
                      {phones.phone2}
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
          {!hasPhones && <div className="flex-1" />}

          <nav className="flex items-center gap-6 sm:gap-4">

            {/* Inquire Icon */}
            <button
              onClick={() => setShowInquire(true)}
              className="text-muted-foreground hover:text-primary transition-colors"
              title="Inquire"
            >
              <MessageSquare className="w-6 h-6 sm:w-5 sm:h-5" />
            </button>

            {/* Cart Icon */}
            <button
              onClick={() => navigate("/cart")}
              className="relative text-muted-foreground hover:text-primary transition-colors"
              title="View cart"
            >
              <ShoppingCart className="w-6 h-6 sm:w-5 sm:h-5" />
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
              <BookMarked className="w-6 h-6 sm:w-5 sm:h-5" />
            </button>

            <button
              onClick={handleCopy}
              className="hidden sm:block text-muted-foreground hover:text-primary transition-colors"
              title="Copy catalog URL"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Share2 className="w-4 h-4" />}
            </button>
            {isAuthenticated ? (
              <div className="flex items-center gap-5 sm:gap-3">
                {/* Mobile: icon only */}
                <Link href="/admin" className="sm:hidden text-accent hover:text-accent/80 transition-colors" title="Dashboard">
                  <LayoutDashboard className="w-6 h-6" />
                </Link>
                <button onClick={logout} className="sm:hidden text-muted-foreground hover:text-destructive transition-colors" title="Logout">
                  <LogOut className="w-6 h-6" />
                </button>
                {/* Desktop: text */}
                <Link href="/admin" className="hidden sm:block text-sm font-medium text-accent hover:text-accent/80 transition-colors">
                  Dashboard
                </Link>
                <button onClick={logout} className="hidden sm:block text-sm font-medium text-muted-foreground hover:text-destructive transition-colors">
                  Logout
                </button>
              </div>
            ) : (
              <Link href="/admin" className="text-muted-foreground hover:text-primary transition-colors">
                <Shield className="w-6 h-6 sm:w-4 sm:h-4" />
              </Link>
            )}
          </nav>
        </div>
      </header>
      {showInquire && <InquireModal onClose={() => setShowInquire(false)} />}
    </>
  );
}
