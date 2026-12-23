import { NextResponse, type NextRequest } from "next/server";

/**
 * Hauptadresse ist gutachten-trainer.de: Die alte Vercel-Adresse leitet dauerhaft um
 * (keine doppelten Inhalte für Suchmaschinen). API-Routen bleiben erreichbar, damit
 * ältere Webhook- oder Plugin-Konfigurationen nicht brechen; Vorschau-Deployments sind nicht betroffen.
 */
const ALT = new Set(["gutachten-trainer.vercel.app", "www.gutachten-trainer.de"]);
const ZIEL = "gutachten-trainer.de";

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase();
  if (!ALT.has(host) || req.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.protocol = "https:";
  url.host = ZIEL;
  url.port = "";
  return NextResponse.redirect(url, 308);
}

export const config = { matcher: ["/((?!_next/|favicon|icon).*)"] };
