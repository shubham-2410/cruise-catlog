import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useAdminVerify, useAdminGetListings, useAdminDeleteListing, type Listing } from "@workspace/api-client-react";
import { Shield, Plus, Edit2, Trash2, CheckCircle2, XCircle, Phone, MessageCircle, Share2, PhoneCall, ThumbsDown, Inbox } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { AdminListingForm } from "@/components/AdminListingForm";
import { useQueryClient } from "@tanstack/react-query";

export default function AdminPage() {
  const { isAuthenticated, setToken, token } = useAuth();
  const [password, setPassword] = useState("");
  const verifyMut = useAdminVerify();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await verifyMut.mutateAsync({ data: { password } });
      if (res.success) setToken(res.token);
    } catch {
      alert("Invalid password");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <div className="bg-card p-8 rounded-3xl shadow-xl border border-border max-w-sm w-full text-center">
          <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Admin Access</h1>
          <p className="text-muted-foreground mb-6">Enter password to manage catalog</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-4 py-3 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none"
            />
            <button
              type="submit"
              disabled={verifyMut.isPending}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {verifyMut.isPending ? "Verifying..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <AdminDashboard token={token!} />;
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

function AdminDashboard({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const { data: listings, isLoading: listingsLoading } = useAdminGetListings({ request: { headers: { 'X-Admin-Token': token } } });
  const deleteMut = useAdminDeleteListing({ request: { headers: { 'X-Admin-Token': token } } });
  const [formState, setFormState] = useState<{ isOpen: boolean; listing?: Listing | null }>({ isOpen: false });
  const [activeTab, setActiveTab] = useState<"listings" | "inquiries">("listings");
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [lostModal, setLostModal] = useState<{ id: number } | null>(null);
  const [lostReason, setLostReason] = useState("");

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

  useEffect(() => {
    if (activeTab === "inquiries") fetchInquiries();
  }, [activeTab]);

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
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage your fleet and customer inquiries.</p>
          </div>
          {activeTab === "listings" && (
            <button
              onClick={() => setFormState({ isOpen: true, listing: null })}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all shadow-md hover:shadow-lg"
            >
              <Plus className="w-5 h-5" /> Add Listing
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-muted/50 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab("listings")}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors ${activeTab === "listings" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Catalog Listings
          </button>
          <button
            onClick={() => setActiveTab("inquiries")}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 ${activeTab === "inquiries" ? "bg-card shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Inbox className="w-4 h-4" />
            Inquiries
            {inquiries.filter(i => i.status === "new").length > 0 && (
              <span className="bg-accent text-accent-foreground text-xs font-bold px-1.5 py-0.5 rounded-full">
                {inquiries.filter(i => i.status === "new").length}
              </span>
            )}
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
                      <tr key={listing.id} className="hover:bg-muted/30 transition-colors">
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
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => setFormState({ isOpen: true, listing })} className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(listing.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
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
                      <a href={`tel:${inq.phone}`} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors">
                        <Phone className="w-3.5 h-3.5" /> {inq.phone}
                      </a>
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
                    <p className="text-sm text-muted-foreground bg-muted/50 rounded-xl px-4 py-3 mb-4 italic">"{inq.extraNote}"</p>
                  )}

                  {inq.status === "lost" && inq.lostReason && (
                    <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-xl px-4 py-3 mb-4">
                      Lost reason: {inq.lostReason}
                    </p>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`https://wa.me/${inq.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${inq.name}, this is GYW Catalogues regarding your inquiry.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-semibold hover:opacity-80 transition-opacity"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Open WhatsApp
                    </a>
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

      {formState.isOpen && (
        <AdminListingForm listing={formState.listing} onClose={() => setFormState({ isOpen: false })} />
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
