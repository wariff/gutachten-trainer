import type { ErklaerungEingabe } from "../erklaerung";
import type { LoeserAusgabe, KritikerMangel } from "../agenten/schemas";
import type { DiagnoseFehler } from "../agenten/schemas";
import type { RasterId } from "../wissen/raster";

export type Gebiet = "zivil" | "straf" | "oeffentlich";

export type FallDB = {
  id: string;
  titel: string;
  rechtsgebiet: Gebiet;
  rechtsgebietDetail: string;
  schwierigkeit: string;
  sachverhalt: string;
  fallfrage: string;
  konzepte: string[];
  ownerId: string | null;
  isPublic: boolean;
  orgId?: string | null;
};

export type Skizze = { caseId: string; gliederung: string; schwerpunkte: string[]; geprueftVon: string | null; geprueftAm: string | null };

export type Musterloesung = {
  caseId: string;
  inhalt: LoeserAusgabe;
  kritikerFreigabe: boolean;
  kritikerRunden: number;
  kritikerMaengel: KritikerMangel[];
  version: number;
  modell: string;
};

export type Abgabe = { id: string; userId: string; caseId: string; gliederung: string; text: string; ocrQuelle: string | null; erstelltAm: string };

export type DiagnoseDB = {
  submissionId: string;
  fehler: DiagnoseFehler[];
  richtig: string[];
  rohpunkte: Record<RasterId, { punkte: number; begruendung: string }>;
  punkteSchaetzung: number;
  punkteMin: number;
  punkteMax: number;
  tutorFeedback: unknown;
  modell: string;
};

export type LernerKonzept = { conceptId: string; beherrschung: number; letztePruefung: string | null; fehleranzahl: number; notiz: string | null };
export type LernerMuster = { fehlertyp: string; haeufigkeit: number; letzteBeobachtung: string | null };
export type Norm = { gesetz: string; paragraph: string; absatz: string; titel: string | null; text: string; stand: string | null };

export type Konto = { userId: string; authId: string | null; email: string | null };
export type Rolle = "studierende" | "lehrende" | "admin";
export type Organisation = {
  id: string; name: string; typ: "uni" | "fh_verwaltung" | "repetitorium" | "sonstige";
  domains: string[]; plaetze: number; laufzeitEnde: string; stripeCustomerId: string | null;
};
export type Mitgliedschaft = { orgId: string; userId: string; rolle: Rolle; beigetretenAm: string };
export type Einladung = { code: string; orgId: string; rolle: Exclude<Rolle, "admin">; maxNutzungen: number; genutzt: number; ablauf: string | null };

export type Abo = { plan: "free" | "plus" | "examen"; stripeCustomerId: string | null; periodeEnde: string | null; email: string | null;
  /** Beginn des Abos und Anlage des Kontos: bestimmen den Monatszeitraum (lib/zeitraum.ts). */
  anker: string | null; erstelltAm: string | null;
};

/** Zeile der Betreiber-Übersicht. */
export type AdminKonto = {
  userId: string; email: string; plan: "free" | "plus" | "examen"; periodeEnde: string | null; stripeCustomerId: string | null;
  erstelltAm: string | null; campus: boolean; nutzung: Record<string, number>;
};

export type RepNiveau = "grundlagen" | "fortgeschritten" | "examen";
export type RepPunkt = { titel: string; schwerpunkt: "hoch" | "mittel" | "gering"; status: "offen" | "aktiv" | "erledigt"; versuche: number; hilfen: number; konzepte: string[] };
export type RepNachricht = { rolle: "repetitor" | "ich"; text: string; zeit: string; bewertung?: string; erklaerung?: string | null };
export type RepSitzung = {
  id: string; userId: string; caseId: string; niveau: RepNiveau;
  punkte: RepPunkt[]; aktuell: number; verlauf: RepNachricht[];
  abgeschlossen: boolean; selbstkorrekturen: number; erstelltAm: string; aktualisiertAm: string;
};

