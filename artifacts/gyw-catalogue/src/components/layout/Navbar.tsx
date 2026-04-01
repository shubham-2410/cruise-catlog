import { Link, useLocation } from "wouter";
import { Shield, Share, Check, MessageSquare, ShoppingCart, Ticket, Phone, LogOut, LayoutDashboard } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect, useRef } from "react";
import { InquireModal } from "@/components/InquireModal";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const { cart } = useCart();
  const [copied, setCopied] = useState(false);
  const [showInquire, setShowInquire] = useState(false);
  const [phones, setPhones] = useState<{ phone1?: string; phone2?: string }>({});
  const [, navigate] = useLocation();
  const adminClickCount = useRef(0);
  const adminClickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleAdminClick = () => {
    adminClickCount.current += 1;
    if (adminClickTimer.current) clearTimeout(adminClickTimer.current);
    if (adminClickCount.current >= 3) {
      adminClickCount.current = 0;
      navigate("/admin");
    } else {
      adminClickTimer.current = setTimeout(() => {
        adminClickCount.current = 0;
      }, 1500);
    }
  };

  useEffect(() => {
    fetch("/api/payment-settings")
      .then(r => r.json())
      .then(d => setPhones({ phone1: d.bookingPhone1 || "", phone2: d.bookingPhone2 || "" }))
      .catch(() => {});
  }, []);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }

  const hasPhones = phones.phone1 || phones.phone2;

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 w-full border-b border-accent/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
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

          {/* Spacer */}
          <div className="flex-1" />

          <nav className="flex items-center gap-6 sm:gap-5">

            {/* Phone numbers — tablet/desktop, before inquiry */}
            {hasPhones && (
              <div className="hidden md:flex items-center gap-5 pr-3 border-r border-border">
                {phones.phone1 && (
                  <a href={`tel:${phones.phone1}`} className="flex items-center gap-2 hover:text-primary transition-colors group">
                    <Phone className="w-5 h-5 text-muted-foreground group-hover:text-primary shrink-0" />
                    <span className="font-extrabold text-lg tracking-wide text-foreground group-hover:text-primary">{phones.phone1}</span>
                  </a>
                )}
                {phones.phone2 && (
                  <a href={`https://wa.me/${phones.phone2.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 hover:text-green-600 transition-colors group">
                    <FaWhatsapp className="w-5 h-5 text-green-500 group-hover:text-green-600 shrink-0" />
                    <span className="font-extrabold text-lg tracking-wide text-foreground group-hover:text-green-600">{phones.phone2}</span>
                  </a>
                )}
              </div>
            )}

            {/* Inquire Icon */}
            <button
              onClick={() => setShowInquire(true)}
              className="text-muted-foreground hover:text-primary transition-colors"
              title="Inquire"
            >
              <MessageSquare className="w-[26px] h-[26px] sm:w-6 sm:h-6" />
            </button>

            {/* My Bookings */}
            <button
              onClick={() => navigate("/my-bookings")}
              className="text-muted-foreground hover:text-primary transition-colors"
              title="My Bookings"
            >
              <Ticket className="w-[26px] h-[26px] sm:w-6 sm:h-6" />
            </button>

            <button
              onClick={handleCopy}
              className="hidden sm:block text-muted-foreground hover:text-primary transition-colors"
              title="Copy catalog URL"
            >
              {copied ? <Check className="w-6 h-6 text-green-500" /> : <Share className="w-6 h-6" />}
            </button>

            {/* Cart Icon */}
            <button
              onClick={() => navigate("/cart")}
              className="relative text-muted-foreground hover:text-primary transition-colors"
              title="View cart"
            >
              <ShoppingCart className="w-[26px] h-[26px] sm:w-6 sm:h-6" />
              {cart && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-primary text-primary-foreground rounded-full text-[10px] font-bold flex items-center justify-center leading-none">
                  1
                </span>
              )}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-6 sm:gap-4">
                <Link href="/admin" className="text-accent hover:text-accent/80 transition-colors" title="Dashboard">
                  <LayoutDashboard className="w-[26px] h-[26px] sm:w-6 sm:h-6" />
                </Link>
                <button
                  onClick={() => { logout(); navigate("/"); }}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-[26px] h-[26px] sm:w-6 sm:h-6" />
                </button>
              </div>
            ) : (
              <button onClick={handleAdminClick} className="text-muted-foreground hover:text-primary transition-colors">
                <Shield className="w-[26px] h-[26px] sm:w-6 sm:h-6" />
              </button>
            )}
          </nav>
        </div>
      </header>
      {showInquire && <InquireModal onClose={() => setShowInquire(false)} />}
    </>
  );
}
