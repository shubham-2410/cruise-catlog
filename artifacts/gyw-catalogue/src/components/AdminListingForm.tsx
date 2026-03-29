import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAdminCreateListing, useAdminUpdateListing, type Listing } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { X, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().nullable().optional(),
  photosStr: z.string().optional(),
  offerPrice: z.coerce.number().nullable().optional(),
  sellingPrice: z.coerce.number().min(0, "Required"),
  videoUrl: z.string().nullable().optional(),
  whatsappNumber: z.string().nullable().optional(),
  reelUrl1: z.string().optional(),
  reelUrl2: z.string().optional(),
  reelUrl3: z.string().optional(),
  reelUrl4: z.string().optional(),
  reelUrl5: z.string().optional(),
  instagramUrl: z.string().nullable().optional(),
  youtubeUrl: z.string().nullable().optional(),
  galleryUrlsStr: z.string().optional(),
  paymentLink: z.string().nullable().optional(),
  paymentQrUrl: z.string().nullable().optional(),
  guestCapacity: z.coerce.number().int().nullable().optional(),
  inclusionsStr: z.string().optional(),
  isPublished: z.boolean(),
  sortOrder: z.coerce.number().default(0),
});

type FormValues = z.infer<typeof formSchema>;

export function AdminListingForm({ 
  listing, 
  onClose 
}: { 
  listing?: Listing | null; 
  onClose: () => void;
}) {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const createMut = useAdminCreateListing({ request: { headers: { 'X-Admin-Token': token || '' } } });
  const updateMut = useAdminUpdateListing({ request: { headers: { 'X-Admin-Token': token || '' } } });

  type ExtraItem = { name: string; inclusions: string };
  const [extraChargeItems, setExtraChargeItems] = useState<ExtraItem[]>([{ name: "", inclusions: "" }]);

  const addExtraItem = () => setExtraChargeItems(prev => [...prev, { name: "", inclusions: "" }]);
  const removeExtraItem = (i: number) => setExtraChargeItems(prev => prev.filter((_, idx) => idx !== i));
  const updateExtraItemName = (i: number, val: string) =>
    setExtraChargeItems(prev => prev.map((v, idx) => (idx === i ? { ...v, name: val } : v)));
  const updateExtraItemInclusions = (i: number, val: string) =>
    setExtraChargeItems(prev => prev.map((v, idx) => (idx === i ? { ...v, inclusions: val } : v)));

  function parseExtraItem(str: string): ExtraItem {
    const idx = str.indexOf('\n\n');
    if (idx === -1) return { name: str, inclusions: "" };
    return { name: str.slice(0, idx), inclusions: str.slice(idx + 2) };
  }
  function serializeExtraItem({ name, inclusions }: ExtraItem): string {
    const lines = inclusions.split('\n').map(s => s.trim()).filter(Boolean);
    return lines.length > 0 ? `${name.trim()}\n\n${lines.join('\n')}` : name.trim();
  }

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      photosStr: "",
      offerPrice: null,
      sellingPrice: 0,
      videoUrl: "",
      whatsappNumber: "",
      reelUrl1: "",
      reelUrl2: "",
      reelUrl3: "",
      reelUrl4: "",
      reelUrl5: "",
      instagramUrl: "",
      youtubeUrl: "",
      galleryUrlsStr: "",
      paymentLink: "",
      paymentQrUrl: "",
      guestCapacity: null,
      inclusionsStr: "",
      isPublished: true,
      sortOrder: 0,
    }
  });

  useEffect(() => {
    if (listing) {
      const reels = listing.reelUrls ?? [];
      form.reset({
        ...listing,
        photosStr: listing.photos?.join(", ") || "",
        galleryUrlsStr: listing.galleryUrls?.join(", ") || "",
        reelUrl1: reels[0] || "",
        reelUrl2: reels[1] || "",
        reelUrl3: reels[2] || "",
        reelUrl4: reels[3] || "",
        reelUrl5: reels[4] || "",
        inclusionsStr: (listing.inclusions ?? []).join("\n"),
      });
      const existing = listing.extraChargeable ?? [];
      setExtraChargeItems(existing.length > 0 ? existing.map(parseExtraItem) : [{ name: "", inclusions: "" }]);
    }
  }, [listing, form]);

  const onSubmit = async (data: FormValues) => {
    const reelUrls = [data.reelUrl1, data.reelUrl2, data.reelUrl3, data.reelUrl4, data.reelUrl5]
      .map(s => (s || "").trim())
      .filter(Boolean);
    const payload = {
      ...data,
      photos: data.photosStr ? data.photosStr.split(",").map(s => s.trim()).filter(Boolean) : [],
      galleryUrls: data.galleryUrlsStr ? data.galleryUrlsStr.split(",").map(s => s.trim()).filter(Boolean) : [],
      reelUrls,
      inclusions: data.inclusionsStr ? data.inclusionsStr.split("\n").map(s => s.trim()).filter(Boolean) : [],
      extraChargeable: extraChargeItems.map(serializeExtraItem).filter(s => s.trim()),
    };
    
    // Clean up temp strings
    delete (payload as any).photosStr;
    delete (payload as any).galleryUrlsStr;
    delete (payload as any).reelUrl1;
    delete (payload as any).reelUrl2;
    delete (payload as any).reelUrl3;
    delete (payload as any).reelUrl4;
    delete (payload as any).reelUrl5;
    delete (payload as any).inclusionsStr;

    try {
      if (listing) {
        await updateMut.mutateAsync({ id: listing.id, data: payload as any });
      } else {
        await createMut.mutateAsync({ data: payload as any });
      }
      queryClient.invalidateQueries({ queryKey: ['/api/admin/listings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/listings'] });
      onClose();
    } catch (e) {
      console.error(e);
      alert("Failed to save. Check console.");
    }
  };

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="bg-card w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border shadow-2xl p-6 relative">
        <button onClick={onClose} className="absolute top-6 right-6 p-2 rounded-full hover:bg-secondary text-muted-foreground transition-colors">
          <X className="w-5 h-5" />
        </button>
        
        <h2 className="text-2xl font-bold mb-6">{listing ? 'Edit Listing' : 'Create Listing'}</h2>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name *</label>
              <input {...form.register("name")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
              {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">WhatsApp Number</label>
              <input {...form.register("whatsappNumber")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Selling Price (₹) *</label>
              <input type="number" {...form.register("sellingPrice")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Offer Price (₹) - optional</label>
              <input type="number" {...form.register("offerPrice")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Description</label>
              <textarea {...form.register("description")} rows={4} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Photos (Comma separated URLs)</label>
              <textarea {...form.register("photosStr")} rows={3} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Gallery URLs (Comma separated URLs)</label>
              <textarea {...form.register("galleryUrlsStr")} rows={2} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Video URL</label>
              <input {...form.register("videoUrl")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-3 md:col-span-2">
              <label className="text-sm font-medium">Reel URLs (up to 5)</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <input
                    key={n}
                    {...form.register(`reelUrl${n}` as any)}
                    placeholder={`Reel URL ${n}`}
                    className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none"
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Instagram URL</label>
              <input {...form.register("instagramUrl")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">YouTube URL</label>
              <input {...form.register("youtubeUrl")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Payment Link</label>
              <input {...form.register("paymentLink")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Payment QR Code URL</label>
              <input {...form.register("paymentQrUrl")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Guest Capacity</label>
              <input type="number" {...form.register("guestCapacity")} placeholder="e.g. 10" className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">✅ Inclusions <span className="text-muted-foreground font-normal">(one item per line)</span></label>
              <textarea
                {...form.register("inclusionsStr")}
                rows={5}
                placeholder={"Breakfast included\nWelcome drinks\nSnorkeling equipment\nLife jackets\nCrew & captain"}
                className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
            </div>

            <div className="space-y-3 md:col-span-2">
              <label className="text-sm font-medium">
                💰 Extra Chargeable
                <span className="text-muted-foreground font-normal ml-1">(each item selectable by guest)</span>
              </label>
              <div className="space-y-3">
                {extraChargeItems.map((item, i) => (
                  <div key={i} className="rounded-xl border border-border bg-background p-3 space-y-2">
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={item.name}
                        onChange={e => updateExtraItemName(i, e.target.value)}
                        placeholder={i === 0 ? "e.g. Drone Videography - Rs.5,000" : i === 1 ? "e.g. Balloon Decoration - Rs.5,000" : "Item name & price..."}
                        className="flex-1 px-3 py-2 rounded-lg bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => removeExtraItem(i)}
                        disabled={extraChargeItems.length === 1}
                        className="p-2 rounded-lg text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      value={item.inclusions}
                      onChange={e => updateExtraItemInclusions(i, e.target.value)}
                      rows={3}
                      placeholder={"What's included in this add-on? (one per line)\ne.g. 4K aerial footage\nEdited highlight reel\nRaw footage delivery"}
                      className="w-full px-3 py-2 rounded-lg bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-xs text-muted-foreground resize-none"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addExtraItem}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Sort Order</label>
              <input type="number" {...form.register("sortOrder")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            <div className="space-y-2 flex items-center gap-3 pt-6">
              <input type="checkbox" id="isPublished" {...form.register("isPublished")} className="w-5 h-5 rounded accent-primary" />
              <label htmlFor="isPublished" className="text-sm font-medium cursor-pointer">Publish to public catalog</label>
            </div>

          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-border mt-6">
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-xl font-semibold text-muted-foreground hover:bg-secondary transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={isPending} className="px-6 py-2.5 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
              {isPending ? "Saving..." : "Save Listing"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
