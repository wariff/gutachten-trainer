/** Wortlaut der Einwilligung. Er wird mit jeder Zustimmung gespeichert; Änderungen gelten nur für neue Zustimmungen. */
export const NEWSLETTER_TEXT =
  "Schickt mir den Newsletter mit Übungsfällen, Lerntipps und Neuigkeiten zum Gutachten-Trainer, auch zu Angeboten, etwa einmal pro Woche per E-Mail. Abmelden geht jederzeit über den Link in jeder Mail oder in den Einstellungen.";

/**
 * Wer den Haken beim Registrieren setzt, hat die Adresse noch nicht bestätigt. Der Wunsch bleibt deshalb nur in diesem
 * Browser vorgemerkt und wird erst wirksam, wenn sich dieselbe Adresse hier über die Bestätigungsmail angemeldet hat.
 * "__" im Schlüssel: kein Abgleich mit dem Konto, kein Export.
 */
const VORMERKUNG = "gutachten-trainer:__newsletter";
const GUELTIG_MS = 24 * 3600_000;

export function newsletterVormerken(email: string, ja: boolean) {
  try {
    if (ja) localStorage.setItem(VORMERKUNG, JSON.stringify({ email: email.trim().toLowerCase(), am: Date.now() }));
    else localStorage.removeItem(VORMERKUNG);
  } catch {
    /* Speicher nicht verfügbar: Einwilligung bleibt in den Einstellungen möglich */
  }
}

export const newsletterSetzen = (aktiv: boolean) =>
  fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aktiv }) });

/** Nach bestätigter Anmeldung: Vormerkung einlösen, wenn sie zu dieser Adresse gehört. */
export async function newsletterEinloesen(email: string | null | undefined) {
  if (!email) return;
  try {
    const roh = localStorage.getItem(VORMERKUNG);
    if (!roh) return;
    const v = JSON.parse(roh) as { email?: string; am?: number };
    const gueltig = Date.now() - (v.am ?? 0) < GUELTIG_MS;
    if (gueltig && v.email !== email.toLowerCase()) return;
    localStorage.removeItem(VORMERKUNG); // zuerst entfernen, damit nichts doppelt gesendet wird
    if (gueltig && !(await newsletterSetzen(true)).ok) localStorage.setItem(VORMERKUNG, roh);
  } catch {
    /* nicht verfügbar */
  }
}
