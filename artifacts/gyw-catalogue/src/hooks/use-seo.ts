import { useEffect } from "react";

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  ogImage?: string;
  ogType?: string;
  canonicalUrl?: string;
}

function setMeta(name: string, content: string, isProperty = false) {
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeMeta(name: string, isProperty = false) {
  const attr = isProperty ? "property" : "name";
  const el = document.querySelector(`meta[${attr}="${name}"]`);
  if (el) el.remove();
}

export function useSEO({ title, description, keywords, ogImage, ogType = "website", canonicalUrl }: SEOProps) {
  useEffect(() => {
    const prevTitle = document.title;

    if (title) document.title = title;
    if (description) setMeta("description", description);
    if (keywords && keywords.length > 0) setMeta("keywords", keywords.join(", "));
    if (ogType) setMeta("og:type", ogType, true);
    if (title) setMeta("og:title", title, true);
    if (description) setMeta("og:description", description, true);
    if (ogImage) setMeta("og:image", ogImage, true);
    setMeta("og:site_name", "Goa Yacht World", true);

    // Twitter Card
    setMeta("twitter:card", ogImage ? "summary_large_image" : "summary");
    if (title) setMeta("twitter:title", title);
    if (description) setMeta("twitter:description", description);
    if (ogImage) setMeta("twitter:image", ogImage);

    // Canonical
    if (canonicalUrl) {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.setAttribute("rel", "canonical");
        document.head.appendChild(link);
      }
      link.setAttribute("href", canonicalUrl);
    }

    return () => {
      document.title = prevTitle;
    };
  }, [title, description, keywords?.join(","), ogImage, ogType, canonicalUrl]);
}
