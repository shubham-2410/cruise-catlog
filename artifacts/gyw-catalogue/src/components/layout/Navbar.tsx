import { Link, useLocation } from "wouter";
import { Shield, Share2, Check, MessageSquare, ShoppingCart, BookMarked, Phone, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect, useRef } from "react";
import { InquireModal } from "@/components/InquireModal";
import { useCart } from "@/context/CartContext";

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const { cart } = useCart();
  const [copied, setCopied] = useState(false);
  const [showInquire, setShowInquire] = useState(false);
  const [showPhones, setShowPhones] = useState(false);
  const [phones, setPhones] = useState<{ phone1?: string; phone2?: string }>({});
  const phoneRef = useRef<HTMLDivElement>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    fetch("/api/payment-settings")
      .then(r => r.json())
      .then(d => setPhones({ phone1: d.bookingPhone1 || "", phone2: d.bookingPhone2 || "" }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (phoneRef.current && !phoneRef.current.contains(e.target as Node)) {
        setShowPhones(false);
      }
    }
    if (showPhones) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showPhones]);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const hasPhones = phones.phone1 || phones.phone2;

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
            {/* Inquire Icon */}
            <button
              onClick={() => setShowInquire(true)}
              className="text-muted-foreground hover:text-primary transition-colors"
              title="Inquire"
            >
              <MessageSquare className="w-5 h-5" />
            </button>

            {/* Call / Phone Numbers */}
            {hasPhones && (
              <div className="relative" ref={phoneRef}>
                <button
                  onClick={() => setShowPhones(v => !v)}
                  className={`transition-colors ${showPhones ? "text-primary" : "text-muted-foreground hover:text-primary"}`}
                  title="Call us"
                >
                  <Phone className="w-5 h-5" />
                </button>

                {showPhones && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-popover border border-border rounded-2xl shadow-xl p-3 z-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Call Us</span>
                      <button onClick={() => setShowPhones(false)} className="text-muted-foreground hover:text-foreground">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {phones.phone1 && (
                        <a
                          href={`tel:${phones.phone1}`}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 hover:bg-primary hover:text-primary-foreground transition-colors group"
                        >
                          <Phone className="w-3.5 h-3.5 text-primary group-hover:text-primary-foreground" />
                          <span className="font-bold text-sm tracking-wide">{phones.phone1}</span>
                        </a>
                      )}
                      {phones.phone2 && (
                        <a
                          href={`tel:${phones.phone2}`}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 hover:bg-primary hover:text-primary-foreground transition-colors group"
                        >
                          <Phone className="w-3.5 h-3.5 text-primary group-hover:text-primary-foreground" />
                          <span className="font-bold text-sm tracking-wide">{phones.phone2}</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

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
