import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useAdminVerify, useAdminGetListings, useAdminDeleteListing, useAdminGetExtraChargeables, useAdminCreateExtraChargeable, useAdminUpdateExtraChargeable, useAdminDeleteExtraChargeable, type Listing, type ExtraChargeable } from "@workspace/api-client-react";
import { Shield, Plus, Edit2, Trash2, CheckCircle2, XCircle, Phone, Share2, PhoneCall, ThumbsDown, Inbox, CalendarDays, Tag, Settings, ToggleLeft, ToggleRight, Loader2, X, Package, Eye, ChevronLeft, ChevronRight, ImageIcon, Bot } from "lucide-react";
import { EmojiPicker, InlineEmojiGrid } from "@/components/EmojiPicker";
import { ChatbotAdminPanel } from "@/components/ChatbotAdminPanel";
import { FaWhatsapp } from "react-icons/fa";
import { useLocation } from "wouter";
import { formatPrice } from "@/lib/utils";
import { AdminListingForm } from "@/components/AdminListingForm";
import { useQueryClient } from "@tanstack/react-query";

export default function AdminPage() {
  const { isAuthenticated, setToken, token } = useAuth();
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const verifyMut = useAdminVerify();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setRemaining(null);
    try {
      const res = await verifyMut.mutateAsync({ data: { password: password.startsWith("gyw") ? password.slice(3) : password } });
      if (res.success) setToken(res.token);
    } catch (err: any) {
      const status = err?.status;
      const data = err?.data as any;
      if (status === 423) {
        setIsLocked(true);
        setLoginError(data?.message || "Account is locked. Check your admin email for the unlock link.");
      } else if (status === 401) {
        const rem = typeof data?.remaining === "number" ? data.remaining : null;
        setRemaining(rem);
        setLoginError(rem !== null ? `Wrong password. ${rem} attempt${rem === 1 ? "" : "s"} remaining before lockout.` : "Invalid password");
      } else {
        setLoginError("An error occurred. Please try again.");
      }
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <div className="bg-card p-8 rounded-3xl shadow-xl border border-border max-w-sm w-full text-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${isLocked ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold mb-2">{isLocked ? "Account Locked" : "Admin Access"}</h1>
          {isLocked ? (
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">{loginError}</p>
              <p className="text-xs text-muted-foreground">If you have access to the unlock link from your email, open it to unlock your account.</p>
              <button
                onClick={() => { setIsLocked(false); setLoginError(null); setPassword(""); }}
                className="w-full py-3 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              <p className="text-muted-foreground mb-6">Enter password to manage catalog</p>
              <form onSubmit={handleLogin} className="space-y-4">
                <input
                  type="password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setLoginError(null); }}
                  placeholder="Password"
                  className={`w-full px-4 py-3 rounded-xl bg-background border focus:ring-2 outline-none transition-colors ${loginError ? "border-destructive focus:ring-destructive/30" : "border-border focus:ring-primary"}`}
                />
                {loginError && (
                  <p className="text-destructive text-sm text-left flex items-center gap-1.5">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-destructive flex-shrink-0" />
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={verifyMut.isPending || !password.startsWith("gyw")}
                  className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {verifyMut.isPending ? "Verifying..." : "Login"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  return <AdminDashboard token={token!} />;
}


function PhotoLightbox({ photos, startIndex, onClose }: { photos: string[]; startIndex: number; onClose: () => void }) {
  const [idx, setIdx] = useState(startIndex);
  const prev = () => setIdx(i => (i - 1 + photos.length) % photos.length);
  const next = () => setIdx(i => (i + 1) % photos.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photos.length]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center" onClick={onClose}>
      <button onClick={onClose} className="absolute top-4 right-4 text-white/80 hover:text-white p-2"><X className="w-6 h-6" /></button>
      <div className="relative w-full max-w-2xl px-4" onClick={e => e.stopPropagation()}>
        <img src={photos[idx]} alt={`Photo ${idx + 1}`} className="w-full max-h-[70vh] object-contain rounded-2xl" />
        {photos.length > 1 && (
          <>
            <button onClick={prev} className="absolute left-6 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button onClick={next} className="absolute right-6 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors">
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
        <p className="text-center text-white/60 text-sm mt-3">{idx + 1} / {photos.length}</p>
        {photos.length > 1 && (
          <div className="flex justify-center gap-2 mt-2">
            {photos.map((_, i) => (
              <button key={i} onClick={() => setIdx(i)} className={`w-2 h-2 rounded-full transition-colors ${i === idx ? "bg-white" : "bg-white/30"}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

type Inquiry = {
  id: number;
  name: string;
  phone: string;
  dateOfBooking: string | null;
  time: string | null;
  numberOfPeople: number | null;
  budget: string | null;
  extraNote: string | null;
  status: string;
  lostReason: string | null;
  createdAt: string;
};

function DatabaseBackupPanel({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");

  const handleBackup = async () => {
    setLoading(true);
    setStatus("idle");
    try {
      const res = await fetch("/api/admin/backup/database", {
        headers: { "X-Admin-Token": token },
      });
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const cd = res.headers.get("Content-Disposition") || "";
      const match = cd.match(/filename="([^"]+)"/);
      a.href = url;
      a.download = match?.[1] ?? "gyb_backup.sql";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus("ok");
    } catch {
      setStatus("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-3 mt-2">
      <div>
        <h3 className="font-bold text-base flex items-center gap-2">🗄️ Database Backup</h3>
        <p className="text-xs text-muted-foreground mt-1">Download a full SQL dump of your database. The file can be used to restore or migrate your data.</p>
      </div>
      <button
        onClick={handleBackup}
        disabled={loading}
        className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>⬇️</span>}
        {loading ? "Generating backup…" : "Download .sql Backup"}
      </button>
      {status === "ok" && <p className="text-xs text-green-600 font-medium text-center">✓ Backup downloaded successfully</p>}
      {status === "error" && <p className="text-xs text-destructive font-medium text-center">✗ Backup failed — check server logs</p>}
    </div>
  );
}

function AdminDashboard({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const { data: listings, isLoading: listingsLoading } = useAdminGetListings({ request: { headers: { 'X-Admin-Token': token } } });
  const deleteMut = useAdminDeleteListing({ request: { headers: { 'X-Admin-Token': token } } });
  const [formState, setFormState] = useState<{ isOpen: boolean; listing?: Listing | null }>({ isOpen: false });
  const [activeTab, setActiveTab] = useState<"listings" | "extras" | "inquiries" | "bookings" | "coupons" | "settings" | "chatbot">("listings");
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [lostModal, setLostModal] = useState<{ id: number } | null>(null);
  const [lostReason, setLostReason] = useState("");

  // Bookings state
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  // Coupons state
  const [coupons, setCoupons] = useState<any[]>([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [couponForm, setCouponForm] = useState<any | null>(null);
  const [couponSaving, setCouponSaving] = useState(false);

  // Payment settings state
  const [paySettings, setPaySettings] = useState<any | null>(null);
  const [savedPaySettings, setSavedPaySettings] = useState<any | null>(null);
  const [paySettingsSaving, setPaySettingsSaving] = useState(false);

  // SEO settings state
  const [seoSettings, setSeoSettings] = useState<any | null>(null);
  const [seoSaving, setSeoSaving] = useState(false);
  const [seoKeywordInput, setSeoKeywordInput] = useState("");

  // Extras Library state
  const { data: extras = [], isLoading: extrasLoading } = useAdminGetExtraChargeables(token);
  const createExtraMut = useAdminCreateExtraChargeable(token);
  const updateExtraMut = useAdminUpdateExtraChargeable(token);
  const deleteExtraMut = useAdminDeleteExtraChargeable(token);
  const [extraForm, setExtraForm] = useState<any | null>(null);
  const [extraSaving, setExtraSaving] = useState(false);
  const [lightbox, setLightbox] = useState<{ photos: string[]; idx: number } | null>(null);

  // Packages state
  type PackageRow = { id: number; name: string; description: string; icon: string; price: number; includedItems: string[]; isActive: boolean; sortOrder: number };
  const emptyPkgForm = () => ({ name: "", description: "", icon: "", price: 0, selectedExtraIds: [] as number[], isActive: true, sortOrder: 0 });
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [pkgForm, setPkgForm] = useState<(ReturnType<typeof emptyPkgForm> & { id?: number }) | null>(null);
  const [pkgSaving, setPkgSaving] = useState(false);

  const fetchPackages = async () => {
    setPackagesLoading(true);
    try {
      const res = await fetch("/api/admin/packages", { headers: { "X-Admin-Token": token } });
      setPackages(await res.json());
    } catch {} finally { setPackagesLoading(false); }
  };

  const savePkg = async () => {
    if (!pkgForm || !pkgForm.name.trim()) return;
    setPkgSaving(true);
    try {
      const selectedExtrasData = (extras as any[]).filter((e: any) => pkgForm.selectedExtraIds.includes(e.id));
      const includedItems = selectedExtrasData.map((e: any) => `${e.icon ? e.icon + ' ' : ''}${e.name}`);
      const body = { name: pkgForm.name, description: pkgForm.description, icon: pkgForm.icon ?? "", price: pkgForm.price, includedItems, isActive: pkgForm.isActive, sortOrder: pkgForm.sortOrder };
      const url = pkgForm.id ? `/api/admin/packages/${pkgForm.id}` : "/api/admin/packages";
      const method = pkgForm.id ? "PUT" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json", "X-Admin-Token": token }, body: JSON.stringify(body) });
      if (res.ok) { setPkgForm(null); fetchPackages(); }
    } catch {} finally { setPkgSaving(false); }
  };

  const deletePkg = async (id: number) => {
    if (!confirm("Delete this package?")) return;
    await fetch(`/api/admin/packages/${id}`, { method: "DELETE", headers: { "X-Admin-Token": token } });
    fetchPackages();
  };

  const fetchInquiries = async () => {
    setInquiriesLoading(true);
    try {
      const res = await fetch("/api/admin/inquiries", { headers: { "X-Admin-Token": token } });
      const data = await res.json();
      setInquiries(data);
    } catch {
      /* ignore */
    } finally {
      setInquiriesLoading(false);
    }
  };

  const fetchBookings = async () => {
    setBookingsLoading(true);
    try {
      const res = await fetch("/api/admin/bookings", { headers: { "X-Admin-Token": token } });
      setBookings(await res.json());
    } catch {} finally { setBookingsLoading(false); }
  };

  const fetchCoupons = async () => {
    setCouponsLoading(true);
    try {
      const res = await fetch("/api/admin/coupons", { headers: { "X-Admin-Token": token } });
      setCoupons(await res.json());
    } catch {} finally { setCouponsLoading(false); }
  };

  const fetchPaySettings = async () => {
    try {
      const res = await fetch("/api/admin/payment-settings", { headers: { "X-Admin-Token": token } });
      const data = await res.json();
      setPaySettings(data);
      setSavedPaySettings(data);
    } catch {}
  };

  const fetchSeoSettings = async () => {
    try {
      const res = await fetch("/api/seo-settings");
      setSeoSettings(await res.json());
    } catch {}
  };

  useEffect(() => {
    if (activeTab === "inquiries") { fetchInquiries(); if (!paySettings) fetchPaySettings(); }
    if (activeTab === "bookings") fetchBookings();
    if (activeTab === "settings") fetchSeoSettings();
    if (activeTab === "coupons") fetchCoupons();
    if (activeTab === "settings") fetchPaySettings();
    if (activeTab === "extras") fetchPackages();
  }, [activeTab]);

  const updateBookingStatus = async (id: number, status: string) => {
    await fetch(`/api/admin/bookings/${id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify({ status }),
    });
    fetchBookings();
  };

  const deleteBooking = async (id: number) => {
    if (!confirm("Delete this cancelled booking permanently? This cannot be undone.")) return;
    await fetch(`/api/admin/bookings/${id}`, {
      method: "DELETE",
      headers: { "X-Admin-Token": token },
    });
    fetchBookings();
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this listing?")) {
      await deleteMut.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/listings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/listings'] });
    }
  };

  const updateInquiryStatus = async (id: number, status: string, lostReasonVal?: string) => {
    await fetch(`/api/admin/inquiries/${id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Admin-Token": token },
      body: JSON.stringify({ status, lostReason: lostReasonVal ?? null }),
    });
    fetchInquiries();
  };

  const deleteInquiry = async (id: number) => {
    if (!confirm("Delete this inquiry?")) return;
    await fetch(`/api/admin/inquiries/${id}`, { method: "DELETE", headers: { "X-Admin-Token": token } });
    fetchInquiries();
  };

  const statusColors: Record<string, string> = {
    new: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    shared: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    callback: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
    lost: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  };

  const statusLabels: Record<string, string> = {
    new: "New",
    shared: "Details Shared",
    callback: "Call Back",
    lost: "Lost",
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8 pb-20">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-end mb-8">
          {activeTab === "listings" && (
            <button
              onClick={() => setFormState({ isOpen: true, listing: null })}
              className="w-11 h-11 flex items-center justify-center bg-primary text-primary-foreground rounded-full hover:bg-primary/90 transition-all shadow-md hover:shadow-lg"
              title="Add Listing"
            >
              <Plus className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 mb-6 bg-muted/50 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab("listings")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${activeTab === "listings" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Catalog
          </button>
          <button
            onClick={() => setActiveTab("inquiries")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${activeTab === "inquiries" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Inbox className="w-4 h-4" />
            Inquiries
            {inquiries.filter(i => i.status === "new").length > 0 && (
              <span className="bg-accent text-accent-foreground text-xs font-bold px-1.5 py-0.5 rounded-full">
                {inquiries.filter(i => i.status === "new").length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("bookings")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${activeTab === "bookings" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <CalendarDays className="w-4 h-4" />
            Bookings
          </button>
          <button
            onClick={() => setActiveTab("coupons")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${activeTab === "coupons" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Tag className="w-4 h-4" />
            Coupons
          </button>
          <button
            onClick={() => setActiveTab("extras")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${activeTab === "extras" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Package className="w-4 h-4" />
            Extra Addons
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${activeTab === "settings" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <button
            onClick={() => setActiveTab("chatbot")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${activeTab === "chatbot" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Bot className="w-4 h-4" />
            Chatbot
          </button>
        </div>

        {/* Listings Tab */}
        {activeTab === "listings" && (
          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-muted/50 text-muted-foreground text-sm uppercase tracking-wider">
                    <th className="p-4 font-semibold">Listing Name</th>
                    <th className="p-4 font-semibold">Price</th>
                    <th className="p-4 font-semibold">Status</th>
                    <th className="p-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {listingsLoading ? (
                    <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading listings...</td></tr>
                  ) : listings?.length === 0 ? (
                    <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No listings found. Create one!</td></tr>
                  ) : (
                    listings?.map(listing => (
                      <tr key={listing.id} className="hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => navigate(`/listing/${listing.id}`)}>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                              {listing.photos?.[0] && <img src={listing.photos[0]} className="w-full h-full object-cover" alt="" />}
                            </div>
                            <span className="font-semibold text-foreground">{listing.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-foreground font-medium">{formatPrice(listing.sellingPrice)}</td>
                        <td className="p-4">
                          {listing.isPublished ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Published
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 text-xs font-bold">
                              <XCircle className="w-3.5 h-3.5" /> Hidden
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => setFormState({ isOpen: true, listing })} className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors" title="Edit listing">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(listing.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors" title="Delete listing">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Extra Addons Tab */}
        {activeTab === "extras" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Extra Addons</h2>
                <p className="text-sm text-muted-foreground">Define add-ons once, then link them to any yacht listing.</p>
              </div>
              <button
                onClick={() => setExtraForm({ icon: "", name: "", price: "", description: "", sortOrder: 0 })}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all shadow text-sm"
              >
                <Plus className="w-4 h-4" /> New Add-on
              </button>
            </div>

            {/* Create / Edit form */}
            {extraForm !== null && (
              <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{extraForm.id ? "Edit Add-on" : "New Add-on"}</h3>
                  <button onClick={() => setExtraForm(null)} className="p-1.5 rounded-lg hover:bg-muted transition-colors"><X className="w-4 h-4" /></button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-medium text-muted-foreground uppercase">Name *</label>
                    <input
                      type="text"
                      value={extraForm.name ?? ""}
                      onChange={e => setExtraForm(f => f && { ...f, name: e.target.value })}
                      placeholder="e.g. Drone Videography"
                      className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-medium"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase">Pick an icon:</label>
                    <InlineEmojiGrid
                      value={extraForm.icon ?? ""}
                      onChange={icon => setExtraForm(f => f ? { ...f, icon } : f)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground uppercase">Price (₹)</label>
                    <input
                      type="text"
                      value={extraForm.price ?? ""}
                      onChange={e => setExtraForm(f => f && { ...f, price: e.target.value })}
                      placeholder="e.g. 5000"
                      className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground uppercase">Sort Order</label>
                    <input
                      type="number"
                      value={extraForm.sortOrder ?? 0}
                      onChange={e => setExtraForm(f => f && { ...f, sortOrder: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase">Description</label>
                    <textarea
                      value={extraForm.description ?? ""}
                      onChange={e => setExtraForm(f => f && { ...f, description: e.target.value })}
                      rows={2}
                      placeholder="Brief description of the add-on..."
                      className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
                    />
                  </div>
                  {/* Reference Photos */}
                  <div className="sm:col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-muted-foreground uppercase flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5" /> Reference Photos
                        <span className="normal-case font-normal text-muted-foreground/70">({(extraForm.photos ?? []).filter(Boolean).length}/10)</span>
                      </label>
                      {(extraForm.photos ?? []).filter(Boolean).length < 10 && (
                        <button
                          type="button"
                          onClick={() => setExtraForm((f: any) => f && { ...f, photos: [...(f.photos ?? []).filter(Boolean), ""] })}
                          className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Add photo URL
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      {(extraForm.photos ?? []).map((url: string, i: number) => (
                        <div key={i} className="flex gap-2 items-center">
                          {url && (
                            <img src={url} alt="" className="w-9 h-9 rounded-lg object-cover flex-shrink-0 border border-border" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          )}
                          <input
                            type="url"
                            value={url}
                            onChange={e => setExtraForm((f: any) => {
                              if (!f) return f;
                              const photos = [...(f.photos ?? [])];
                              photos[i] = e.target.value;
                              return { ...f, photos };
                            })}
                            placeholder="https://…"
                            className="flex-1 px-3 py-1.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setExtraForm((f: any) => f && { ...f, photos: (f.photos ?? []).filter((_: string, j: number) => j !== i) })}
                            className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {(extraForm.photos ?? []).filter(Boolean).length === 0 && (
                        <p className="text-xs text-muted-foreground italic">No photos yet. Add reference photo URLs above.</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setExtraForm(null)} className="px-4 py-2 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors">Cancel</button>
                  <button
                    disabled={!extraForm.name?.trim() || extraSaving}
                    onClick={async () => {
                      if (!extraForm.name?.trim()) return;
                      setExtraSaving(true);
                      try {
                        const body = {
                          icon: extraForm.icon ?? "",
                          name: extraForm.name.trim(),
                          price: extraForm.price ?? "",
                          description: extraForm.description ?? "",
                          photos: (extraForm.photos ?? []).filter(Boolean),
                          sortOrder: extraForm.sortOrder ?? 0,
                        };
                        if (extraForm.id) {
                          await updateExtraMut.mutateAsync({ id: extraForm.id, body });
                        } else {
                          await createExtraMut.mutateAsync(body);
                        }
                        setExtraForm(null);
                      } catch { alert("Failed to save"); } finally { setExtraSaving(false); }
                    }}
                    className="px-5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {extraSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {extraForm.id ? "Update" : "Create"}
                  </button>
                </div>
              </div>
            )}

            {/* Extras list */}
            {extrasLoading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : extras.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Package className="w-12 h-12 mx-auto opacity-20 mb-3" />
                <p className="font-medium">No add-ons yet</p>
                <p className="text-sm mt-1">Click "New Add-on" to create your first one.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(extras as any[]).map((extra: any) => (
                  <div key={extra.id} className="bg-card rounded-2xl border border-border p-5 space-y-2">
                    {/* Reference photo strip */}
                    {extra.photos?.length > 0 && (
                      <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                        {extra.photos.map((url: string, i: number) => (
                          <button
                            key={i}
                            onClick={() => setLightbox({ photos: extra.photos, idx: i })}
                            className="flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden border border-border hover:ring-2 hover:ring-primary transition-all"
                          >
                            <img src={url} alt="" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex items-start gap-3">
                      {extra.icon && <span className="text-2xl leading-none">{extra.icon}</span>}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate">{extra.name}</p>
                        {extra.price && <p className="text-sm font-bold text-amber-600 dark:text-amber-400">₹{extra.price}</p>}
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {extra.photos?.length > 0 && (
                          <button
                            onClick={() => setLightbox({ photos: extra.photos, idx: 0 })}
                            className="p-1.5 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                            title="View photos"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => setExtraForm({ ...extra, photos: extra.photos ?? [] })}
                          className="p-1.5 rounded-lg hover:bg-primary/10 text-primary transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { if (confirm(`Delete "${extra.name}"?`)) deleteExtraMut.mutate(extra.id); }}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {extra.description && <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{extra.description}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* ─── Packages Section ─── */}
            <div className="border-t border-border pt-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">Packages</h2>
                  <p className="text-sm text-muted-foreground">Bundle extras into a named package with a custom price. Shown on all yacht listing pages.</p>
                </div>
                <button
                  onClick={() => { setPkgForm(emptyPkgForm()); fetchPackages(); }}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all shadow text-sm"
                >
                  <Plus className="w-4 h-4" /> New Package
                </button>
              </div>

              {/* Package create / edit form */}
              {pkgForm !== null && (
                <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{pkgForm.id ? "Edit Package" : "New Package"}</h3>
                    <button onClick={() => setPkgForm(null)} className="p-1.5 rounded-lg hover:bg-muted"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase">Package Name *</label>
                      <input
                        type="text"
                        value={pkgForm.name}
                        onChange={e => setPkgForm(f => f && { ...f, name: e.target.value })}
                        placeholder="e.g. Birthday Celebration on Yacht"
                        className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-medium"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground uppercase">Pick an icon:</label>
                      <InlineEmojiGrid
                        value={pkgForm.icon ?? ""}
                        onChange={icon => setPkgForm(f => f ? { ...f, icon } : f)}
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase">Description</label>
                      <textarea
                        value={pkgForm.description}
                        onChange={e => setPkgForm(f => f && { ...f, description: e.target.value })}
                        rows={2}
                        placeholder="A short description shown to customers..."
                        className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase">Total Addons Price (₹)</label>
                      <div className="w-full px-4 py-2 rounded-xl bg-muted border border-border text-sm font-semibold text-foreground select-none">
                        {pkgForm.selectedExtraIds.length === 0
                          ? <span className="text-muted-foreground font-normal">Select addons to calculate</span>
                          : <>₹{(extras as any[]).filter((e: any) => pkgForm.selectedExtraIds.includes(e.id)).reduce((sum: number, e: any) => sum + (parseFloat(e.price) || 0), 0).toLocaleString("en-IN")}</>
                        }
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase">Offered Package Price (₹) *</label>
                      <input
                        type="number"
                        value={pkgForm.price || ""}
                        onChange={e => setPkgForm(f => f && { ...f, price: parseFloat(e.target.value) || 0 })}
                        placeholder="e.g. 8000"
                        className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase">Sort Order</label>
                      <input
                        type="number"
                        value={pkgForm.sortOrder}
                        onChange={e => setPkgForm(f => f && { ...f, sortOrder: parseInt(e.target.value) || 0 })}
                        className="w-full px-4 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-2">
                      <label className="text-xs font-medium text-muted-foreground uppercase">Select Extras Included in this Package</label>
                      {(extras as any[]).length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">No extras in library yet. Add add-ons above first.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(extras as any[]).map((extra: any) => {
                            const checked = pkgForm.selectedExtraIds.includes(extra.id);
                            return (
                              <label key={extra.id} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border cursor-pointer transition-all ${checked ? "border-primary bg-primary/5" : "border-border bg-secondary hover:bg-muted"}`}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => setPkgForm(f => f && { ...f, selectedExtraIds: checked ? f.selectedExtraIds.filter(id => id !== extra.id) : [...f.selectedExtraIds, extra.id] })}
                                  className="w-4 h-4 accent-primary flex-shrink-0"
                                />
                                {extra.icon && <span className="text-lg leading-none">{extra.icon}</span>}
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium leading-tight truncate">{extra.name}</p>
                                  {extra.price && <p className="text-xs text-muted-foreground">₹{extra.price}</p>}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                      {pkgForm.selectedExtraIds.length > 0 && (
                        <p className="text-xs text-muted-foreground mt-1">{pkgForm.selectedExtraIds.length} extra{pkgForm.selectedExtraIds.length > 1 ? "s" : ""} selected — set a custom package price above (does not auto-sum individual prices)</p>
                      )}
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-2">
                      <input type="checkbox" id="pkgActive" checked={pkgForm.isActive} onChange={e => setPkgForm(f => f && { ...f, isActive: e.target.checked })} className="w-4 h-4 accent-primary" />
                      <label htmlFor="pkgActive" className="text-sm font-medium cursor-pointer">Active (visible to customers)</label>
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button onClick={savePkg} disabled={pkgSaving || !pkgForm.name.trim() || pkgForm.price <= 0} className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 disabled:opacity-50 transition-all text-sm">
                      {pkgSaving ? "Saving..." : pkgForm.id ? "Update Package" : "Create Package"}
                    </button>
                    <button onClick={() => setPkgForm(null)} className="px-6 py-2.5 rounded-xl bg-secondary text-sm font-medium hover:bg-muted">Cancel</button>
                  </div>
                </div>
              )}

              {/* Packages list */}
              {packagesLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : packages.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <p className="font-medium">No packages yet</p>
                  <p className="text-sm mt-1">Create a package by selecting extras above.</p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {packages.map(pkg => (
                    <div key={pkg.id} className="bg-card border border-border rounded-2xl p-5 flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {pkg.icon && <span className="text-2xl leading-none">{pkg.icon}</span>}
                          <h3 className="font-semibold text-base">{pkg.name}</h3>
                          {!pkg.isActive && <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded-full">Inactive</span>}
                          <span className="ml-auto text-base font-bold text-amber-600 dark:text-amber-400">₹{Number(pkg.price).toLocaleString("en-IN")}</span>
                        </div>
                        {pkg.description && <p className="text-sm text-muted-foreground mt-1">{pkg.description}</p>}
                        {pkg.includedItems.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {pkg.includedItems.map((item, i) => (
                              <span key={i} className="text-xs font-semibold px-2.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-full">{item}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          onClick={() => {
                            const selectedExtraIds = (extras as any[]).filter((e: any) => pkg.includedItems.some(item => item.includes(e.name))).map((e: any) => e.id);
                            setPkgForm({ ...pkg, icon: pkg.icon ?? "", selectedExtraIds });
                          }}
                          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
                        ><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => deletePkg(pkg.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bookings Tab */}
        {activeTab === "bookings" && (
          <div className="space-y-4">
            {bookingsLoading ? (
              <div className="p-12 text-center text-muted-foreground"><Loader2 className="w-8 h-8 animate-spin mx-auto" /></div>
            ) : bookings.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground bg-card rounded-2xl border border-border">
                <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-20" /><p>No bookings yet.</p>
              </div>
            ) : (
              bookings.map((bk: any) => (
                <div key={bk.id} className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                    <div>
                      <h3 className="font-bold text-base">{bk.listingName}</h3>
                      <p className="text-sm text-muted-foreground">{bk.customerName} · {bk.customerPhone}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${bk.status === 'confirmed' ? 'bg-green-100 text-green-700' : bk.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {bk.status}
                      </span>
                      <span className="text-xs text-muted-foreground">{new Date(bk.createdAt).toLocaleDateString("en-IN")}</span>
                      {bk.status === "cancelled" && (
                        <button
                          onClick={() => deleteBooking(bk.id)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete cancelled booking"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-3">
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Date</p><p className="font-medium">{bk.bookingDate || "—"}</p></div>
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Guests</p><p className="font-medium">{bk.guests || "—"}</p></div>
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Total</p><p className="font-bold text-primary">₹{parseFloat(bk.totalPrice).toLocaleString("en-IN")}</p></div>
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Payment</p><p className="font-medium capitalize">{bk.paymentType} · {bk.paymentMode}</p></div>
                  </div>
                  {bk.couponCode && <p className="text-xs text-green-600 mb-2">Coupon: {bk.couponCode} (–₹{parseFloat(bk.discountAmount).toLocaleString("en-IN")})</p>}
                  <div className="flex flex-wrap gap-2 mt-2">
                    <button onClick={() => updateBookingStatus(bk.id, "confirmed")} disabled={bk.status === "confirmed"}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-semibold hover:opacity-80 disabled:opacity-40">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                    </button>
                    <button onClick={() => updateBookingStatus(bk.id, "cancelled")} disabled={bk.status === "cancelled"}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 text-xs font-semibold hover:opacity-80 disabled:opacity-40">
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                    {bk.customerPhone && (
                      <a href={`https://wa.me/${bk.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${bk.customerName}, your booking for ${bk.listingName} has been confirmed!`)}`} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-semibold hover:opacity-80">
                        <FaWhatsapp className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Coupons Tab */}
        {activeTab === "coupons" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => setCouponForm({ code: "", discountType: "percent", discountValue: "", minPax: 1, showInBooking: true, isActive: true })}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90"
              >
                <Plus className="w-4 h-4" /> New Coupon
              </button>
            </div>

            {couponForm && (
              <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{couponForm.id ? "Edit Coupon" : "New Coupon"}</h3>
                  <button onClick={() => setCouponForm(null)}><X className="w-4 h-4 text-muted-foreground" /></button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2"><label className="text-xs text-muted-foreground mb-1 block">Code *</label>
                    <input value={couponForm.code} onChange={e => setCouponForm((p: any) => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="SUMMER25" className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary font-mono tracking-widest" /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">Discount Type</label>
                    <select value={couponForm.discountType} onChange={e => setCouponForm((p: any) => ({ ...p, discountType: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none">
                      <option value="percent">Percent %</option><option value="fixed">Fixed ₹</option>
                    </select></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">Value *</label>
                    <input type="number" value={couponForm.discountValue} onChange={e => setCouponForm((p: any) => ({ ...p, discountValue: e.target.value }))} placeholder={couponForm.discountType === "percent" ? "e.g. 10" : "e.g. 1000"} className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary" /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">Min Pax</label>
                    <input type="number" value={couponForm.minPax} onChange={e => setCouponForm((p: any) => ({ ...p, minPax: parseInt(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none" /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">Max Bookings</label>
                    <input type="number" value={couponForm.maxBookings || ""} onChange={e => setCouponForm((p: any) => ({ ...p, maxBookings: e.target.value || null }))} placeholder="Unlimited" className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none" /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">Expiry Date</label>
                    <input type="date" value={couponForm.expiryDate || ""} onChange={e => setCouponForm((p: any) => ({ ...p, expiryDate: e.target.value || null }))} className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none" /></div>
                  <div><label className="text-xs text-muted-foreground mb-1 block">Service (Listing)</label>
                    <select value={couponForm.serviceName || ""} onChange={e => setCouponForm((p: any) => ({ ...p, serviceName: e.target.value || null }))} className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary">
                      <option value="">All listings</option>
                      {listings?.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={couponForm.showInBooking} onChange={e => setCouponForm((p: any) => ({ ...p, showInBooking: e.target.checked }))} className="rounded" />
                      Show in booking
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={couponForm.isActive} onChange={e => setCouponForm((p: any) => ({ ...p, isActive: e.target.checked }))} className="rounded" />
                      Active
                    </label>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setCouponForm(null)} className="px-4 py-2 rounded-xl text-sm text-muted-foreground hover:bg-secondary">Cancel</button>
                  <button disabled={couponSaving} onClick={async () => {
                    setCouponSaving(true);
                    try {
                      const method = couponForm.id ? "PUT" : "POST";
                      const url = couponForm.id ? `/api/admin/coupons/${couponForm.id}` : "/api/admin/coupons";
                      await fetch(url, { method, headers: { "Content-Type": "application/json", "X-Admin-Token": token }, body: JSON.stringify({ ...couponForm, discountValue: parseFloat(couponForm.discountValue) }) });
                      setCouponForm(null); fetchCoupons();
                    } catch {} finally { setCouponSaving(false); }
                  }} className="px-4 py-2 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 disabled:opacity-50">
                    {couponSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    {couponForm.id ? "Update" : "Create"}
                  </button>
                </div>
              </div>
            )}

            {couponsLoading ? (
              <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>
            ) : coupons.length === 0 && !couponForm ? (
              <div className="p-12 text-center text-muted-foreground bg-card rounded-2xl border border-border">
                <Tag className="w-12 h-12 mx-auto mb-3 opacity-20" /><p>No coupons yet.</p>
              </div>
            ) : (
              <div className="bg-card rounded-2xl border border-border overflow-hidden">
                <table className="w-full text-left text-sm border-collapse">
                  <thead><tr className="bg-muted/50 text-muted-foreground text-xs uppercase tracking-wider">
                    <th className="p-3 font-semibold">Code</th><th className="p-3 font-semibold">Discount</th><th className="p-3 font-semibold">Used</th><th className="p-3 font-semibold">Expiry</th><th className="p-3 font-semibold">Status</th><th className="p-3 font-semibold text-right">Actions</th>
                  </tr></thead>
                  <tbody className="divide-y divide-border">
                    {coupons.map((c: any) => (
                      <tr key={c.id} className="hover:bg-muted/20">
                        <td className="p-3 font-mono font-bold">{c.code}</td>
                        <td className="p-3">{c.discountType === "percent" ? `${c.discountValue}%` : `₹${c.discountValue}`}</td>
                        <td className="p-3 text-muted-foreground">{c.usedCount}{c.maxBookings ? `/${c.maxBookings}` : ""}</td>
                        <td className="p-3 text-muted-foreground">{c.expiryDate || "—"}</td>
                        <td className="p-3">{c.isActive ? <span className="text-green-600 text-xs font-bold">Active</span> : <span className="text-muted-foreground text-xs">Inactive</span>}</td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => setCouponForm(c)} className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg"><Edit2 className="w-3.5 h-3.5" /></button>
                            <button onClick={async () => { if (!confirm("Delete coupon?")) return; await fetch(`/api/admin/coupons/${c.id}`, { method: "DELETE", headers: { "X-Admin-Token": token } }); fetchCoupons(); }} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Payment Settings Tab */}
        {activeTab === "settings" && (
          <div className="max-w-lg space-y-4">
            {!paySettings ? (
              <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>
            ) : (
              <>
                {/* ── Banner Images ── */}
                <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                  <div>
                    <h3 className="font-bold text-base">🖼️ Banner Images (Slideshow)</h3>
                    <p className="text-xs text-muted-foreground mt-1">Add up to 5 image URLs or direct photo links. They will slide automatically on the homepage. If a Hero Video is set, the slideshow is hidden on desktop and the video plays instead.</p>
                  </div>

                  {/* Slide duration */}
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-medium text-foreground whitespace-nowrap">Slide duration (seconds)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={paySettings.bannerSlideDuration ?? 4}
                      onChange={e => setPaySettings((p: any) => ({ ...p, bannerSlideDuration: Math.max(1, Math.min(30, parseInt(e.target.value) || 4)) }))}
                      className="w-20 px-3 py-1.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm text-center"
                    />
                  </div>

                  {/* URL inputs */}
                  <div className="space-y-2">
                    {(() => {
                      let imgs: string[] = [];
                      try { imgs = JSON.parse(paySettings.bannerImages || "[]"); } catch {}
                      while (imgs.length < 5) imgs.push("");
                      imgs = imgs.slice(0, 5);
                      return imgs.map((url: string, idx: number) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground w-5 text-right shrink-0">{idx + 1}</span>
                          <input
                            type="url"
                            value={url}
                            onChange={e => {
                              const next = [...imgs];
                              next[idx] = e.target.value;
                              setPaySettings((p: any) => ({ ...p, bannerImages: JSON.stringify(next) }));
                            }}
                            placeholder={`Banner image ${idx + 1} URL (https://…)`}
                            className="flex-1 px-3 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-xs font-mono"
                          />
                          {url && (
                            <img src={url} alt="" className="w-10 h-7 object-cover rounded-lg border border-border shrink-0" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          )}
                        </div>
                      ));
                    })()}
                  </div>
                </div>

                {/* ── Hero Video ── */}
                <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-base">🎬 Hero Video URL (Desktop override)</h3>
                  <p className="text-xs text-muted-foreground">Direct link to an MP4 video file. When set, the video replaces the banner slideshow on desktop. Leave blank to use banner images (or the default gradient if none are set).</p>
                  <input
                    type="url"
                    value={paySettings.heroVideoUrl ?? ""}
                    onChange={e => setPaySettings((p: any) => ({ ...p, heroVideoUrl: e.target.value }))}
                    placeholder="https://example.com/your-cinematic-video.mp4"
                    className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-mono"
                  />
                </div>

                <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-base">WhatsApp Inquiry Number</h3>
                  <p className="text-xs text-muted-foreground">All booking and inquiry notifications will be sent to this number.</p>
                  <input
                    type="tel"
                    value={paySettings.inquiryWhatsapp ?? ""}
                    onChange={e => setPaySettings((p: any) => ({ ...p, inquiryWhatsapp: e.target.value }))}
                    placeholder="e.g. 919876543210 (with country code, no +)"
                    className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-mono"
                  />
                </div>

                <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-base">Booking Contact Numbers</h3>
                  <p className="text-xs text-muted-foreground">These numbers are shown in bold on every inquiry card for quick reference.</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Number 1</label>
                      <input
                        type="tel"
                        value={paySettings.bookingPhone1 ?? ""}
                        onChange={e => setPaySettings((p: any) => ({ ...p, bookingPhone1: e.target.value }))}
                        placeholder="e.g. 9876543210"
                        className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Number 2</label>
                      <input
                        type="tel"
                        value={paySettings.bookingPhone2 ?? ""}
                        onChange={e => setPaySettings((p: any) => ({ ...p, bookingPhone2: e.target.value }))}
                        placeholder="e.g. 9876543211"
                        className="w-full px-3 py-2.5 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                  <h3 className="font-bold text-base">Payment Methods</h3>
                  {([
                    { key: "onlinePaymentEnabled", label: "Online Payment", desc: "Enable / disable all online payment options" },
                    { key: "upiEnabled", label: "UPI / QR Code", desc: "GPay, Paytm, PhonePe" },
                    { key: "cardEnabled", label: "Card Payment", desc: "Debit / Credit cards" },
                    { key: "cashEnabled", label: "Cash on Approval", desc: "Pay at venue after admin confirmation" },
                  ] as Array<{key: string; label: string; desc: string}>).map(({ key, label, desc }) => (
                    <div key={key} className="flex items-center justify-between gap-4 py-2 border-b border-border last:border-0">
                      <div>
                        <p className="text-sm font-medium">{label}</p>
                        <p className="text-xs text-muted-foreground">{desc}</p>
                      </div>
                      <button onClick={() => setPaySettings((p: any) => ({ ...p, [key]: !p[key] }))}
                        className={`flex-shrink-0 transition-colors ${paySettings[key] ? "text-primary" : "text-muted-foreground"}`}>
                        {paySettings[key] ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-base">Part Payment</h3>
                      <p className="text-xs text-muted-foreground">Allow customers to pay only a portion upfront</p>
                    </div>
                    <button onClick={() => setPaySettings((p: any) => ({ ...p, partPaymentEnabled: !p.partPaymentEnabled }))}
                      className={`flex-shrink-0 transition-colors ${paySettings.partPaymentEnabled ? "text-primary" : "text-muted-foreground"}`}>
                      {paySettings.partPaymentEnabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                    </button>
                  </div>
                  {paySettings.partPaymentEnabled && (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                        <select value={paySettings.partPaymentType} onChange={e => setPaySettings((p: any) => ({ ...p, partPaymentType: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none">
                          <option value="percent">Percent %</option>
                          <option value="fixed">Fixed ₹</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Amount / %</label>
                        <input type="number" value={paySettings.partPaymentValue}
                          onChange={e => setPaySettings((p: any) => ({ ...p, partPaymentValue: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Email / SMTP Settings */}
                <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-base">📧 Email Settings (OTP)</h3>
                      <p className="text-xs text-muted-foreground">Configure SMTP to send OTP emails to customers. Use Gmail App Password or any SMTP provider.</p>
                    </div>
                    <button onClick={() => setPaySettings((p: any) => ({ ...p, smtpEnabled: !p.smtpEnabled }))}
                      className={`flex-shrink-0 transition-colors ${paySettings.smtpEnabled ? "text-primary" : "text-muted-foreground"}`}>
                      {paySettings.smtpEnabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                    </button>
                  </div>
                  {paySettings.smtpEnabled && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="col-span-2">
                        <label className="text-xs text-muted-foreground mb-1 block">SMTP Host</label>
                        <input value={paySettings.smtpHost || ""} onChange={e => setPaySettings((p: any) => ({ ...p, smtpHost: e.target.value }))}
                          placeholder="smtp.gmail.com" className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary" />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Port</label>
                        <input value={paySettings.smtpPort || ""} onChange={e => setPaySettings((p: any) => ({ ...p, smtpPort: e.target.value }))}
                          placeholder="587" className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary" />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Username / Email</label>
                        <input value={paySettings.smtpUser || ""} onChange={e => setPaySettings((p: any) => ({ ...p, smtpUser: e.target.value }))}
                          placeholder="you@gmail.com" className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary" />
                      </div>
                      <div className="col-span-2">
                        <label className="text-xs text-muted-foreground mb-1 block">App Password {paySettings.hasSmtpPass && <span className="text-green-600 ml-1">✓ saved</span>}</label>
                        <input type="password" value={paySettings.smtpPass || ""} onChange={e => setPaySettings((p: any) => ({ ...p, smtpPass: e.target.value }))}
                          placeholder={paySettings.hasSmtpPass ? "Leave blank to keep existing" : "Gmail app password"}
                          className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary" />
                      </div>
                      <div className="col-span-2">
                        <label className="text-xs text-muted-foreground mb-1 block">From Address</label>
                        <input value={paySettings.smtpFrom || ""} onChange={e => setPaySettings((p: any) => ({ ...p, smtpFrom: e.target.value }))}
                          placeholder="GYB Catalogue <noreply@yourdomain.com>" className="w-full px-3 py-2 rounded-xl bg-secondary text-sm outline-none focus:ring-2 focus:ring-primary" />
                      </div>
                    </div>
                  )}
                </div>

                {/* 1-Hour Booking Time Slots */}
                <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                  <div>
                    <h3 className="font-bold text-base">⏰ 1-Hour Booking Time Slots</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Customers picking a 1-hour trip will choose from this list instead of typing a time.</p>
                  </div>
                  {/* Existing slots */}
                  <div className="flex flex-wrap gap-2">
                    {(JSON.parse(paySettings.timeSlots || "[]") as string[]).map((slot: string) => (
                      <span key={slot} className="flex items-center gap-1.5 bg-secondary text-sm px-3 py-1 rounded-full">
                        {slot}
                        <button
                          type="button"
                          onClick={() => {
                            const slots: string[] = JSON.parse(paySettings.timeSlots || "[]");
                            setPaySettings((p: any) => ({ ...p, timeSlots: JSON.stringify(slots.filter((s: string) => s !== slot)) }));
                          }}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {(JSON.parse(paySettings.timeSlots || "[]") as string[]).length === 0 && (
                      <p className="text-xs text-muted-foreground italic">No slots configured yet.</p>
                    )}
                  </div>
                  {/* Add new slot */}
                  <div className="flex gap-2">
                    <input
                      id="new-time-slot-input"
                      type="text"
                      placeholder="e.g. 7:00 AM"
                      className="flex-1 px-3 py-2 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                      onKeyDown={e => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = (e.target as HTMLInputElement).value.trim();
                          if (!val) return;
                          const slots: string[] = JSON.parse(paySettings.timeSlots || "[]");
                          if (!slots.includes(val)) {
                            setPaySettings((p: any) => ({ ...p, timeSlots: JSON.stringify([...slots, val]) }));
                          }
                          (e.target as HTMLInputElement).value = "";
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const input = document.getElementById("new-time-slot-input") as HTMLInputElement;
                        const val = input?.value.trim();
                        if (!val) return;
                        const slots: string[] = JSON.parse(paySettings.timeSlots || "[]");
                        if (!slots.includes(val)) {
                          setPaySettings((p: any) => ({ ...p, timeSlots: JSON.stringify([...slots, val]) }));
                        }
                        input.value = "";
                      }}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Similar Yacht Tolerances */}
                <div className="bg-card border border-border rounded-2xl p-5 space-y-4 mt-2">
                  <h3 className="font-bold text-base">⚓ Similar Yacht Auto-Matching</h3>
                  <p className="text-xs text-muted-foreground">When a listing has no manually linked similar yachts, these tolerances are used to auto-match by guest capacity and price.</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Capacity Tolerance (±guests)</label>
                      <input
                        type="number"
                        min="0"
                        value={paySettings?.similarCapacityTolerance ?? 2}
                        onChange={e => setPaySettings((p: any) => ({ ...p, similarCapacityTolerance: parseInt(e.target.value) || 0 }))}
                        className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Price Tolerance (±₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={paySettings?.similarPriceTolerance ?? 5000}
                        onChange={e => setPaySettings((p: any) => ({ ...p, similarPriceTolerance: parseInt(e.target.value) || 0 }))}
                        className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                    </div>
                  </div>
                </div>

                {(() => {
                  const isPayDirty = paySettings && savedPaySettings &&
                    JSON.stringify({ ...paySettings, smtpPass: undefined }) !== JSON.stringify({ ...savedPaySettings, smtpPass: undefined }) ||
                    !!(paySettings?.smtpPass);
                  return (
                    <button
                      disabled={paySettingsSaving || !isPayDirty}
                      onClick={async () => {
                        setPaySettingsSaving(true);
                        try {
                          await fetch("/api/admin/payment-settings", { method: "PUT", headers: { "Content-Type": "application/json", "X-Admin-Token": token }, body: JSON.stringify({ ...paySettings, partPaymentValue: parseFloat(paySettings.partPaymentValue) }) });
                          fetchPaySettings();
                        } catch {} finally { setPaySettingsSaving(false); }
                      }}
                      className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {paySettingsSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      {isPayDirty ? "Save Settings" : "No Changes"}
                    </button>
                  );
                })()}
              </>
            )}

            {/* SEO Settings */}
            {seoSettings && (
              <>
                <div className="bg-card border border-border rounded-2xl p-5 space-y-4 mt-2">
                  <h3 className="font-bold text-base flex items-center gap-2">🔍 Global SEO Settings</h3>
                  <p className="text-xs text-muted-foreground">These apply to the homepage and all pages without specific SEO settings.</p>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Site Title</label>
                    <input
                      value={seoSettings.siteTitle || ""}
                      onChange={e => setSeoSettings((p: any) => ({ ...p, siteTitle: e.target.value }))}
                      placeholder="GYW Catalogues | Goa Yacht World"
                      className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Site Description</label>
                    <textarea
                      rows={2}
                      value={seoSettings.siteDescription || ""}
                      onChange={e => setSeoSettings((p: any) => ({ ...p, siteDescription: e.target.value }))}
                      placeholder="Book luxury yachts and cruise experiences in Goa..."
                      className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Site Keywords</label>
                    <div className="flex flex-wrap gap-1.5 mb-2 min-h-[32px]">
                      {(seoSettings.siteKeywords || []).map((kw: string, i: number) => (
                        <span key={i} className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                          {kw}
                          <button type="button" onClick={() => setSeoSettings((p: any) => ({ ...p, siteKeywords: p.siteKeywords.filter((_: string, idx: number) => idx !== i) }))} className="text-primary/60 hover:text-primary ml-0.5">✕</button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={seoKeywordInput}
                        onChange={e => setSeoKeywordInput(e.target.value)}
                        onKeyDown={e => {
                          if ((e.key === "Enter" || e.key === ",") && seoKeywordInput.trim()) {
                            e.preventDefault();
                            const kw = seoKeywordInput.trim().replace(/,$/, "");
                            if (kw && !(seoSettings.siteKeywords || []).includes(kw)) {
                              setSeoSettings((p: any) => ({ ...p, siteKeywords: [...(p.siteKeywords || []), kw] }));
                            }
                            setSeoKeywordInput("");
                          }
                        }}
                        placeholder="Type keyword, press Enter or comma..."
                        className="flex-1 px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                      <button type="button" onClick={() => {
                        const kw = seoKeywordInput.trim();
                        if (kw && !(seoSettings.siteKeywords || []).includes(kw)) {
                          setSeoSettings((p: any) => ({ ...p, siteKeywords: [...(p.siteKeywords || []), kw] }));
                        }
                        setSeoKeywordInput("");
                      }} className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold">Add</button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">OG Image URL</label>
                    <input
                      value={seoSettings.ogImage || ""}
                      onChange={e => setSeoSettings((p: any) => ({ ...p, ogImage: e.target.value || null }))}
                      placeholder="https://... (social share preview image)"
                      className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                </div>

                {/* Social Links */}
                <div className="border-t border-border pt-4 space-y-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">📱 Social Media Links <span className="font-normal normal-case">(shown on homepage)</span></p>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">📸 Instagram URL</label>
                    <input
                      value={seoSettings.instagramUrl || ""}
                      onChange={e => setSeoSettings((p: any) => ({ ...p, instagramUrl: e.target.value || null }))}
                      placeholder="https://instagram.com/yourpage"
                      className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">📘 Facebook URL</label>
                    <input
                      value={seoSettings.facebookUrl || ""}
                      onChange={e => setSeoSettings((p: any) => ({ ...p, facebookUrl: e.target.value || null }))}
                      placeholder="https://facebook.com/yourpage"
                      className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">▶️ YouTube URL</label>
                    <input
                      value={seoSettings.youtubeUrl || ""}
                      onChange={e => setSeoSettings((p: any) => ({ ...p, youtubeUrl: e.target.value || null }))}
                      placeholder="https://youtube.com/@yourchannel"
                      className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                </div>

                <button disabled={seoSaving} onClick={async () => {
                  setSeoSaving(true);
                  try {
                    await fetch("/api/admin/seo-settings", { method: "PUT", headers: { "Content-Type": "application/json", "X-Admin-Token": token }, body: JSON.stringify(seoSettings) });
                    fetchSeoSettings();
                  } catch {} finally { setSeoSaving(false); }
                }} className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 flex items-center justify-center gap-2 disabled:opacity-50">
                  {seoSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Save SEO Settings
                </button>
              </>
            )}

            {/* ── Database Backup ── */}
            <DatabaseBackupPanel token={token} />

          </div>
        )}

        {/* Inquiries Tab */}
        {activeTab === "inquiries" && (
          <div className="space-y-4">
            {inquiriesLoading ? (
              <div className="p-12 text-center text-muted-foreground">Loading inquiries...</div>
            ) : inquiries.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground bg-card rounded-2xl border border-border">
                <Inbox className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No inquiries yet.</p>
              </div>
            ) : (
              inquiries.map(inq => (
                <div key={inq.id} className="bg-card rounded-2xl border border-border p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-lg">{inq.name}</h3>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusColors[inq.status] || statusColors.new}`}>
                          {statusLabels[inq.status] || inq.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">{inq.phone}</span>
                        <a href={`tel:${inq.phone}`} className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-colors" title="Call">
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        <a href={`https://wa.me/${inq.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${inq.name}, this is GYW Catalogues regarding your inquiry.`)}`} target="_blank" rel="noreferrer"
                          className="flex items-center justify-center w-7 h-7 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-500 hover:text-white transition-colors" title="WhatsApp">
                          <FaWhatsapp className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground shrink-0">
                      {new Date(inq.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-sm">
                    {inq.dateOfBooking && (
                      <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Date</p><p className="font-medium">{inq.dateOfBooking}</p></div>
                    )}
                    {inq.time && (
                      <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Time</p><p className="font-medium">{inq.time}</p></div>
                    )}
                    {inq.numberOfPeople && (
                      <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">People</p><p className="font-medium">{inq.numberOfPeople}</p></div>
                    )}
                    {inq.budget && (
                      <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Budget</p><p className="font-medium">{inq.budget}</p></div>
                    )}
                  </div>

                  {inq.extraNote && (
                    <div className="bg-muted/50 rounded-xl px-4 py-3 mb-4 space-y-1.5">
                      {(() => {
                        const lines = inq.extraNote.split("\n").filter((l: string) => Boolean(l) && !l.startsWith("Note: Payment:"));
                        const rendered: React.ReactNode[] = [];
                        let i = 0;
                        while (i < lines.length) {
                          const line = lines[i];
                          const nextLine = lines[i + 1];
                          if (line.includes("Total:") && nextLine && nextLine.includes("Payment:")) {
                            rendered.push(
                              <div key={i} className="flex items-center justify-between gap-2">
                                <span className="text-sm text-muted-foreground">{nextLine}</span>
                                <span className="text-sm font-semibold text-foreground">{line}</span>
                              </div>
                            );
                            i += 2;
                          } else {
                            rendered.push(<p key={i} className="text-sm text-foreground leading-snug">{line}</p>);
                            i++;
                          }
                        }
                        return rendered;
                      })()}
                    </div>
                  )}

                  {inq.status === "lost" && inq.lostReason && (
                    <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-xl px-4 py-3 mb-4">
                      Lost reason: {inq.lostReason}
                    </p>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => updateInquiryStatus(inq.id, "shared")}
                      disabled={inq.status === "shared"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 text-xs font-semibold hover:opacity-80 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Shared Details
                    </button>
                    <button
                      onClick={() => updateInquiryStatus(inq.id, "callback")}
                      disabled={inq.status === "callback"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 text-xs font-semibold hover:opacity-80 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <PhoneCall className="w-3.5 h-3.5" /> Call Back
                    </button>
                    <button
                      onClick={() => { setLostModal({ id: inq.id }); setLostReason(""); }}
                      disabled={inq.status === "lost"}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400 text-xs font-semibold hover:opacity-80 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" /> Lost / Not Interested
                    </button>
                    <button
                      onClick={() => deleteInquiry(inq.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted text-muted-foreground text-xs font-semibold hover:opacity-80 transition-opacity ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {activeTab === "chatbot" && (
        <div className="max-w-2xl">
          <ChatbotAdminPanel />
        </div>
      )}

      {formState.isOpen && (
        <AdminListingForm listing={formState.listing} onClose={() => setFormState({ isOpen: false })} />
      )}

      {lightbox && (
        <PhotoLightbox photos={lightbox.photos} startIndex={lightbox.idx} onClose={() => setLightbox(null)} />
      )}

      {/* Lost Reason Modal */}
      {lostModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card w-full max-w-sm rounded-2xl border border-border shadow-2xl p-6">
            <h3 className="font-bold text-lg mb-3">Mark as Lost</h3>
            <p className="text-sm text-muted-foreground mb-4">Please provide a reason for losing this inquiry.</p>
            <textarea
              value={lostReason}
              onChange={e => setLostReason(e.target.value)}
              placeholder="e.g. Budget mismatch, no response..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl bg-background border border-border focus:ring-2 focus:ring-destructive outline-none text-sm resize-none mb-4"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setLostModal(null)} className="px-4 py-2 rounded-xl text-sm font-semibold text-muted-foreground hover:bg-secondary transition-colors">
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!lostReason.trim()) return;
                  await updateInquiryStatus(lostModal.id, "lost", lostReason.trim());
                  setLostModal(null);
                }}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
