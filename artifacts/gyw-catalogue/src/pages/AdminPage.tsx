import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useAdminVerify, useAdminGetListings, useAdminDeleteListing, type Listing } from "@workspace/api-client-react";
import { Shield, Plus, Edit2, Trash2, CheckCircle2, XCircle } from "lucide-react";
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
      if (res.success) {
        setToken(res.token);
      }
    } catch (err) {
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

function AdminDashboard({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const { data: listings, isLoading } = useAdminGetListings({ request: { headers: { 'X-Admin-Token': token } } });
  const deleteMut = useAdminDeleteListing({ request: { headers: { 'X-Admin-Token': token } } });
  
  const [formState, setFormState] = useState<{ isOpen: boolean; listing?: Listing | null }>({ isOpen: false });

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this listing?")) {
      await deleteMut.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/listings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/listings'] });
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8 pb-20">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Catalog Management</h1>
            <p className="text-muted-foreground">Manage your fleet, pricing, and visibility.</p>
          </div>
          <button 
            onClick={() => setFormState({ isOpen: true, listing: null })}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-all shadow-md hover:shadow-lg"
          >
            <Plus className="w-5 h-5" /> Add Listing
          </button>
        </div>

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
                {isLoading ? (
                  <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Loading listings...</td></tr>
                ) : listings?.length === 0 ? (
                  <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No listings found. Create one!</td></tr>
                ) : (
                  listings?.map(listing => (
                    <tr key={listing.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                            {listing.photos && listing.photos[0] ? (
                              <img src={listing.photos[0]} className="w-full h-full object-cover" alt="" />
                            ) : null}
                          </div>
                          <span className="font-semibold text-foreground">{listing.name}</span>
                        </div>
                      </td>
                      <td className="p-4 text-foreground font-medium">
                        {formatPrice(listing.sellingPrice)}
                      </td>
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
                          <button 
                            onClick={() => setFormState({ isOpen: true, listing })}
                            className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(listing.id)}
                            className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                          >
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
      </div>

      {formState.isOpen && (
        <AdminListingForm 
          listing={formState.listing} 
          onClose={() => setFormState({ isOpen: false })} 
        />
      )}
    </div>
  );
}
