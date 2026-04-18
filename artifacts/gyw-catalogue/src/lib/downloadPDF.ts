import type { Listing } from "@workspace/api-client-react";

// ── Brand colours ─────────────────────────────────────────────────────────────
const NAVY  = [13,  27,  62]  as const;
const GOLD  = [202, 160, 68]  as const;
const WHITE = [255, 255, 255] as const;
const LGREY = [245, 246, 250] as const;
const DTEXT = [30,  35,  55]  as const;
const GREEN = [22,  120, 74]  as const;

interface ImgInfo { dataUrl: string; naturalW: number; naturalH: number; }

export async function downloadListingPDF(listing: Listing) {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W   = doc.internal.pageSize.getWidth();
  const H   = doc.internal.pageSize.getHeight();
  const M   = 16;
  const CW  = W - M * 2;

  // ── Load all photos (original aspect ratio preserved) ─────────────────────
  const photos: ImgInfo[] = [];
  if (listing.photos?.length) {
    const results = await Promise.all(
      listing.photos.map((url: string) => loadImage(url).catch(() => null))
    );
    results.forEach(r => r && photos.push(r));
  }

  // ═══════════════════════════════════════════════════════════════
  //  PAGE 1
  // ═══════════════════════════════════════════════════════════════

  const HDR = 14;
  fill(doc, NAVY, 0, 0, W, HDR);
  setFont(doc, "bold", 11, WHITE);
  doc.text("GYW Catalogues", M, 9.5);
  setFont(doc, "normal", 7.5, [180, 185, 215]);
  doc.text("www.goayachtworld.com", W - M, 9.5, { align: "right" });
  fillRect(doc, GOLD, 0, HDR, W, 0.8);

  // ── Hero image (center-cropped to fill banner) ────────────────
  const heroH = 88;
  const heroY = HDR + 0.8;
  if (photos[0]) {
    // Crop canvas to fill 210×88mm proportionally (awaited so image decodes first)
    const croppedDataUrl = await cropToFill(
      photos[0].dataUrl, photos[0].naturalW, photos[0].naturalH,
      W, heroH
    );
    doc.addImage(croppedDataUrl, "JPEG", 0, heroY, W, heroH, undefined, "FAST");
    fill(doc, [8, 15, 40], 0, heroY + heroH - 22, W, 22);
  } else {
    fill(doc, NAVY, 0, heroY, W, heroH);
    fill(doc, GOLD, 0, heroY + heroH - 0.8, W, 0.8);
  }

  // Yacht name on dark band
  setFont(doc, "bold", 22, WHITE);
  doc.text(listing.name, M, heroY + heroH - 10);

  let y = heroY + heroH + 8;

  // ── Price pills row ───────────────────────────────────────────
  const hasOffer = !!(listing.offerPrice && listing.offerPrice > listing.sellingPrice);
  const sp = Number(listing.sailingPrice ?? 0);
  const ap = Number(listing.anchoragePrice ?? 0);
  const hasSailing = sp > 0;
  const displayPrice = hasSailing
    ? (ap > 0 ? Math.min(sp + ap, sp * 2) : sp * 2)
    : listing.sellingPrice;

  const pillY = y;
  const priceLabel = "from " + formatPrice(displayPrice);
  fill(doc, NAVY, M, pillY, 64, 9, 2);
  setFont(doc, "bold", 9, WHITE);
  doc.text(priceLabel, M + 4, pillY + 6.2);
  let pillX = M + 68;

  if (listing.guestCapacity) {
    fill(doc, LGREY, pillX, pillY, 46, 9, 2);
    setFont(doc, "bold", 9, NAVY);
    doc.text(`${listing.guestCapacity} Guests`, pillX + 4, pillY + 6.2);
    pillX += 50;
  }
  if (hasOffer) {
    fill(doc, GOLD, pillX, pillY, 34, 9, 2);
    setFont(doc, "bold", 8, WHITE);
    doc.text("SPECIAL OFFER", pillX + 2.5, pillY + 6.2);
  }

  // "Was:" text — tightly below the price pill, aligned with its text
  if (hasOffer) {
    const wasY = pillY + 12;
    setFont(doc, "normal", 8, [190, 70, 70]);
    const crossed = "Was: " + formatPrice(listing.offerPrice!);
    doc.text(crossed, M + 4, wasY);
    const cw = doc.getTextWidth(crossed);
    doc.setDrawColor(190, 70, 70);
    doc.setLineWidth(0.4);
    doc.line(M + 4, wasY - 1.5, M + 4 + cw, wasY - 1.5);
    y = pillY + 21;
  } else {
    y = pillY + 14;
  }

  // Gold rule
  fillRect(doc, GOLD, M, y, CW, 0.5);
  y += 5;

  // ── Description ───────────────────────────────────────────────
  if (listing.description) {
    setFont(doc, "normal", 9.5, DTEXT);
    const lines = doc.splitTextToSize(listing.description, CW);
    const maxL = 10;
    doc.text(lines.slice(0, maxL), M, y);
    y += Math.min(lines.length, maxL) * 5.2 + 4;
  }

  // ── Inclusions 2-col ──────────────────────────────────────────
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
        if (p && typeof p === "object") {
          name = (p.icon ? p.icon + " " : "") + (p.name ?? raw);
          price = p.price ?? ""; desc = p.description ?? "";
        }
      } catch {}
      fill(doc, [255, 249, 234], M, y - 4, CW, 7.5, 1.5);
      setFont(doc, "bold", 9, [140, 80, 15]);
      doc.text(name, M + 3, y);
      if (price) { setFont(doc, "bold", 9, NAVY); doc.text("Rs. " + price, W - M - 3, y, { align: "right" }); }
      y += 9;
      if (desc) {
        setFont(doc, "normal", 8, [100, 108, 128]);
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
  //  PAGE 2+ — Photo Gallery (original aspect ratios)
  // ═══════════════════════════════════════════════════════════════
  if (photos.length > 1) {
    addPage(doc, W, HDR, NAVY, GOLD, WHITE);
    y = HDR + 10;
    sectionHeader(doc, "PHOTO GALLERY", M, y, CW, NAVY);
    y += 12;

    const gap    = 5;
    const colW3  = (CW - gap) / 2;
    const maxCellH = 80; // max height per image

    // Process photos in pairs so we know row height before drawing either image
    for (let i = 1; i < photos.length; i += 2) {
      const imgA = photos[i];
      const imgB = photos[i + 1] ?? null;
      const { w: wA, h: hA } = fitDims(imgA.naturalW, imgA.naturalH, colW3, maxCellH);
      const { w: wB, h: hB } = imgB ? fitDims(imgB.naturalW, imgB.naturalH, colW3, maxCellH) : { w: 0, h: 0 };
      const rowH = imgB ? Math.max(hA, hB) : hA;

      if (y + rowH > H - 18) {
        addPage(doc, W, HDR, NAVY, GOLD, WHITE);
        y = HDR + 10;
      }

      // Image A
      const ax = M;
      doc.setFillColor(230, 232, 238);
      doc.rect(ax, y, colW3, rowH, "F");
      doc.addImage(imgA.dataUrl, "JPEG", ax, y + (rowH - hA) / 2, wA, hA, undefined, "FAST");
      doc.setDrawColor(...GOLD); doc.setLineWidth(0.3);
      doc.rect(ax, y, colW3, rowH);

      // Image B
      if (imgB) {
        const bx = M + colW3 + gap;
        doc.setFillColor(230, 232, 238);
        doc.rect(bx, y, colW3, rowH, "F");
        doc.addImage(imgB.dataUrl, "JPEG", bx, y + (rowH - hB) / 2, wB, hB, undefined, "FAST");
        doc.setDrawColor(...GOLD); doc.setLineWidth(0.3);
        doc.rect(bx, y, colW3, rowH);
      }

      y += rowH + gap;
    }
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

function fill(doc: any, rgb: readonly number[], x: number, y: number, w: number, h: number, r: number = 0) {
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

/** Calculate fit dimensions preserving aspect ratio within maxW × maxH */
function fitDims(imgW: number, imgH: number, maxW: number, maxH: number): { w: number; h: number } {
  const scale = Math.min(maxW / imgW, maxH / imgH);
  return { w: imgW * scale, h: imgH * scale };
}

/** Crop and scale an image to exactly fill targetW × targetH (centre crop). */
async function cropToFill(dataUrl: string, imgW: number, imgH: number, targetWmm: number, targetHmm: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img2d = new Image();
    img2d.onload = () => {
      const targetRatio = targetWmm / targetHmm;
      const imgRatio    = imgW / imgH;

      let srcX = 0, srcY = 0, srcW = imgW, srcH = imgH;
      if (imgRatio > targetRatio) {
        srcW = imgH * targetRatio;
        srcX = (imgW - srcW) / 2;
      } else {
        srcH = imgW / targetRatio;
        srcY = (imgH - srcH) / 2;
      }

      const MAX = 1920;
      const outW = Math.min(Math.round(srcW), MAX);
      const outH = Math.round(outW / targetRatio);

      const canvas = document.createElement("canvas");
      canvas.width  = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img2d, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
      resolve(canvas.toDataURL("image/jpeg", 0.87));
    };
    img2d.onerror = reject;
    img2d.src = dataUrl;
  });
}

/** Load an image as data URL preserving its natural dimensions.
 *  Strategy 1: crossOrigin=anonymous + canvas (works for CORS-enabled CDNs like Cloudinary).
 *  Strategy 2: server-side proxy fallback.
 */
async function loadImage(url: string): Promise<ImgInfo> {
  // Strategy 1 — canvas with CORS
  const v1 = await tryCanvas(url).catch(() => null);
  if (v1) return v1;

  // Strategy 2 — proxy (strips CORS requirement)
  const v2 = await tryProxy(url).catch(() => null);
  if (v2) return v2;

  throw new Error(`Could not load image: ${url}`);
}

async function tryCanvas(url: string): Promise<ImgInfo> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    const timer = setTimeout(() => { img.src = ""; reject(new Error("Timeout")); }, 12000);

    img.onload = () => {
      clearTimeout(timer);
      try {
        const MAX = 1920;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; }
        if (h > MAX) { w = Math.round(w * MAX / h); h = MAX; }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, w, h);
        // toDataURL throws if canvas is tainted
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        resolve({ dataUrl, naturalW: w, naturalH: h });
      } catch (e) { reject(e); }
    };
    img.onerror = () => { clearTimeout(timer); reject(new Error("onerror")); };
    img.src = url;
  });
}

async function tryProxy(url: string): Promise<ImgInfo> {
  const base = (import.meta.env.BASE_URL as string).replace(/\/$/, "");
  const proxyUrl = `${base}/api/image-proxy?url=${encodeURIComponent(url)}`;
  const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get("content-type") ?? "";
  if (!ct.startsWith("image/")) throw new Error(`Non-image content-type: ${ct}`);
  const blob = await res.blob();

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  return new Promise<ImgInfo>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ dataUrl, naturalW: img.naturalWidth, naturalH: img.naturalHeight });
    img.onerror = reject;
    img.src = dataUrl;
  });
}
