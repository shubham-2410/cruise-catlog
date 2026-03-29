import { Link } from "wouter";
import { Shield, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

function shareCatalogOnWhatsApp() {
  const url = window.location.origin;
  const message = `🛥️ *GYW Catalogues*\n\nExplore our exclusive collection of premium yachts and cruise experiences.\n\n👉 Browse the full catalog:\n${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
}

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2 group">
          <img
            src="/gyw-logo.png"
            alt="GYW Logo"
            className="w-10 h-10 object-contain group-hover:scale-105 transition-transform duration-300"
          />
          <span className="font-display font-bold text-xl tracking-wide text-primary">
            GYW <span className="text-accent">Catalogues</span>
          </span>
        </a>
        
        <nav className="flex items-center gap-4">
          <button
            onClick={shareCatalogOnWhatsApp}
            className="text-muted-foreground hover:text-[#25D366] transition-colors"
            title="Share Catalog on WhatsApp"
          >
            <Share2 className="w-4 h-4" />
          </button>
          {isAuthenticated ? (
            <div className="flex items-center gap-4">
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
  );
}
