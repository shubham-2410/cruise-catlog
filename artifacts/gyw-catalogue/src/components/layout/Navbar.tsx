import { Link } from "wouter";
import { Shield, Share2, Check, MessageSquarePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { InquireModal } from "@/components/InquireModal";

export function Navbar() {
  const { isAuthenticated, logout } = useAuth();
  const [copied, setCopied] = useState(false);
  const [showInquire, setShowInquire] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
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

          <nav className="flex items-center gap-3">
            <button
              onClick={() => setShowInquire(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent/90 transition-colors shadow-sm"
            >
              <MessageSquarePlus className="w-4 h-4" />
              Inquire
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
