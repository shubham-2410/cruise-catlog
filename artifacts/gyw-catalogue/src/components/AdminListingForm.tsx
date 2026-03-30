import { useEffect, useState, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAdminCreateListing, useAdminUpdateListing, useGetExtraChargeables, type Listing } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { X, Plus, Trash2, Camera, Music, Waves, Anchor, Sun, Wine, Leaf, Gift, Shield, Snowflake, Droplets, Palmtree, Coffee, UtensilsCrossed, Users, HeartPulse, Backpack, Candy, Wifi, Flame, Star, Sailboat, Fish, Sunset, CheckSquare2, Clock } from "lucide-react";
import type { LucideIcon } from "lucide-react";

const PRESET_INCLUSIONS: { label: string; icon: LucideIcon }[] = [
  { label: "Photography", icon: Camera },
  { label: "Snacks", icon: Candy },
  { label: "Dry Bags", icon: Backpack },
  { label: "Music System", icon: Music },
  { label: "Mangrove Kayaking", icon: Waves },
  { label: "Motor Boat Leisure Ride", icon: Anchor },
  { label: "Island Hopping", icon: Sun },
  { label: "Goan Special Cocktails", icon: Wine },
  { label: "Mangrove Walk", icon: Leaf },
  { label: "Souvenirs", icon: Gift },
  { label: "Life Jackets", icon: Shield },
  { label: "Ice Cubes", icon: Snowflake },
  { label: "Water Bottles", icon: Droplets },
  { label: "Island Picnic", icon: Palmtree },
  { label: "Breakfast", icon: Coffee },
  { label: "Lunch", icon: UtensilsCrossed },
  { label: "Dinner", icon: UtensilsCrossed },
  { label: "Welcome Drinks", icon: Wine },
  { label: "Captain & Crew", icon: Users },
  { label: "First Aid Kit", icon: HeartPulse },
  { label: "Wi-Fi Onboard", icon: Wifi },
  { label: "BBQ Grill", icon: Flame },
  { label: "Fishing Equipment", icon: Fish },
  { label: "Sunset View", icon: Sunset },
  { label: "Sailing Experience", icon: Sailboat },
  { label: "Stargazing", icon: Star },
];

