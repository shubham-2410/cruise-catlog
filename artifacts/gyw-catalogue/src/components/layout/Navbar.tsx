import { Link } from "wouter";
import { Anchor, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-accent shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform duration-300">
            <Anchor className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-xl tracking-wide text-primary">
            GYW <span className="text-accent">Catalogues</span>
          </span>
        </Link>
        
        <nav className="flex items-center gap-6">
          <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            Fleet
          </Link>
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
