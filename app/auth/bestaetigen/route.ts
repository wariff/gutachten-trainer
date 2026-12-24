import { NextResponse } from "next/server";
import { anmeldungOderWarteliste, linkPruefen, sichererPfad } from "@/lib/auth";
import { appUrl } from "@/lib/stripe";

export const runtime = "nodejs";

/**
 * Ziel des Login-Links.
 * - Mit token_hash (eigene Mail-Vorlage) oder dev-Token: direkt prüfen, Sitzung starten, weiterleiten.
 * - Ohne (Standard-Mail von Supabase): Das Token steht im #-Teil der Adresse, den nur der Browser sieht.
 *   Eine kleine Seite liest es aus und schickt es an /api/auth/fragment.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const basis = appUrl(req);
  const ziel = sichererPfad(url.searchParams.get("weiter"));
  if (url.searchParams.has("token_hash") || url.searchParams.has("dev")) {
    const nutzer = await linkPruefen(url.searchParams);
    if (!nutzer) return NextResponse.redirect(`${basis}/anmelden?fehler=link`);
    if (!(await anmeldungOderWarteliste(nutzer.authId, nutzer.email))) return NextResponse.redirect(`${basis}/registrieren?fehler=warteliste`);
    return NextResponse.redirect(`${basis}${ziel}${ziel.includes("?") ? "&" : "?"}login=ok`);
  }
  const seite = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Anmeldung …</title>
<style>body{font-family:system-ui,sans-serif;color:#232941;background:#fff;display:grid;place-items:center;min-height:90vh;margin:0}</style></head>
<body><p>Anmeldung wird abgeschlossen …</p>
<script>
(async () => {
  const h = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, "", location.pathname + location.search);
  const t = h.get("access_token");
  if (!t) { location.replace("/anmelden?fehler=link"); return; }
  try {
    const r = await fetch("/api/auth/fragment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ access_token: t, weiter: ${JSON.stringify(ziel)} }) });
    const d = await r.json();
    location.replace(r.ok ? d.ziel : "/anmelden?fehler=link");
  } catch { location.replace("/anmelden?fehler=link"); }
})();
</script></body></html>`;
  return new NextResponse(seite, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
