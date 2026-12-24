import { NextResponse, type NextRequest } from "next/server";

/**
 * Hauptadresse ist gutachten-trainer.de: Die alte Vercel-Adresse leitet dauerhaft um
 * (keine doppelten Inhalte für Suchmaschinen). API-Routen bleiben erreichbar, damit
 * ältere Webhook- oder Plugin-Konfigurationen nicht brechen; Vorschau-Deployments sind nicht betroffen.
 */
const ALT = new Set(["gutachten-trainer.vercel.app", "www.gutachten-trainer.de"]);
const ZIEL = "gutachten-trainer.de";

const SCHREIBEND = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase();
  // Schutz vor fremden Seiten (CSRF): Schreibende API-Aufrufe aus dem Browser müssen von der eigenen Adresse kommen.
  // Server-zu-Server-Aufrufe (Stripe-Webhook, Claude-Plugin) senden keinen Origin-Header und sind nicht betroffen.
  if (req.nextUrl.pathname.startsWith("/api/") && SCHREIBEND.has(req.method)) {
    const origin = req.headers.get("origin");
    let fremd = false;
    try {
      fremd = !!origin && new URL(origin).host.toLowerCase() !== host;
    } catch {
      fremd = true;
    }
    if (fremd) return NextResponse.json({ fehler: "Ungültige Herkunft." }, { status: 403 });
  }
  if (!ALT.has(host) || req.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.protocol = "https:";
  url.host = ZIEL;
  url.port = "";
  return NextResponse.redirect(url, 308);
}

export const config = { matcher: ["/((?!_next/|favicon|icon).*)"] };
