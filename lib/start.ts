/**
 * Warteliste bis zum Start. Vorher gibt es keine neuen Konten und keine Käufe; bestehende Konten laufen weiter.
 * Einen Tag vorher können sich alle registrieren, die auf der Warteliste stehen. Danach öffnet sich alles von selbst.
 * Ohne Mailversand (RESEND_API_KEY) könnte sich niemand eintragen, deshalb bleibt die Seite dann offen. WARTELISTE=1 erzwingt sie.
 * WARTELISTE=0 schaltet die Warteliste ab (lokale Tests, vorgezogener Start; danach neu bauen).
 */
export type Phase = "warteliste" | "frueh" | "offen";

export const START = Date.parse("2027-02-01T00:00:00+01:00");
const FRUEH = START - 24 * 3600_000;
export const START_TEXT = "1. Februar";
export const START_LANG = "Montag, 1. Februar 2027";

export const phaseAm = (jetzt: number): Phase => (jetzt >= START ? "offen" : jetzt >= FRUEH ? "frueh" : "warteliste");
const eingeschaltet = () => (process.env.WARTELISTE ? process.env.WARTELISTE === "1" : !!process.env.RESEND_API_KEY);
/** Nur auf dem Server: berücksichtigt den Schalter. */
export const phase = (jetzt = Date.now()): Phase => (eingeschaltet() ? phaseAm(jetzt) : "offen");

export const NOCH_ZU = `Neue Konten gibt es ab dem ${START_TEXT}. Trag dich in die Warteliste ein, dann bist du einen Tag früher dabei.`;
export const NUR_WARTELISTE = `Heute können sich nur Adressen von der Warteliste registrieren. Ab dem ${START_TEXT} ist die Seite für alle offen.`;

/** Wortlaut der Einwilligung. Er wird mit jedem Eintrag gespeichert. */
export const WARTELISTE_TEXT =
  "Mit dem Eintragen willigst du ein, dass wir dir zum Start von Gutachten-Trainer schreiben: eine Mail, wenn es losgeht, und höchstens zwei davor. Abmelden geht jederzeit über den Link in jeder Mail.";
