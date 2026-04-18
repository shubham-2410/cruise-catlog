import type { Listing } from "@workspace/api-client-react";

export async function downloadListingPDF(listing: Listing) {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentW = pageW - margin * 2;
  let y = margin;

  // ── Header band ──────────────────────────────────────────────────────────
  doc.setFillColor(13, 27, 62);
  doc.rect(0, 0, pageW, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("GYW Catalogues", margin, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(180, 180, 220);
  doc.text("Goa Yacht World  |  www.goayachtworld.com", margin, 27);

  doc.setDrawColor(202, 160, 68);
  doc.setLineWidth(1);
  doc.line(0, 38, pageW, 38);

  y = 50;

  // ── Photos ───────────────────────────────────────────────────────────────
  if (listing.photos && listing.photos.length > 0) {
    // Fetch all images in parallel (skip failures silently)
    const photoData: { url: string; data: string }[] = await Promise.all(
      listing.photos.map(async (url) => {
        try {
          const data = await fetchImageAsDataURL(url);
          return { url, data };
        } catch {
          return null as any;
        }
      })
    ).then(results => results.filter(Boolean));

    if (photoData.length > 0) {
      // Hero — first photo full-width 16:9
      const heroH = Math.round((contentW * 9) / 16);
      doc.addImage(photoData[0].data, "JPEG", margin, y, contentW, heroH, undefined, "FAST");
      y += heroH + 8;

      // Remaining photos — 2-column grid
      if (photoData.length > 1) {
        const colGap = 5;
        const colW = (contentW - colGap) / 2;
        const cellH = Math.round((colW * 9) / 16);

        // "Photo Gallery" label
        if (y > pageH - cellH - 20) { doc.addPage(); y = margin; }
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 120);
        doc.text("PHOTO GALLERY", margin, y);
        y += 5;

        let col = 0;
        for (let i = 1; i < photoData.length; i++) {
          if (col === 0 && y + cellH > pageH - 18) {
            doc.addPage();
            y = margin;
          }
          const x = margin + col * (colW + colGap);
          doc.addImage(photoData[i].data, "JPEG", x, y, colW, cellH, undefined, "FAST");
          col++;
          if (col === 2) {
            col = 0;
            y += cellH + 4;
          }
        }
        // If last row had only 1 image, advance y
        if (col !== 0) y += cellH + 4;
        y += 4;
      }
    }
  }

  // ── Listing name ─────────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(13, 27, 62);
  doc.text(listing.name, margin, y);
  y += 9;

  doc.setDrawColor(202, 160, 68);
  doc.setLineWidth(0.8);
  doc.line(margin, y, margin + 40, y);
  y += 7;

  // ── Price block ──────────────────────────────────────────────────────────
  const hasOffer = listing.offerPrice && listing.offerPrice > listing.sellingPrice;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 100, 120);
  doc.text("STARTING FROM", margin, y);
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(13, 27, 62);
  const priceStr = formatPrice(listing.sellingPrice);
  doc.text(priceStr, margin, y);

  if (hasOffer) {
    // Put strikethrough original price on its own line below — no overlap
    y += 7;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(180, 80, 80);
    const strikeStr = "Was: " + formatPrice(listing.offerPrice!);
    doc.text(strikeStr, margin, y);
    const stW = doc.getTextWidth(strikeStr);
    doc.setDrawColor(180, 80, 80);
    doc.setLineWidth(0.5);
    doc.line(margin, y - 1.5, margin + stW, y - 1.5);
  }
  y += 8;

  // ── Guest capacity pill ───────────────────────────────────────────────────
  if (listing.guestCapacity) {
    doc.setFillColor(237, 245, 255);
    doc.roundedRect(margin, y, 58, 8, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(13, 27, 62);
    doc.text(`Capacity: ${listing.guestCapacity} Guests`, margin + 3, y + 5.5);
    y += 13;
  }

  // ── Special offer pill ────────────────────────────────────────────────────
  if (hasOffer) {
    doc.setFillColor(202, 160, 68);
    doc.roundedRect(margin, y, 36, 8, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text("Special Offer", margin + 3, y + 5.5);
    y += 13;
  }

  // ── Description ──────────────────────────────────────────────────────────
  if (listing.description) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 80);
    const lines = doc.splitTextToSize(listing.description, contentW);
    doc.text(lines, margin, y);
    y += lines.length * 5 + 6;
  }

  // ── Inclusions ────────────────────────────────────────────────────────────
  if (listing.inclusions && listing.inclusions.length > 0) {
    if (y > pageH - 40) { doc.addPage(); y = margin; }

    doc.setFillColor(235, 250, 242);
    doc.roundedRect(margin, y, contentW, 8, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(20, 130, 80);
    doc.text("WHAT IS INCLUDED", margin + 3, y + 5.5);
    y += 12;

    for (const item of listing.inclusions) {
      if (y > pageH - 20) { doc.addPage(); y = margin; }
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(30, 100, 60);
      doc.text("[+]  " + item, margin + 3, y);
      y += 6.5;
    }
    y += 5;
  }

  // ── Extra Chargeable ──────────────────────────────────────────────────────
  if (listing.extraChargeable && listing.extraChargeable.length > 0) {
    if (y > pageH - 40) { doc.addPage(); y = margin; }

    doc.setFillColor(255, 248, 230);
    doc.roundedRect(margin, y, contentW, 8, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(180, 100, 20);
    doc.text("EXTRA CHARGEABLE (ADD-ONS)", margin + 3, y + 5.5);
    y += 12;

    for (const raw of listing.extraChargeable) {
      if (y > pageH - 20) { doc.addPage(); y = margin; }

      let icon = "", name = raw, price = "", description = "";
      try {
        const p = JSON.parse(raw);
        if (p && typeof p === "object") { icon = p.icon ?? ""; name = p.name ?? raw; price = p.price ?? ""; description = p.description ?? ""; }
      } catch {
        const sep = raw.indexOf('\n\n');
        if (sep !== -1) { name = raw.slice(0, sep); description = raw.slice(sep + 2).split('\n').filter(Boolean).join(', '); }
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(140, 80, 20);
      const label = (icon ? icon + "  " : "[+]  ") + name + (price ? "  —  Rs. " + price : "");
      doc.text(label, margin + 3, y);
      y += 6;

      if (description) {
        if (y > pageH - 15) { doc.addPage(); y = margin; }
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(170, 110, 40);
        const descLines = doc.splitTextToSize("     " + description, contentW - 6);
        doc.text(descLines, margin + 3, y);
        y += descLines.length * 5 + 2;
      }
    }
    y += 5;
  }

  // ── Details table ─────────────────────────────────────────────────────────
  const details: [string, string][] = [];
  if (listing.guestCapacity) details.push(["Capacity", `${listing.guestCapacity} guests`]);
  if (listing.whatsappNumber) details.push(["WhatsApp", listing.whatsappNumber]);
  if (listing.instagramUrl) details.push(["Instagram", listing.instagramUrl]);
  if (listing.youtubeUrl) details.push(["YouTube", listing.youtubeUrl]);
  if (listing.paymentLink) details.push(["Book Now", listing.paymentLink]);

  if (details.length > 0) {
    if (y > pageH - 40) { doc.addPage(); y = margin; }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(13, 27, 62);
    doc.text("Details", margin, y);
    y += 5;

    doc.setLineWidth(0.2);
    doc.setDrawColor(220, 220, 235);

    for (const [label, value] of details) {
      if (y > pageH - 30) { doc.addPage(); y = margin; }
      doc.setFillColor(248, 248, 252);
      doc.rect(margin, y, contentW, 9, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(80, 80, 100);
      doc.text(label, margin + 2, y + 6);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(30, 30, 50);
      const valText = doc.splitTextToSize(value, contentW - 42);
      doc.text(valText[0], margin + 38, y + 6);
      doc.line(margin, y + 9, margin + contentW, y + 9);
      y += 10;
    }
    y += 4;
  }

  // ── Online link ───────────────────────────────────────────────────────────
  const catalogUrl = window.location.origin + `/listing/${listing.id}`;
  if (y > pageH - 20) { doc.addPage(); y = margin; }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(80, 100, 180);
  doc.text("View online: " + catalogUrl, margin, y);

  // ── Footer on every page ──────────────────────────────────────────────────
  const totalPages = (doc.internal as any).getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFillColor(13, 27, 62);
    doc.rect(0, pageH - 12, pageW, 12, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(180, 180, 220);
    doc.text("(c) 2026 Goayachtworld  |  www.goayachtworld.com", margin, pageH - 4);
    doc.text(`Page ${i} of ${totalPages}`, pageW - margin, pageH - 4, { align: "right" });
  }

  doc.save(`${listing.name.replace(/[^a-z0-9]/gi, "_")}.pdf`);
}

function formatPrice(value: number): string {
  const rounded = Math.round(value);
  const str = rounded.toLocaleString("en-IN");
  return "Rs. " + str;
}

async function fetchImageAsDataURL(url: string): Promise<string> {
  // Use HTMLImageElement + Canvas so the browser's own image cache / CORS
  // handling is used instead of a raw fetch() which is often blocked.
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        // Scale down large images to keep PDF size reasonable (max 1600px wide)
        const MAX = 1600;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; }
        if (h > MAX) { w = Math.round(w * MAX / h); h = MAX; }

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      } catch {
        reject(new Error("Canvas export failed (possibly tainted)"));
      }
    };

    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));

    // Append a cache-bust only if not a data URI
    img.src = url.startsWith("data:") ? url : url + (url.includes("?") ? "&" : "?") + "_cb=" + Date.now();
  });
}