const HOURLY_SLOTS = [
  "06:00 AM - 07:00 AM",
  "07:00 AM - 08:00 AM",
  "08:00 AM - 09:00 AM",
  "09:00 AM - 10:00 AM",
  "10:00 AM - 11:00 AM",
  "11:00 AM - 12:00 PM",
  "12:00 PM - 01:00 PM",
  "01:00 PM - 02:00 PM",
  "02:00 PM - 03:00 PM",
  "03:00 PM - 04:00 PM",
  "04:00 PM - 05:00 PM",
];

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().nullable().optional(),
  photosStr: z.string().optional(),
  offerPrice: z.coerce.number().nullable().optional(),
  sellingPrice: z.coerce.number().min(0, "Required"),
  sailingPrice: z.coerce.number().nullable().optional(),
  anchoragePrice: z.coerce.number().nullable().optional(),
  hourlyEnabled: z.boolean().default(false),
  hourlyPrice: z.coerce.number().nullable().optional(),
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
  isPublished: z.boolean(),
  sortOrder: z.coerce.number().default(0),
  seoDescription: z.string().nullable().optional(),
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

  const [selectedInclusions, setSelectedInclusions] = useState<string[]>([]);
  const [customInclusions, setCustomInclusions] = useState<string[]>([]);
  const [removedPresets, setRemovedPresets] = useState<string[]>([]);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [newInclusionInput, setNewInclusionInput] = useState("");
  const customInputRef = useRef<HTMLInputElement>(null);

  const removePreset = (label: string) => {
    setRemovedPresets(prev => [...prev, label]);
    setSelectedInclusions(prev => prev.filter(x => x !== label));
  };

  const toggleInclusion = (label: string) =>
    setSelectedInclusions(prev =>
      prev.includes(label) ? prev.filter(x => x !== label) : [...prev, label]
    );

  const addCustomInclusion = () => {
    const val = newInclusionInput.trim();
    if (!val) return;
    if (!customInclusions.includes(val)) setCustomInclusions(prev => [...prev, val]);
    if (!selectedInclusions.includes(val)) setSelectedInclusions(prev => [...prev, val]);
    setNewInclusionInput("");
    setShowCustomInput(false);
  };

  const removeCustomInclusion = (label: string) => {
    setCustomInclusions(prev => prev.filter(x => x !== label));
    setSelectedInclusions(prev => prev.filter(x => x !== label));
  };

  const [hourlySlots, setHourlySlots] = useState<string[]>([]);
  const [linkedExtraIds, setLinkedExtraIds] = useState<number[]>([]);
  const [seoKeywordsState, setSeoKeywordsState] = useState<string[]>([]);
  const [seoKeywordInput, setSeoKeywordInput] = useState("");
  const { data: globalExtras = [] } = useGetExtraChargeables();
  const toggleHourlySlot = (slot: string) =>
    setHourlySlots(prev => prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]);

  type ExtraItem = { icon: string; name: string; price: string; description: string };
  const EMPTY_EXTRA: ExtraItem = { icon: "", name: "", price: "", description: "" };
  const [extraChargeItems, setExtraChargeItems] = useState<ExtraItem[]>([{ ...EMPTY_EXTRA }]);

  const addExtraItem = () => setExtraChargeItems(prev => [...prev, { ...EMPTY_EXTRA }]);
  const removeExtraItem = (i: number) => setExtraChargeItems(prev => prev.filter((_, idx) => idx !== i));
  const updateExtraItemField = (i: number, field: keyof ExtraItem, val: string) =>
    setExtraChargeItems(prev => prev.map((v, idx) => (idx === i ? { ...v, [field]: val } : v)));

  function parseExtraItem(str: string): ExtraItem {
    try {
      const parsed = JSON.parse(str);
      if (parsed && typeof parsed === "object") {
        return {
          icon: parsed.icon ?? "",
          name: parsed.name ?? "",
          price: parsed.price ?? "",
          description: parsed.description ?? "",
        };
      }
    } catch {}
    // Legacy format: "name\n\nInclusion1\nInclusion2"
    const sep = str.indexOf('\n\n');
    if (sep !== -1) {
      return { icon: "", name: str.slice(0, sep), price: "", description: str.slice(sep + 2).split('\n').filter(Boolean).join(', ') };
    }
    return { icon: "", name: str, price: "", description: "" };
  }
  function serializeExtraItem(item: ExtraItem): string {
    const { icon, name, price, description } = item;
    if (!name.trim()) return "";
    return JSON.stringify({ icon: icon.trim(), name: name.trim(), price: price.trim(), description: description.trim() });
  }

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      photosStr: "",
      offerPrice: null,
      sellingPrice: 0,
      sailingPrice: null,
      anchoragePrice: null,
      hourlyEnabled: false,
      hourlyPrice: null,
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
      isPublished: true,
      sortOrder: 0,
    }
  });

  // Auto-calculate selling price from sailing + anchorage
  const watchedSailing = useWatch({ control: form.control, name: "sailingPrice" });
  const watchedAnchorage = useWatch({ control: form.control, name: "anchoragePrice" });
  const watchedHourly = useWatch({ control: form.control, name: "hourlyEnabled" });
  useEffect(() => {
    const s = Number(watchedSailing) || 0;
    const a = Number(watchedAnchorage) || 0;
    if (s > 0 || a > 0) {
      form.setValue("sellingPrice", s + a, { shouldValidate: false });
    }
  }, [watchedSailing, watchedAnchorage]);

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
        sailingPrice: listing.sailingPrice ?? null,
        anchoragePrice: listing.anchoragePrice ?? null,
        hourlyEnabled: listing.hourlyEnabled ?? false,
        hourlyPrice: listing.hourlyPrice ?? null,
      });
      const existingInclusions = listing.inclusions ?? [];
      setSelectedInclusions(existingInclusions);
      const custom = existingInclusions.filter((inc: string) => !PRESET_INCLUSIONS.some(p => p.label === inc));
      setCustomInclusions(custom);
      const existing = listing.extraChargeable ?? [];
      setExtraChargeItems(existing.length > 0 ? existing.map(parseExtraItem) : [{ name: "", inclusions: "" }]);
      setHourlySlots(listing.hourlySlots ?? []);
      setLinkedExtraIds(listing.linkedExtraChargeableIds ?? []);
      setSeoKeywordsState(listing.seoKeywords ?? []);
      form.setValue("seoDescription", listing.seoDescription ?? "");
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
      inclusions: selectedInclusions,
      extraChargeable: extraChargeItems.map(serializeExtraItem).filter(s => s.trim()),
      hourlySlots: data.hourlyEnabled ? hourlySlots : [],
      linkedExtraChargeableIds: linkedExtraIds,
      seoKeywords: seoKeywordsState,
      seoDescription: data.seoDescription || null,
    };
    
    // Clean up temp strings
    delete (payload as any).photosStr;
    delete (payload as any).galleryUrlsStr;
    delete (payload as any).reelUrl1;
    delete (payload as any).reelUrl2;
    delete (payload as any).reelUrl3;
    delete (payload as any).reelUrl4;
    delete (payload as any).reelUrl5;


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

            {/* Pricing: Sailing + Anchorage = Selling */}
            <div className="space-y-3 md:col-span-2 p-4 rounded-2xl bg-secondary/40 border border-border">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">💰 Pricing Breakdown</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Sailing Price (₹)</label>
                  <input type="number" {...form.register("sailingPrice")} placeholder="e.g. 8000" className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Anchorage Price (₹)</label>
                  <input type="number" {...form.register("anchoragePrice")} placeholder="e.g. 4000" className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-primary uppercase tracking-wide font-semibold">= Selling Price (₹) *</label>
                  <input
                    type="number"
                    {...form.register("sellingPrice")}
                    className="w-full px-4 py-2 rounded-xl bg-primary/10 border border-primary/30 focus:ring-2 focus:ring-primary outline-none font-bold text-primary"
                  />
                  {form.formState.errors.sellingPrice && (
                    <p className="text-xs text-destructive">{form.formState.errors.sellingPrice.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">Auto-calculated or enter manually</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Offer / MRP Price (₹) — shown as strikethrough</label>
              <input type="number" {...form.register("offerPrice")} placeholder="Leave empty if no discount" className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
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

            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center gap-2">
                <CheckSquare2 className="w-4 h-4 text-green-600" />
                <label className="text-sm font-medium">Inclusions</label>
                <span className="text-xs text-muted-foreground">Select what's included — tap to toggle</span>
                {selectedInclusions.length > 0 && (
                  <span className="ml-auto text-xs bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 px-2 py-0.5 rounded-full font-medium">
                    {selectedInclusions.length} selected
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 p-3 bg-secondary/50 rounded-xl border border-border">
                {PRESET_INCLUSIONS.filter(p => !removedPresets.includes(p.label)).map(({ label, icon: Icon }) => {
                  const active = selectedInclusions.includes(label);
                  return (
                    <div
                      key={label}
                      className={`flex items-center rounded-full text-xs font-medium transition-all overflow-hidden ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-background border border-border text-foreground'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleInclusion(label)}
                        className="flex items-center gap-1.5 pl-3 pr-2 py-1.5"
                      >
                        <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                        {label}
                      </button>
                      <button
                        type="button"
                        onClick={() => removePreset(label)}
                        title="Remove from list"
                        className={`pr-2 py-1.5 pl-0 opacity-50 hover:opacity-100 transition-opacity`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
                {customInclusions.map(label => {
                  const active = selectedInclusions.includes(label);
                  return (
                    <div key={label} className={`flex items-center gap-1 pl-3 pr-1 py-1.5 rounded-full text-xs font-medium ${
                      active ? 'bg-primary text-primary-foreground' : 'bg-background border border-border'
                    }`}>
                      <button type="button" onClick={() => toggleInclusion(label)} className="flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5" />
                        {label}
                      </button>
                      <button type="button" onClick={() => removeCustomInclusion(label)} className="ml-1 p-0.5 rounded-full hover:bg-black/10">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
                {showCustomInput ? (
                  <div className="flex items-center gap-1 bg-background border border-primary rounded-full px-2 py-1">
                    <input
                      ref={customInputRef}
                      autoFocus
                      value={newInclusionInput}
                      onChange={e => setNewInclusionInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomInclusion(); } if (e.key === 'Escape') { setShowCustomInput(false); setNewInclusionInput(""); } }}
                      placeholder="e.g. Sunset Cruise"
                      className="text-xs outline-none bg-transparent w-28"
                    />
                    <button type="button" onClick={addCustomInclusion} className="text-primary">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => { setShowCustomInput(false); setNewInclusionInput(""); }} className="text-muted-foreground">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-primary border border-dashed border-primary hover:bg-primary/5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create new inclusion
                  </button>
                )}
              </div>
            </div>

            {/* Linked Extra Chargeables — pick from global library */}
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">💰 Extra Chargeable Add-ons</label>
                <span className="text-xs text-muted-foreground">(defined in Extras Library — select which apply to this yacht)</span>
              </div>
              {globalExtras.length === 0 ? (
                <p className="text-sm text-muted-foreground italic py-3 px-4 rounded-xl bg-secondary/40 border border-dashed border-border">
                  No extras in the library yet. Go to the <strong>Extras Library</strong> tab to create some, then come back here to link them.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {globalExtras.map((extra) => {
                    const checked = linkedExtraIds.includes(extra.id);
                    return (
                      <label
                        key={extra.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all select-none ${
                          checked
                            ? 'bg-amber-50 border-amber-300 dark:bg-amber-950/30 dark:border-amber-700'
                            : 'bg-background border-border hover:border-amber-200 dark:hover:border-amber-800'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
                          checked ? 'bg-amber-500 border-amber-500' : 'border-muted-foreground/30 bg-transparent'
                        }`}>
                          {checked && <CheckSquare2 className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setLinkedExtraIds(prev =>
                              prev.includes(extra.id)
                                ? prev.filter(id => id !== extra.id)
                                : [...prev, extra.id]
                            )
                          }
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {extra.icon && <span className="text-base leading-none">{extra.icon}</span>}
                            <span className="text-sm font-medium">{extra.name}</span>
                            {extra.price && (
                              <span className="ml-auto text-xs font-semibold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-full">₹{extra.price}</span>
                            )}
                          </div>
                          {extra.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 leading-tight truncate">{extra.description}</p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
              {linkedExtraIds.length > 0 && (
                <p className="text-xs text-amber-600 dark:text-amber-400">{linkedExtraIds.length} add-on{linkedExtraIds.length !== 1 ? 's' : ''} linked to this yacht</p>
              )}
            </div>

            {/* 1-Hour Slots Section */}
            <div className="space-y-3 md:col-span-2 p-4 rounded-2xl border border-border bg-secondary/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-accent" />
                  <span className="text-sm font-semibold">1-Hour Slots</span>
                  <span className="text-xs text-muted-foreground">(morning/pre-5 PM bookings)</span>
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    {...form.register("hourlyEnabled")}
                    className="w-4 h-4 accent-primary rounded"
                  />
                  <span className="text-sm font-medium">Enable 1-hr slots</span>
                </label>
              </div>

              {watchedHourly && (
                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Price per 1-Hour Slot (₹)</label>
                    <input
                      type="number"
                      {...form.register("hourlyPrice")}
                      placeholder="e.g. 5000"
                      className="w-40 px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Available Time Slots — tap to toggle</p>
                    <div className="flex flex-wrap gap-2">
                      {HOURLY_SLOTS.map(slot => {
                        const active = hourlySlots.includes(slot);
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => toggleHourlySlot(slot)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                              active
                                ? 'bg-accent text-accent-foreground border-accent shadow-sm'
                                : 'bg-background border-border text-foreground hover:border-accent/50'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                    {hourlySlots.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-2">{hourlySlots.length} slot{hourlySlots.length !== 1 ? 's' : ''} selected</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* SEO Section */}
            <div className="space-y-4 md:col-span-2 p-4 rounded-2xl bg-secondary/40 border border-border">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">🔍 SEO Settings</p>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">SEO Description</label>
                <textarea
                  rows={2}
                  {...form.register("seoDescription")}
                  placeholder="Custom meta description for Google search results (leave blank to auto-generate from listing description)..."
                  className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm resize-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">SEO Keywords</label>
                <div className="flex flex-wrap gap-1.5 mb-2 min-h-[32px]">
                  {seoKeywordsState.map((kw, i) => (
                    <span key={i} className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                      {kw}
                      <button type="button" onClick={() => setSeoKeywordsState(prev => prev.filter((_, idx) => idx !== i))} className="text-primary/60 hover:text-primary ml-0.5">✕</button>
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
                        if (kw && !seoKeywordsState.includes(kw)) setSeoKeywordsState(prev => [...prev, kw]);
                        setSeoKeywordInput("");
                      }
                    }}
                    placeholder="Type keyword, press Enter or comma to add..."
                    className="flex-1 px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const kw = seoKeywordInput.trim();
                      if (kw && !seoKeywordsState.includes(kw)) setSeoKeywordsState(prev => [...prev, kw]);
                      setSeoKeywordInput("");
                    }}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
                  >Add</button>
                </div>
                <p className="text-xs text-muted-foreground">Keywords help Google show this listing in relevant searches. Add 5–10 specific terms.</p>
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
