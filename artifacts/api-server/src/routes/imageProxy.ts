import { Router } from "express";

const router = Router();

router.get("/image-proxy", async (req, res) => {
  const url = req.query["url"] as string;
  if (!url) return res.status(400).send("Missing url param");

  try {
    const target = new URL(url);
    // Basic allow-list: only proxy http/https
    if (!["http:", "https:"].includes(target.protocol)) {
      return res.status(400).send("Invalid URL");
    }

    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 GYWCatalogueBot/1.0" },
    });

    if (!response.ok) {
      return res.status(response.status).send("Upstream error");
    }

    const contentType = response.headers.get("content-type") || "image/jpeg";
    const buffer = await response.arrayBuffer();

    res.set("Content-Type", contentType);
    res.set("Cache-Control", "public, max-age=3600");
    res.set("Access-Control-Allow-Origin", "*");
    return res.send(Buffer.from(buffer));
  } catch {
    return res.status(500).send("Proxy fetch failed");
  }
});

export default router;
