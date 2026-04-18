import type { Listing } from "@workspace/api-client-react";

// ── Brand colours ─────────────────────────────────────────────────────────────
const NAVY  = [13,  27,  62]  as const;   // #0d1b3e
const GOLD  = [202, 160, 68]  as const;   // #caa044
const WHITE = [255, 255, 255] as const;
const LGREY = [245, 246, 250] as const;
const MGREY = [100, 108, 128] as const;
const DTEXT = [30,  35,  55]  as const;
const GREEN = [22,  120, 74]  as const;

export async function downloadListingPDF(listing: Listing) {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W   = doc.internal.pageSize.getWidth();   // 210
  const H   = doc.internal.pageSize.getHeight();  // 297
  const M   = 16;   // side margin
  const CW  = W - M * 2;

  // ── Fetch all photos via server proxy (bypasses CORS) ────────────────────
  const photoData: string[] = [];
  if (listing.photos?.length) {
    const fetched = await Promise.all(
      listing.photos.map((url: string) => fetchViaProxy(url).catch(() => null))
    );
    (fetched as (string | null)[]).forEach(d => d && photoData.push(d));
  }

  // ═══════════════════════════════════════════════════════════════
  //  PAGE 1
  // ═══════════════════════════════════════════════════════════════

  // ── Top header strip ──────────────────────────────────────────
  const HDR = 14;
  fill(doc, NAVY, 0, 0, W, HDR);
  setFont(doc, "bold", 11, WHITE);
  doc.text("GYW Catalogues", M, 9.5);
  setFont(doc, "normal", 7.5, [180, 185, 215]);
  doc.text("www.goayachtworld.com", W - M, 9.5, { align: "right" });

  // Gold rule under header
  fillRect(doc, GOLD, 0, HDR, W, 0.8);

  // ── Hero image OR navy placeholder ───────────────────────────
  const heroH = 88;
  if (photoData[0]) {
    doc.addImage(photoData[0], "JPEG", 0, HDR + 0.8, W, heroH, undefined, "FAST");
    // Dark band at bottom of hero for name legibility
    fill(doc, [8, 15, 40], 0, HDR + 0.8 + heroH - 22, W, 22);
  } else {
    // Navy placeholder with gold accent
    fill(doc, NAVY, 0, HDR + 0.8, W, heroH);
    fill(doc, GOLD, 0, HDR + 0.8 + heroH - 0.8, W, 0.8);
  }

  // Yacht name overlaid on hero bottom
  const nameY = HDR + 0.8 + heroH - 10;
  setFont(doc, "bold", 22, WHITE);
  doc.text(listing.name, M, nameY);

  let y = HDR + 0.8 + heroH + 8;

  // ── Price + capacity row ──────────────────────────────────────
  const hasOffer = !!(listing.offerPrice && listing.offerPrice > listing.sellingPrice);
  const sp = Number(listing.sailingPrice ?? 0);
  const ap = Number(listing.anchoragePrice ?? 0);
  const hasSailing = sp > 0;
  const displayPrice = hasSailing
    ? (ap > 0 ? Math.min(sp + ap, sp * 2) : sp * 2)
    : listing.sellingPrice;

  // Price pill
  const priceLabel = "from " + formatPrice(displayPrice);
  fill(doc, NAVY, M, y, 62, 9, 2);
  setFont(doc, "bold", 9, WHITE);
  doc.text(priceLabel, M + 4, y + 6.2);
  let pillX = M + 66;

  if (listing.guestCapacity) {
    fill(doc, LGREY, pillX, y, 46, 9, 2);
    setFont(doc, "bold", 9, NAVY);
    doc.text(`${listing.guestCapacity} Guests`, pillX + 4, y + 6.2);
    pillX += 50;
  }

  if (hasOffer) {
    fill(doc, GOLD, pillX, y, 30, 9, 2);
    setFont(doc, "bold", 8, WHITE);
    doc.text("SPECIAL OFFER", pillX + 2.5, y + 6.2);
  }

  if (hasOffer) {
    y += 12;
    setFont(doc, "normal", 8, [180, 80, 80]);
    const crossed = "Was: " + formatPrice(listing.offerPrice!);
    doc.text(crossed, M, y);
    const cw = doc.getTextWidth(crossed);
    doc.setDrawColor(180, 80, 80);
    doc.setLineWidth(0.4);
    doc.line(M, y - 1.2, M + cw, y - 1.2);
  }

  y += 14;

  // Gold rule
  fillRect(doc, GOLD, M, y, CW, 0.5);
  y += 5;

  // ── Description ───────────────────────────────────────────────
  if (listing.description) {
    setFont(doc, "normal", 9.5, DTEXT);
    const lines = doc.splitTextToSize(listing.description, CW);
    const maxLines = 10;
    doc.text(lines.slice(0, maxLines), M, y);
    y += Math.min(lines.length, maxLines) * 5.2 + 4;
  }

  // ── Inclusions — compact 2-column on page 1 ───────────────────
  if (listing.inclusions?.length) {
    if (y > H - 50) { addPage(doc, W, HDR, NAVY, GOLD, WHITE); y = HDR + 10; }

    sectionHeader(doc, "WHAT'S INCLUDED", M, y, CW, GREEN);
    y += 11;

    const half = Math.ceil(listing.inclusions.length / 2);
    const col1 = listing.inclusions.slice(0, half);
    const col2 = listing.inclusions.slice(half);
    const colW2 = (CW - 6) / 2;

    for (let i = 0; i < col1.length; i++) {
      if (y > H - 20) { addPage(doc, W, HDR, NAVY, GOLD, WHITE); y = HDR + 10; }
      drawCheck(doc, M, y - 1, GREEN);
      setFont(doc, "normal", 8.5, DTEXT);
      doc.text(col1[i], M + 5.5, y);
      if (col2[i]) {
        drawCheck(doc, M + colW2 + 6, y - 1, GREEN);
        doc.text(col2[i], M + colW2 + 11.5, y);
      }
      y += 6.2;
    }
    y += 4;
  }

  // ── Extra chargeables ─────────────────────────────────────────
  if (listing.extraChargeable?.length) {
    if (y > H - 50) { addPage(doc, W, HDR, NAVY, GOLD, WHITE); y = HDR + 10; }

    sectionHeader(doc, "EXTRA CHARGEABLES (ADD-ONS)", M, y, CW, [170, 100, 15]);
    y += 11;

    for (const raw of listing.extraChargeable) {
      if (y > H - 18) { addPage(doc, W, HDR, NAVY, GOLD, WHITE); y = HDR + 10; }
      let name = raw, price = "", desc = "";
      try {
        const p = JSON.parse(raw);
        if (p && typeof p === "object") { name = (p.icon ? p.icon + " " : "") + (p.name ?? raw); price = p.price ?? ""; desc = p.description ?? ""; }
      } catch { /* plain text */ }

      // Row background
      fill(doc, [255, 249, 234], M, y - 4, CW, 7.5, 1.5);
      setFont(doc, "bold", 9, [140, 80, 15]);
      doc.text(name, M + 3, y);
      if (price) {
        setFont(doc, "bold", 9, NAVY);
        doc.text("Rs. " + price, W - M - 3, y, { align: "right" });
      }
      y += 7.5 + 1.5;

      if (desc) {
        setFont(doc, "normal", 8, MGREY);
        const dl = doc.splitTextToSize("  " + desc, CW - 6);
        doc.text(dl.slice(0, 2), M + 3, y);
        y += dl.slice(0, 2).length * 4.5 + 1;
      }
    }
    y += 2;
  }

  // ── Online link ───────────────────────────────────────────────
  if (y > H - 20) { addPage(doc, W, HDR, NAVY, GOLD, WHITE); y = HDR + 10; }
  const slug = listing.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const catalogUrl = `${window.location.origin}/listing/${slug}`;
  setFont(doc, "normal", 7.5, [80, 110, 200]);
  doc.text("View online: " + catalogUrl, M, y);

  // ═══════════════════════════════════════════════════════════════
  //  PAGE 2 — Photo Gallery (remaining photos after first)
  // ═══════════════════════════════════════════════════════════════
  if (photoData.length > 1) {
    addPage(doc, W, HDR, NAVY, GOLD, WHITE);
    y = HDR + 10;

    sectionHeader(doc, "PHOTO GALLERY", M, y, CW, NAVY);
    y += 12;

    const gap   = 5;
    const colW3 = (CW - gap) / 2;
    const cellH = Math.round(colW3 * 9 / 16);

    let col = 0;
    for (let i = 1; i < photoData.length; i++) {
      if (col === 0 && y + cellH > H - 18) {
        addPage(doc, W, HDR, NAVY, GOLD, WHITE);
        y = HDR + 10;
      }
      const x = M + col * (colW3 + gap);
      doc.addImage(photoData[i], "JPEG", x, y, colW3, cellH, undefined, "FAST");
      // thin gold border
      doc.setDrawColor(...GOLD);
      doc.setLineWidth(0.3);
      doc.rect(x, y, colW3, cellH);
      col++;
      if (col === 2) { col = 0; y += cellH + gap; }
    }
    if (col !== 0) y += cellH + gap;
  }

  // ── Footer on every page ──────────────────────────────────────
  const totalPages = (doc.internal as any).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    fill(doc, NAVY, 0, H - 12, W, 12);
    setFont(doc, "normal", 7, [170, 178, 210]);
    doc.text("© 2026 Goayachtworld  |  www.goayachtworld.com", M, H - 4);
    doc.text(`${i} / ${totalPages}`, W - M, H - 4, { align: "right" });
  }

  doc.save(`${listing.name.replace(/[^a-z0-9]/gi, "_")}_GYW.pdf`);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fill(doc: any, rgb: readonly number[], x: number, y: number, w: number, h: number, r = 0) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  if (r > 0) doc.roundedRect(x, y, w, h, r, r, "F");
  else doc.rect(x, y, w, h, "F");
}

