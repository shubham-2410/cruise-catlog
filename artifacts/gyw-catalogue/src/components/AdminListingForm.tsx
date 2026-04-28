import { useEffect, useState, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAdminCreateListing, useAdminUpdateListing, type Listing } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { X, Plus, Trash2, Camera, Music, Waves, Anchor, Sun, Wine, Leaf, Gift, Shield, Snowflake, Droplets, Palmtree, Coffee, UtensilsCrossed, Users, HeartPulse, Backpack, Candy, Wifi, Flame, Star, Sailboat, Fish, Sunset, CheckSquare2, Clock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { InlineEmojiPicker, InlineEmojiGrid } from "@/components/EmojiPicker";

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

function generateSlots(startTime: string, endTime: string, durationHours: number): string[] {
  if (!startTime || !endTime) return [];
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const startMins = sh * 60 + (sm || 0);
  let endMins = eh * 60 + (em || 0);
  if (endMins <= startMins) endMins += 24 * 60; // overnight: end is next day
  const durationMins = durationHours * 60;
  if (endMins <= startMins || durationMins <= 0) return [];
  const fmt = (mins: number) => {
    const h24 = Math.floor(mins / 60) % 24; // normalize overnight (e.g. 25h → 1 AM)
    const m = mins % 60;
    const ampm = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 || 12;
    return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
  };
  const slots: string[] = [];
  for (let t = startMins; t + durationMins <= endMins; t += 60) {
    slots.push(`${fmt(t)} - ${fmt(t + durationMins)}`);
  }
  return slots;
}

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
  slotStartTime: z.string().nullable().optional(),
  slotEndTime: z.string().nullable().optional(),
  hourlySlotEndTime: z.string().nullable().optional(),
  slotsOnlineEnabled: z.boolean().default(false),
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
  onlineSaleStartDate: z.string().nullable().optional(),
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

  const { data: allListingsData } = useQuery<{ id: number; name: string }[]>({
    queryKey: ["admin-listings-for-similar"],
    queryFn: async () => {
      const res = await fetch("/api/admin/listings", { headers: { "X-Admin-Token": token || "" } });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!token,
    staleTime: 60_000,
  });

  const [selectedInclusions, setSelectedInclusions] = useState<string[]>([]);
  const [customInclusions, setCustomInclusions] = useState<string[]>([]);
  const [removedPresets, setRemovedPresets] = useState<string[]>([]);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [newInclusionInput, setNewInclusionInput] = useState("");
  const [newInclusionEmoji, setNewInclusionEmoji] = useState("");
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
    const text = newInclusionInput.trim();
    if (!text) return;
    const val = newInclusionEmoji ? `${newInclusionEmoji} ${text}` : text;
    if (!customInclusions.includes(val)) setCustomInclusions(prev => [...prev, val]);
    if (!selectedInclusions.includes(val)) setSelectedInclusions(prev => [...prev, val]);
    setNewInclusionInput("");
    setNewInclusionEmoji("");
    setShowCustomInput(false);
  };

  const removeCustomInclusion = (label: string) => {
    setCustomInclusions(prev => prev.filter(x => x !== label));
    setSelectedInclusions(prev => prev.filter(x => x !== label));
  };

  const [hourlySlots, setHourlySlots] = useState<string[]>([]);
  const [linkedExtraIds, setLinkedExtraIds] = useState<number[]>([]);
  const [similarYachtIds, setSimilarYachtIds] = useState<number[]>([]);
  const [similarYachtSearch, setSimilarYachtSearch] = useState("");
  const [seoKeywordsState, setSeoKeywordsState] = useState<string[]>([]);
  const [seoKeywordInput, setSeoKeywordInput] = useState("");

  type BlockedSlot = { id: number; date: string; slot: string | null; reason: string | null };
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [blockDate, setBlockDate] = useState("");
  const [blockSlot, setBlockSlot] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [blockLoading, setBlockLoading] = useState(false);

  useEffect(() => {
    if (listing?.id && token) {
      fetch(`/api/admin/blocked-slots/${listing.id}`, { headers: { "X-Admin-Token": token } })
        .then(r => r.json()).then(data => { if (Array.isArray(data)) setBlockedSlots(data); });
    }
  }, [listing?.id, token]);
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
      slotStartTime: "06:00",
      slotEndTime: "16:00",
      hourlySlotEndTime: "15:00",
      slotsOnlineEnabled: false,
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
      onlineSaleStartDate: null,
      isPublished: true,
      sortOrder: 0,
    }
  });

  // Auto-calculate selling price from sailing + anchorage
  const watchedSailing = useWatch({ control: form.control, name: "sailingPrice" });
  const watchedAnchorage = useWatch({ control: form.control, name: "anchoragePrice" });
  const watchedHourly = useWatch({ control: form.control, name: "hourlyEnabled" });
  const watchedSlotStart = useWatch({ control: form.control, name: "slotStartTime" });
  const watchedSlotEnd = useWatch({ control: form.control, name: "slotEndTime" });
  const watchedHourlySlotEnd = useWatch({ control: form.control, name: "hourlySlotEndTime" });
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
        slotStartTime: listing.slotStartTime ?? "06:00",
        slotEndTime: listing.slotEndTime ?? "16:00",
        hourlySlotEndTime: listing.hourlySlotEndTime ?? "15:00",
        slotsOnlineEnabled: listing.slotsOnlineEnabled ?? false,
        onlineSaleStartDate: (listing as any).onlineSaleStartDate ?? null,
      });
      const existingInclusions = listing.inclusions ?? [];
      setSelectedInclusions(existingInclusions);
      const custom = existingInclusions.filter((inc: string) => !PRESET_INCLUSIONS.some(p => p.label === inc));
      setCustomInclusions(custom);
      const existing = listing.extraChargeable ?? [];
      setExtraChargeItems(existing.length > 0 ? existing.map(parseExtraItem) : [{ name: "", inclusions: "" }]);
      setHourlySlots(listing.hourlySlots ?? []);
      setLinkedExtraIds(listing.linkedExtraChargeableIds ?? []);
      setSimilarYachtIds((listing as any).similarYachtIds ?? []);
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
      similarYachtIds,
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

  const addBlockedSlot = async () => {
    if (!listing?.id || !blockDate || !token) return;
    setBlockLoading(true);
    try {
      const res = await fetch("/api/admin/blocked-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Token": token },
        body: JSON.stringify({ listingId: listing.id, date: blockDate, slot: blockSlot.trim() || null, reason: blockReason.trim() || null }),
      });
      if (res.ok) {
        const row = await res.json();
        setBlockedSlots(prev => [...prev, row]);
        setBlockSlot("");
        setBlockReason("");
      }
    } finally { setBlockLoading(false); }
  };

  const removeBlockedSlot = async (id: number) => {
    if (!token) return;
    await fetch(`/api/admin/blocked-slots/${id}`, { method: "DELETE", headers: { "X-Admin-Token": token } });
    setBlockedSlots(prev => prev.filter(b => b.id !== id));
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
              <label className="text-sm font-medium">Guest Capacity</label>
              <input type="number" {...form.register("guestCapacity")} placeholder="e.g. 10" className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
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
                        className="pr-2 py-1.5 pl-0 opacity-50 hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
                {customInclusions.map(label => {
                  const active = selectedInclusions.includes(label);
                  const emojiMatch = label.match(/^(\p{Emoji_Presentation}|\p{Extended_Pictographic})\s/u);
                  const displayEmoji = emojiMatch ? emojiMatch[0].trim() : null;
                  const displayText = displayEmoji ? label.slice(displayEmoji.length + 1) : label;
                  return (
                    <div key={label} className={`flex items-center gap-1 pl-3 pr-1 py-1.5 rounded-full text-xs font-medium ${
                      active ? 'bg-primary text-primary-foreground' : 'bg-background border border-border'
                    }`}>
                      <button type="button" onClick={() => toggleInclusion(label)} className="flex items-center gap-1.5">
                        {displayEmoji
                          ? <span className="text-sm leading-none">{displayEmoji}</span>
                          : <Star className="w-3.5 h-3.5" />
                        }
                        {displayText}
                      </button>
                      <button type="button" onClick={() => removeCustomInclusion(label)} className="ml-1 p-0.5 rounded-full hover:bg-black/10">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
                {!showCustomInput && (
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-primary border border-dashed border-primary hover:bg-primary/5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create new
                  </button>
                )}
              </div>

              {/* New Inclusion card — appears below the chips */}
              {showCustomInput && (
                <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold">New Inclusion</h4>
                    <button
                      type="button"
                      onClick={() => { setShowCustomInput(false); setNewInclusionInput(""); setNewInclusionEmoji(""); }}
                      className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    ref={customInputRef}
                    autoFocus
                    value={newInclusionInput}
                    onChange={e => setNewInclusionInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomInclusion(); } if (e.key === 'Escape') { setShowCustomInput(false); setNewInclusionInput(""); setNewInclusionEmoji(""); } }}
                    placeholder="e.g. Towel, First Aid Kit..."
                    className="w-full px-4 py-3 rounded-xl bg-secondary border border-transparent focus:ring-2 focus:ring-primary outline-none text-sm"
                  />
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">Pick an icon:</p>
                    <InlineEmojiGrid value={newInclusionEmoji} onChange={setNewInclusionEmoji} />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => { setShowCustomInput(false); setNewInclusionInput(""); setNewInclusionEmoji(""); }}
                      className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={addCustomInclusion}
                      disabled={!newInclusionInput.trim()}
                      className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40"
                    >
                      Create &amp; Select
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Packages note */}
            <div className="md:col-span-2 py-3 px-4 rounded-xl bg-accent/10 border border-accent/30 text-sm text-muted-foreground">
              🎁 <strong className="text-foreground">Packages</strong> are global and shown on all yacht listings. Manage them from the <strong>Packages</strong> tab in the admin dashboard.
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

              <div className="space-y-3 pt-2 border-t border-border">
                <p className="text-xs text-muted-foreground">Define the operating window. Slots are generated automatically for each duration.</p>
                <div className="flex flex-wrap gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">Start Time</label>
                    <input
                      type="time"
                      {...form.register("slotStartTime")}
                      className="w-32 px-3 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">End Time</label>
                    <input
                      type="time"
                      {...form.register("slotEndTime")}
                      className="w-32 px-3 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                  {watchedHourly && (
                    <div>
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1 block">
                        1-Hr Cutoff <span className="normal-case text-muted-foreground/70">(no prime slots)</span>
                      </label>
                      <input
                        type="time"
                        {...form.register("hourlySlotEndTime")}
                        className="w-32 px-3 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                    </div>
                  )}
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    {...form.register("slotsOnlineEnabled")}
                    className="w-4 h-4 accent-primary rounded"
                  />
                  <span className="text-sm font-medium">Allow customers to choose time slot online</span>
                </label>
                {watchedSlotStart && watchedSlotEnd && (
                  <div className="space-y-3">
                    {watchedHourly && watchedHourlySlotEnd && (() => {
                      const allHourlySlots = generateSlots(watchedSlotStart as string, watchedHourlySlotEnd as string, 1);
                      const selectedCount = allHourlySlots.filter(s => hourlySlots.includes(s)).length;
                      return (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                              1-Hour slots — select which to offer customers
                            </p>
                            {selectedCount > 0 && (
                              <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                                {selectedCount} of {allHourlySlots.length} selected
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {allHourlySlots.map(slot => {
                              const active = hourlySlots.includes(slot);
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => toggleHourlySlot(slot)}
                                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                                    active
                                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                                      : "bg-secondary border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                                  }`}
                                >
                                  🕐 {slot}
                                </button>
                              );
                            })}
                          </div>
                          {selectedCount === 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 italic">Tap slots above to enable them for 1-hour bookings.</p>
                          )}
                        </div>
                      );
                    })()}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                        Other durations (full window) — {generateSlots(watchedSlotStart as string, watchedSlotEnd as string, 2).length}× 2-hr sample
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {generateSlots(watchedSlotStart as string, watchedSlotEnd as string, 2).map(slot => (
                          <span key={slot} className="px-2.5 py-1 rounded-full text-xs bg-secondary/60 border border-border/60 text-muted-foreground">
                            🕐 {slot}
                          </span>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 italic">Slot width adapts to the customer's chosen duration (2h, 4h, custom, etc.).</p>
                    </div>
                  </div>
                )}
              </div>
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

            {/* Similar Yachts manual picker */}
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Similar Yachts (Manual Links)</label>
                <p className="text-xs text-muted-foreground mt-0.5">Select yachts to show in the "Similar Yachts" strip on this listing's page. If none selected, auto-matching by tolerance settings is used.</p>
              </div>
              {similarYachtIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {similarYachtIds.map(id => {
                    const yacht = allListingsData?.find(l => l.id === id);
                    return (
                      <span key={id} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                        {yacht?.name ?? `Yacht #${id}`}
                        <button type="button" onClick={() => setSimilarYachtIds(prev => prev.filter(x => x !== id))} className="hover:text-destructive transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
              <input
                type="text"
                placeholder="Search yachts..."
                value={similarYachtSearch}
                onChange={e => setSimilarYachtSearch(e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
              {similarYachtSearch && (
                <div className="border border-border rounded-xl overflow-hidden max-h-48 overflow-y-auto bg-background">
                  {(allListingsData ?? [])
                    .filter(l => l.id !== listing?.id && l.name.toLowerCase().includes(similarYachtSearch.toLowerCase()))
                    .map(l => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          setSimilarYachtIds(prev => prev.includes(l.id) ? prev.filter(x => x !== l.id) : [...prev, l.id]);
                          setSimilarYachtSearch("");
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left hover:bg-secondary transition-colors border-b border-border last:border-0 ${similarYachtIds.includes(l.id) ? "bg-primary/5 text-primary font-medium" : ""}`}
                      >
                        {similarYachtIds.includes(l.id) && <CheckSquare2 className="w-4 h-4 text-primary shrink-0" />}
                        {l.name}
                      </button>
                    ))}
                  {(allListingsData ?? []).filter(l => l.id !== listing?.id && l.name.toLowerCase().includes(similarYachtSearch.toLowerCase())).length === 0 && (
                    <p className="px-4 py-3 text-sm text-muted-foreground">No yachts found</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Sort Order</label>
              <input type="number" {...form.register("sortOrder")} className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none" />
            </div>

            {/* Online Sale Start Date */}
            <div className="space-y-2 rounded-2xl border border-border bg-secondary/30 p-4">
              <div>
                <label className="text-sm font-semibold">Online Sale Start Date</label>
                <p className="text-xs text-muted-foreground mt-0.5">Customers cannot book this listing online before this date. Leave blank to allow booking immediately.</p>
              </div>
              <input
                type="date"
                {...form.register("onlineSaleStartDate")}
                className="w-full px-4 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
              />
              {form.watch("onlineSaleStartDate") && (
                <button type="button" onClick={() => form.setValue("onlineSaleStartDate", null)}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors">
                  ✕ Clear date (open immediately)
                </button>
              )}
            </div>

            <div className="space-y-2 flex items-center gap-3 pt-2">
              <input type="checkbox" id="isPublished" {...form.register("isPublished")} className="w-5 h-5 rounded accent-primary" />
              <label htmlFor="isPublished" className="text-sm font-medium cursor-pointer">Publish to public catalog</label>
            </div>

            {/* Blocked Dates & Slots — only when editing an existing listing */}
            {listing?.id && (
              <div className="space-y-4 rounded-2xl border border-border bg-secondary/30 p-4">
                <div>
                  <h3 className="text-sm font-semibold flex items-center gap-2">🚫 Blocked Dates &amp; Slots</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Block a full date or a specific time slot so customers cannot book it online.</p>
                </div>

                {/* Add block form */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Date *</label>
                      <input
                        type="date"
                        value={blockDate}
                        onChange={e => setBlockDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Time Slot (leave blank = full day)</label>
                      <input
                        type="text"
                        placeholder="e.g. 6:00 - 8:00"
                        value={blockSlot}
                        onChange={e => setBlockSlot(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Reason (optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Maintenance, Private event"
                      value={blockReason}
                      onChange={e => setBlockReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!blockDate || blockLoading}
                    onClick={addBlockedSlot}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-50 hover:bg-primary/90 transition-colors"
                  >
                    {blockLoading ? "Blocking..." : "Block Date / Slot"}
                  </button>
                </div>

                {/* Existing blocked slots list */}
                {blockedSlots.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Currently Blocked</p>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {blockedSlots.map(b => (
                        <div key={b.id} className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-background border border-border">
                          <div className="min-w-0 flex-1">
                            <span className="text-sm font-semibold text-foreground">
                              {new Date(b.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                            </span>
                            {b.slot && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{b.slot}</span>}
                            {!b.slot && <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-destructive/10 text-destructive font-medium">Full Day</span>}
                            {b.reason && <p className="text-xs text-muted-foreground mt-0.5 truncate">{b.reason}</p>}
                          </div>
                          <button type="button" onClick={() => removeBlockedSlot(b.id)}
                            className="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {blockedSlots.length === 0 && (
                  <p className="text-xs text-muted-foreground italic">No dates or slots blocked yet.</p>
                )}
              </div>
            )}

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
