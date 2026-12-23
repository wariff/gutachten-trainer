/** Hauptadresse der Website. */
export const HAUPTADRESSE = "https://gutachten-trainer.de";

/**
 * Konfigurierte Basisadresse. Die frühere Vercel-Produktionsadresse wird auf die Hauptadresse
 * abgebildet, damit eine alte NEXT_PUBLIC_APP_URL keine Links auf vercel.app erzeugt.
 */
export function konfigurierteUrl(): string | null {
  const v = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  if (!v) return null;
  return /^https:\/\/gutachten-trainer\.vercel\.app$/i.test(v) ? HAUPTADRESSE : v;
}

/** Öffentliche Basisadresse für Sitemap, Canonical-Links und strukturierte Daten. */
export const SEITE_URL = konfigurierteUrl() ?? HAUPTADRESSE;

/** Einheitliche Metadaten: Titel, Beschreibung, Canonical-Link und Open Graph. */
export function seiteMeta(titel: string, beschreibung: string, pfad: string) {
  return {
    title: titel,
    description: beschreibung,
    alternates: { canonical: pfad },
    openGraph: { title: titel, description: beschreibung, url: pfad, siteName: "Gutachten-Trainer", locale: "de_DE", type: "website" as const },
  };
}
