import type { MetadataRoute } from "next";
import { SEITE_URL } from "@/lib/seite";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/einstellungen", "/profil", "/anmelden", "/auth/"] }],
    sitemap: `${SEITE_URL}/sitemap.xml`,
  };
}
