import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function getWhatsAppLink(phone: string | null | undefined, message: string): string {
  if (!phone) return "#";
  const cleanPhone = phone.replace(/\D/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function getShareWhatsAppLink(listing: {
  id: number;
  name: string;
  sellingPrice: number;
  offerPrice?: number | null;
}): string {
  const origin = window.location.origin;
  const base = import.meta.env.BASE_URL?.replace(/\/$/, '') || '';
  const link = `${origin}${base}/listing/${listing.id}`;
  const hasOffer = listing.offerPrice && listing.offerPrice > listing.sellingPrice;
  const priceText = hasOffer
    ? `${formatPrice(listing.sellingPrice)} ~~${formatPrice(listing.offerPrice!)}~~`
    : formatPrice(listing.sellingPrice);

  const message = `🛥️ *${listing.name}*\n💰 Price: ${priceText}\n\n👉 View details & book now:\n${link}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
