import type { MetadataRoute } from "next";
import { artikelListe } from "@/lib/blog";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { SEITE_URL } from "@/lib/seite";
import { phase } from "@/lib/start";

export default function sitemap(): MetadataRoute.Sitemap {
  const seiten = ["", "/blog", "/faelle", "/leitfaden", "/preise", "/campus", "/ueber", ...(phase() === "offen" ? [] : ["/warteliste"])].map((p) => ({ url: `${SEITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
  const blog = artikelListe().map((a) => ({ url: `${SEITE_URL}/blog/${a.slug}`, lastModified: a.datum, changeFrequency: "monthly" as const, priority: 0.8 }));
  const faelle = oeffentlicheFaelle().map((f) => ({ url: `${SEITE_URL}/fall/${f.id}`, changeFrequency: "monthly" as const, priority: 0.6 }));
  return [...seiten, ...blog, ...faelle];
}