export type NutzerDatum = { schluessel: string; wert: unknown; aktualisiertAm: string };
export type BesuchTag = { tag: string; besucher: number; aufrufe: number };
export type BesuchSeite = { pfad: string; aufrufe: number };
export type BesuchQuelle = { quelle: string; besucher: number; konten: number };
export type KiNutzung = { route: string; modell: string; eingabe: number; ausgabe: number; kostenCent: number };
export type KiKosten = { route: string; aufrufe: number; kostenCent: number };
/** Widerruf oder Kündigung aus dem Online-Formular. */
export type Erklaerung = ErklaerungEingabe & { eingang: string };
export type NewsletterEintrag = { email: string; seit: string; token: string };

export type QualitaetEintrag = {
  id?: string;
  erstelltAm?: string;
  agent: string;
  pruefung: "normen" | "kritiker" | "diagnose_kritik" | "rep_kritik" | "tutor_kritik";
  bezug: string | null;
  befunde: unknown;
  korrigiert: boolean;
  entfernt: boolean;
};

export interface Store {
  repSitzung(id: string): Promise<RepSitzung | null>;
  repSitzungSpeichern(r: RepSitzung): Promise<void>;
  repAbgeschlossen(userId: string, caseId: string): Promise<boolean>;
  // Konto & Sitzungen
  konto(userId: string): Promise<Konto>;
  kontoPerEmail(email: string): Promise<Konto | null>;
  kontoVerknuepfen(userId: string, authId: string | null, email: string): Promise<void>;
  sitzungAnlegen(tokenHash: string, userId: string, ablauf: string): Promise<void>;
  sitzungNutzer(tokenHash: string): Promise<string | null>;
  sitzungLoeschen(tokenHash: string): Promise<void>;
  // Campus
  orgAnlegen(o: Omit<Organisation, "id">): Promise<Organisation>;
  org(id: string): Promise<Organisation | null>;
  orgsPerDomain(domain: string): Promise<Organisation[]>;
  mitgliedschaften(userId: string): Promise<Mitgliedschaft[]>;
  mitglieder(orgId: string): Promise<Mitgliedschaft[]>;
  mitgliedSetzen(m: Mitgliedschaft): Promise<void>;
  mitgliedEntfernen(orgId: string, userId: string): Promise<void>;
  einladungAnlegen(e: Einladung): Promise<void>;
  einladung(code: string): Promise<Einladung | null>;
  einladungen(orgId: string): Promise<Einladung[]>;
  einladungGenutzt(code: string): Promise<void>;
  orgFaelle(orgId: string): Promise<FallDB[]>;
  skizzeSpeichern(s: Skizze & { erstelltVon: string | null }): Promise<void>;
  orgSetzen(id: string, o: Partial<Omit<Organisation, "id">>): Promise<void>;
  /** Diagnosen aller Abgaben der angegebenen Nutzer:innen (für anonymisierte Kursstatistik). */
  diagnosenVon(userIds: string[], seit: string): Promise<{ caseId: string; diagnose: DiagnoseDB }[]>;
  /** Betreiber-Übersicht: alle Konten mit E-Mail samt Verbrauch im laufenden Zeitraum (dazu Guthaben als "punkte"), dazu die Zahl anonymer Sitzungen. */
  adminKonten(): Promise<{ konten: AdminKonto[]; anonym: number }>;
  abo(userId: string): Promise<Abo>;
  aboSetzen(userId: string, a: Partial<Abo>): Promise<void>;
  nutzerPerStripeKunde(customerId: string): Promise<string | null>;
  /** true, wenn das Ereignis neu ist (und jetzt als verarbeitet markiert wurde). */
  stripeEreignisNeu(id: string, typ: string): Promise<boolean>;
  /** `zeitraum`: erster Tag des laufenden Zeitraums oder "punkte". */
  nutzung(userId: string, zeitraum: string): Promise<Record<string, number>>;
  nutzungErhoehen(userId: string, zeitraum: string, art: string, menge: number): Promise<number>;
  art: "supabase" | "speicher";
  fall(id: string): Promise<FallDB | null>;
  faelle(): Promise<FallDB[]>;
  fallAnlegen(f: FallDB): Promise<FallDB>;
  skizze(caseId: string): Promise<Skizze | null>;
  musterloesung(caseId: string): Promise<Musterloesung | null>;
  musterloesungSpeichern(m: Musterloesung): Promise<void>;
  abgabeSpeichern(a: Omit<Abgabe, "id" | "erstelltAm">): Promise<Abgabe>;
  abgabe(id: string): Promise<Abgabe | null>;
  abgaben(userId: string, caseId: string): Promise<Abgabe[]>;
  diagnoseSpeichern(d: DiagnoseDB): Promise<void>;
  diagnose(submissionId: string): Promise<DiagnoseDB | null>;
  lernerKonzepte(userId: string): Promise<LernerKonzept[]>;
  lernerKonzeptSetzen(userId: string, k: LernerKonzept): Promise<void>;
  lernerMuster(userId: string): Promise<LernerMuster[]>;
  lernerMusterZaehlen(userId: string, fehlertyp: string): Promise<void>;
  nutzerSichern(userId: string): Promise<void>;
  apiKeySetzen(userId: string, hash: string): Promise<void>;
  nutzerPerApiKey(hash: string): Promise<string | null>;
  normen(gesetz: string, paragraph: string): Promise<Norm[]>;
  // Lernstand pro Konto (geräteübergreifend)
  datenLesen(userId: string): Promise<NutzerDatum[]>;
  datenSchreiben(userId: string, setzen: Record<string, unknown>, loeschen: string[]): Promise<string>;
  // Qualitätsprotokoll
  protokollieren(e: QualitaetEintrag): Promise<void>;
  protokoll(limit: number): Promise<QualitaetEintrag[]>;
  // Allgemeine Zähler (atomar; Rückgabe: neuer Stand)
  zaehlerErhoehen(schluessel: string, zeitraum: string, menge: number): Promise<number>;
  // Besucherzähler
  besuchZaehlen(tag: string, kennung: string, pfad: string, quelle: string): Promise<void>;
  /** Rechnet ein neues Konto der Quelle dieser Tageskennung zu (nur Summe, kein Bezug zum Konto). */
  besuchKonto(tag: string, kennung: string): Promise<void>;
  besuchQuellen(ab: string): Promise<BesuchQuelle[]>;
  kiNutzungSpeichern(n: KiNutzung): Promise<void>;
  /** Kosten je Aufgabe seit einem Zeitpunkt (ISO). */
  kiKosten(ab: string): Promise<KiKosten[]>;
  newsletterAktiv(userId: string): Promise<boolean>;
  newsletterAnmelden(userId: string, email: string, einwilligung: string): Promise<void>;
  newsletterAbmelden(wer: { userId: string } | { token: string }): Promise<void>;
  newsletterListe(): Promise<NewsletterEintrag[]>;
  /** Warteliste: `neu` = Adresse war noch nicht eingetragen. Unbestätigte Einträge verfallen 14 Tage nach der Bestätigungsmail. */
  wartelisteEintragen(email: string, einwilligung: string): Promise<{ token: string; bestaetigt: boolean; neu: boolean }>;
  /** null, wenn es den Eintrag nicht (mehr) gibt. neu nur beim ersten Klick. */
  wartelisteBestaetigen(token: string): Promise<{ neu: boolean } | null>;
  wartelisteAbmelden(token: string): Promise<void>;
  wartelisteMailGesendet(token: string): Promise<void>;
  /** Einträge, deren Bestätigungsmail noch aussteht, älteste zuerst, höchstens 1000. */
  wartelisteAusstehend(): Promise<{ email: string; token: string }[]>;
  wartelisteBestaetigt(email: string): Promise<boolean>;
  wartelisteListe(): Promise<NewsletterEintrag[]>;
  erklaerungAnlegen(e: Erklaerung): Promise<void>;
  /** Neueste zuerst, höchstens 100. */
  erklaerungen(): Promise<Erklaerung[]>;
  besuche(tageAb: string, seitenAb: string): Promise<{ tage: BesuchTag[]; seiten: BesuchSeite[] }>;
}
