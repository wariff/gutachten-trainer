import { kostenSumme, quellenSumme } from "./quellen";
import { zeitraum } from "../zeitraum";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { bibliothek, bibliotheksFall, bibliotheksSkizze } from "./bibliothek";
import type { RepSitzung, Abgabe, Abo, DiagnoseDB, Einladung, Erklaerung, FallDB, Konto, LernerKonzept, LernerMuster, Mitgliedschaft, Musterloesung, Norm, Organisation, QualitaetEintrag, Skizze, Store } from "./typen";

/** In-Memory-Speicher für Entwicklung und Tests (ohne Supabase). Daten gehen beim Neustart verloren. */
export function speicherStore(): Store {
  const eigeneFaelle = new Map<string, FallDB>();
  const loesungen = new Map<string, Musterloesung>();
  const abgaben = new Map<string, Abgabe>();
  const diagnosen = new Map<string, DiagnoseDB>();
  const konzepte = new Map<string, Map<string, LernerKonzept>>();
  const muster = new Map<string, Map<string, LernerMuster>>();
  const nutzer = new Set<string>();
  const keys = new Map<string, string>();
  let normCache: Norm[] | null = null;
  const erklaerungListe: Erklaerung[] = [];
  const protokollListe: QualitaetEintrag[] = [];
  const daten = new Map<string, Map<string, { wert: unknown; t: string }>>();
  const allgemein = new Map<string, number>();
  const besuchTage = new Map<string, { kennungen: Map<string, string>; aufrufe: number; seiten: Map<string, number> }>();
  const quellen = new Map<string, { tag: string; quelle: string; besucher: number; konten: number }>(); // key tag|quelle
  const quelleErhoehen = (tag: string, quelle: string, feld: "besucher" | "konten") => {
    const q = quellen.get(`${tag}|${quelle}`) ?? { tag, quelle, besucher: 0, konten: 0 };
    q[feld]++;
    quellen.set(`${tag}|${quelle}`, q);
  };
  const kiNutzung: { route: string; kostenCent: number; am: string }[] = [];
  const newsletter = new Map<string, { email: string; einwilligung: string; seit: string; abgemeldet: boolean; token: string }>();
  const warteliste = new Map<string, { email: string; einwilligung: string; seit: string | null; mail: boolean; token: string }>(); // key E-Mail
  const abos = new Map<string, Abo>();
  const ereignisse = new Set<string>();
  const zaehler = new Map<string, number>();
  const konten = new Map<string, Konto>();
  const sitzungen = new Map<string, { userId: string; ablauf: string }>();
  const orgs = new Map<string, Organisation>();
  const mitglieder = new Map<string, Mitgliedschaft>(); // key org|user
  const einladungen = new Map<string, Einladung>();
  const skizzen = new Map<string, Skizze>();
  const repSitzungen = new Map<string, RepSitzung>();

  const ladeNormen = (): Norm[] => {
    if (normCache) return normCache;
    const dir = path.join(process.cwd(), "data", "normen");
    normCache = existsSync(dir)
      ? readdirSync(dir).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Norm[])
      : [];
    return normCache;
  };

  return {
    art: "speicher",
    async repSitzung(id) { const r = repSitzungen.get(id); return r ? structuredClone(r) : null; },
    async repSitzungSpeichern(r) { repSitzungen.set(r.id, structuredClone(r)); },
    async repAbgeschlossen(u, c) { return [...repSitzungen.values()].some((r) => r.userId === u && r.caseId === c && r.abgeschlossen); },
    async adminKonten() {
      const liste = [...konten.values()].filter((k) => k.email);
      return {
        anonym: 0,
        konten: await Promise.all(liste.map(async (k) => {
          const a = await this.abo(k.userId);
          return { userId: k.userId, email: k.email!, plan: a.plan, periodeEnde: a.periodeEnde, stripeCustomerId: a.stripeCustomerId, erstelltAm: a.erstelltAm, campus: [...mitglieder.values()].some((m) => m.userId === k.userId), nutzung: { ...(await this.nutzung(k.userId, zeitraum(a).start)), punkte: (await this.nutzung(k.userId, "punkte")).guthaben ?? 0 } };
        })),
      };
    },
    async abo(u) { return abos.get(u) ?? { plan: "free", stripeCustomerId: null, periodeEnde: null, email: null, anker: null, erstelltAm: null }; },
    async aboSetzen(u, a) { abos.set(u, { ...(await this.abo(u)), ...a }); },
    async nutzerPerStripeKunde(c) { for (const [u, a] of abos) if (a.stripeCustomerId === c) return u; return null; },
    async stripeEreignisNeu(id) { if (ereignisse.has(id)) return false; ereignisse.add(id); return true; },
    async nutzung(u, m) {
      const r: Record<string, number> = {};
      for (const [k, v] of zaehler) { const [uu, mm, art] = k.split("|"); if (uu === u && mm === m) r[art] = v; }
      return r;
    },
    async nutzungErhoehen(u, m, art, menge) { const k = `${u}|${m}|${art}`; const n = (zaehler.get(k) ?? 0) + menge; zaehler.set(k, n); return n; },
    async fall(id) { return bibliotheksFall(id) ?? eigeneFaelle.get(id) ?? null; },
    async konto(u) { return konten.get(u) ?? { userId: u, authId: null, email: null }; },
    async kontoPerEmail(e) { for (const k of konten.values()) if (k.email === e.toLowerCase()) return k; return null; },
    async kontoVerknuepfen(u, authId, email) { konten.set(u, { userId: u, authId, email: email.toLowerCase() }); },
    async sitzungAnlegen(h, u, ablauf) { sitzungen.set(h, { userId: u, ablauf }); },
    async sitzungNutzer(h) { const s = sitzungen.get(h); return s && s.ablauf > new Date().toISOString() ? s.userId : null; },
    async sitzungLoeschen(h) { sitzungen.delete(h); },
    async orgAnlegen(o) { const neu = { ...o, id: randomUUID() }; orgs.set(neu.id, neu); return neu; },
    async org(id) { return orgs.get(id) ?? null; },
    async orgsPerDomain(d) { return [...orgs.values()].filter((o) => o.domains.includes(d.toLowerCase())); },
    async orgSetzen(id, o) { const alt = orgs.get(id); if (alt) orgs.set(id, { ...alt, ...o }); },
    async mitgliedschaften(u) { return [...mitglieder.values()].filter((m) => m.userId === u); },
    async mitglieder(o) { return [...mitglieder.values()].filter((m) => m.orgId === o); },
    async mitgliedSetzen(m) { mitglieder.set(`${m.orgId}|${m.userId}`, m); },
    async mitgliedEntfernen(o, u) { mitglieder.delete(`${o}|${u}`); },
    async einladungAnlegen(e) { einladungen.set(e.code, e); },
    async einladung(c) { return einladungen.get(c) ?? null; },
    async einladungen(o) { return [...einladungen.values()].filter((e) => e.orgId === o); },
    async einladungGenutzt(c) { const e = einladungen.get(c); if (e) e.genutzt++; },
    async orgFaelle(o) { return [...eigeneFaelle.values()].filter((f) => f.orgId === o); },
    async skizzeSpeichern(s) { skizzen.set(s.caseId, { caseId: s.caseId, gliederung: s.gliederung, schwerpunkte: s.schwerpunkte, geprueftVon: s.geprueftVon, geprueftAm: s.geprueftAm }); },
    async diagnosenVon(ids, seit) {
      const set = new Set(ids);
      return [...abgaben.values()]
        .filter((a) => set.has(a.userId) && a.erstelltAm >= seit && diagnosen.has(a.id))
        .map((a) => ({ caseId: a.caseId, diagnose: diagnosen.get(a.id)! }));
    },
    async faelle() { return bibliothek(); },
    async fallAnlegen(f) { eigeneFaelle.set(f.id, f); return f; },
    async skizze(id) { return bibliotheksSkizze(id) ?? skizzen.get(id) ?? null; },
    async musterloesung(id) { return loesungen.get(id) ?? null; },
    async musterloesungSpeichern(m) { loesungen.set(m.caseId, m); },
    async abgabeSpeichern(a) {
      const neu = { ...a, id: randomUUID(), erstelltAm: new Date().toISOString() };
      abgaben.set(neu.id, neu);
      return neu;
    },
    async abgabe(id) { return abgaben.get(id) ?? null; },
    async abgaben(u, c) { return [...abgaben.values()].filter((a) => a.userId === u && a.caseId === c); },
    async diagnoseSpeichern(d) { diagnosen.set(d.submissionId, d); },
    async diagnose(id) { return diagnosen.get(id) ?? null; },
    async lernerKonzepte(u) { return [...(konzepte.get(u)?.values() ?? [])]; },
    async lernerKonzeptSetzen(u, k) {
      if (!konzepte.has(u)) konzepte.set(u, new Map());
      konzepte.get(u)!.set(k.conceptId, k);
    },
    async lernerMuster(u) { return [...(muster.get(u)?.values() ?? [])]; },
    async lernerMusterZaehlen(u, typ) {
      if (!muster.has(u)) muster.set(u, new Map());
      const m = muster.get(u)!;
      const alt = m.get(typ);
      m.set(typ, { fehlertyp: typ, haeufigkeit: (alt?.haeufigkeit ?? 0) + 1, letzteBeobachtung: new Date().toISOString() });
    },
    async nutzerSichern(u) { nutzer.add(u); },
    async apiKeySetzen(u, h) { for (const [k, v] of keys) if (v === u) keys.delete(k); keys.set(h, u); },
    async nutzerPerApiKey(h) { return keys.get(h) ?? null; },
    async datenLesen(u) {
      return [...(daten.get(u) ?? new Map()).entries()].map(([schluessel, x]) => ({ schluessel, wert: x.wert, aktualisiertAm: x.t }));
    },
    async datenSchreiben(u, setzen, loeschen) {
      const t = new Date().toISOString();
      const m = daten.get(u) ?? new Map<string, { wert: unknown; t: string }>();
      for (const [k, v] of Object.entries(setzen)) m.set(k, { wert: v, t });
      for (const k of loeschen) m.delete(k);
      daten.set(u, m);
      return t;
    },
    async protokollieren(e) { protokollListe.unshift({ ...e, id: crypto.randomUUID(), erstelltAm: new Date().toISOString() }); protokollListe.splice(500); },
    async protokoll(limit) { return protokollListe.slice(0, limit); },
    async zaehlerErhoehen(schluessel, zeitraum, menge) {
      const k = `${schluessel}|${zeitraum}`;
      const n = Math.max(0, (allgemein.get(k) ?? 0) + menge);
      allgemein.set(k, n);
      return n;
    },
    async besuchZaehlen(tag, kennung, pfad, quelle) {
      const t = besuchTage.get(tag) ?? { kennungen: new Map<string, string>(), aufrufe: 0, seiten: new Map<string, number>() };
      if (!t.kennungen.has(kennung)) { t.kennungen.set(kennung, quelle); quelleErhoehen(tag, quelle, "besucher"); }
      t.aufrufe++; t.seiten.set(pfad, (t.seiten.get(pfad) ?? 0) + 1);
      besuchTage.set(tag, t);
    },
    async besuchKonto(tag, kennung) { quelleErhoehen(tag, besuchTage.get(tag)?.kennungen.get(kennung) ?? "unbekannt", "konten"); },
    async besuchQuellen(ab) { return quellenSumme([...quellen.values()].filter((q) => q.tag >= ab)); },
    async kiNutzungSpeichern(n) { kiNutzung.push({ route: n.route, kostenCent: n.kostenCent, am: new Date().toISOString() }); },
    async kiKosten(ab) { return kostenSumme(kiNutzung.filter((n) => n.am >= ab)); },
    async newsletterAktiv(u) { const n = newsletter.get(u); return !!n && !n.abgemeldet; },
    async newsletterAnmelden(u, email, einwilligung) {
      const alt = newsletter.get(u);
      if (alt && !alt.abgemeldet && alt.email === email) return;
      newsletter.set(u, { email, einwilligung, seit: new Date().toISOString(), abgemeldet: false, token: alt?.token ?? crypto.randomUUID() });
    },
    async newsletterAbmelden(wer) {
      const n = "userId" in wer ? newsletter.get(wer.userId) : [...newsletter.values()].find((x) => x.token === wer.token);
      if (n) n.abgemeldet = true;
    },
    async newsletterListe() { return [...newsletter.values()].filter((n) => !n.abgemeldet).map(({ email, seit, token }) => ({ email, seit, token })); },
    async wartelisteEintragen(email, einwilligung) {
      const da = warteliste.get(email);
      if (da) return { token: da.token, bestaetigt: !!da.seit, neu: false };
      const token = crypto.randomUUID();
      warteliste.set(email, { email, einwilligung, seit: null, mail: false, token });
      return { token, bestaetigt: false, neu: true };
    },
    async wartelisteBestaetigen(token) {
      const e = [...warteliste.values()].find((x) => x.token === token);
      if (!e) return null;
      const neu = !e.seit;
      e.seit ??= new Date().toISOString();
      return { neu };
    },
    async wartelisteAbmelden(token) { for (const [k, e] of warteliste) if (e.token === token) warteliste.delete(k); },
    async wartelisteMailGesendet(token) { for (const e of warteliste.values()) if (e.token === token) e.mail = true; },
    async wartelisteAusstehend() { return [...warteliste.values()].filter((e) => !e.mail && !e.seit).map(({ email, token }) => ({ email, token })); },
    async wartelisteBestaetigt(email) { return !!warteliste.get(email.toLowerCase())?.seit; },
    async wartelisteListe() { return [...warteliste.values()].flatMap(({ email, seit, token }) => (seit ? [{ email, seit, token }] : [])); },
    async erklaerungAnlegen(e) { erklaerungListe.unshift(e); },
    async erklaerungen() { return erklaerungListe.slice(0, 100); },
    async besuche(tageAb, seitenAb) {
      const summe = new Map<string, number>();
      for (const [tag, t] of besuchTage) if (tag >= seitenAb) for (const [p, n] of t.seiten) summe.set(p, (summe.get(p) ?? 0) + n);
      return {
        tage: [...besuchTage].filter(([tag]) => tag >= tageAb).map(([tag, t]) => ({ tag, besucher: t.kennungen.size, aufrufe: t.aufrufe })),
        seiten: [...summe].map(([pfad, aufrufe]) => ({ pfad, aufrufe })),
      };
    },
    async normen(g, p) {
      const gesetz = g.toUpperCase();
      return ladeNormen().filter((n) => n.gesetz.toUpperCase() === gesetz && n.paragraph === p);
    },
  };
}