function fillRect(doc: any, rgb: readonly number[], x: number, y: number, w: number, h: number) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
  doc.rect(x, y, w, h, "F");
}

function setFont(doc: any, style: "bold" | "normal", size: number, rgb: readonly number[]) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

function sectionHeader(doc: any, label: string, x: number, y: number, w: number, rgb: readonly number[]) {
  fill(doc, rgb, x, y, w, 8, 1.5);
  setFont(doc, "bold", 8.5, WHITE);
  doc.text(label, x + 4, y + 5.6);
}

function drawCheck(doc: any, x: number, y: number, rgb: readonly number[]) {
  fill(doc, rgb, x, y, 4, 4, 1);
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(0.6);
  doc.line(x + 0.8, y + 2, x + 1.7, y + 3.1);
  doc.line(x + 1.7, y + 3.1, x + 3.3, y + 0.8);
}

function addPage(doc: any, W: number, HDR: number, NAVY: readonly number[], GOLD: readonly number[], WHITE: readonly number[]) {
  doc.addPage();
  fill(doc, NAVY, 0, 0, W, HDR);
  setFont(doc, "bold", 10, WHITE);
  doc.text("GYW Catalogues", 16, 9.5);
  setFont(doc, "normal", 7.5, [180, 185, 215]);
  doc.text("www.goayachtworld.com", W - 16, 9.5, { align: "right" });
  fillRect(doc, GOLD, 0, HDR, W, 0.8);
}

function formatPrice(value: number): string {
  return "Rs. " + Math.round(value).toLocaleString("en-IN");
}

async function fetchViaProxy(url: string): Promise<string> {
  // Fetch image through our own API proxy — zero CORS issues
  const apiBase = (import.meta.env.BASE_URL as string).replace(/\/$/, "");
  const proxyUrl = `${apiBase}/api/image-proxy?url=${encodeURIComponent(url)}`;
  const res = await fetch(proxyUrl);
  if (!res.ok) throw new Error(`Proxy fetch failed: ${res.status}`);
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
