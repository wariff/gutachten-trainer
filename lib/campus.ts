import { randomBytes, randomUUID } from "node:crypto";
import { URSACHE_LABEL, type Fehlerursache } from "./agenten/schemas";
import { store } from "./db";
import type { Abo, Einladung, FallDB, Mitgliedschaft, Organisation, Rolle } from "./db/typen";
import { findeKonzept, KONZEPTE } from "./konzepte";
import type { Plan } from "./plaene";

/** Mindestgröße für Kursstatistiken (k-Anonymität): darunter nur Zählwerte. */
export const MIN_GRUPPE = 5;

export class CampusFehler extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const heute = () => new Date().toISOString().slice(0, 10);
export const lizenzAktiv = (o: Organisation) => o.laufzeitEnde >= heute();

/** Stützpunkte [Plätze, KI-Budget je Monat in Cent]: 40 % des Listenpreises der Pakete (docs/campus.md) durch 12. */
const TOPF: [number, number][] = [[0, 0], [100, 9_667], [300, 23_000], [500, 33_000], [1000, 56_333]];

/** Gemeinsamer Kostentopf einer Hochschule je Monat in Cent. Zwischen den Paketen wird linear gerechnet. */
export function campusTopfCent(plaetze: number): number {
  const i = Math.max(1, TOPF.findIndex(([p]) => plaetze <= p));
  const [p0, c0] = TOPF[i - 1];
  const [p1, c1] = TOPF[i];
  if (plaetze > TOPF.at(-1)![0]) return Math.floor((plaetze / 1000) * TOPF.at(-1)![1]);
  return Math.floor(c0 + ((plaetze - p0) / (p1 - p0)) * (c1 - c0));
}
export const topfSchluessel = (orgId: string) => `campus-kosten:${orgId}`;

/** Verbrauchter Anteil des Kostentopfs in Prozent (Zähler in Tausendstel Cent, gebucht in llm/budget.ts). */
export async function topfProzent(org: Organisation, monat: string): Promise<number> {
  const n = await store().zaehlerErhoehen(topfSchluessel(org.id), monat, 0);
  return Math.min(100, Math.floor(n / (campusTopfCent(org.plaetze) * 10)));
}

/** Wirksamer Plan. Ein eigenes Abo geht immer vor, die Campus-Lizenz wertet nur Free auf. */
export async function wirksamerPlan(userId: string): Promise<{ plan: Plan; org: Organisation | null; abo: Abo }> {
  const s = store();
  const abo = await s.abo(userId);
  if (abo.plan !== "free") return { plan: abo.plan, org: null, abo };
  for (const m of await s.mitgliedschaften(userId)) {
    const o = await s.org(m.orgId);
    if (o && lizenzAktiv(o)) return { plan: "campus", org: o, abo };
  }
  return { plan: abo.plan, org: null, abo };
}

export const effektiverPlan = async (userId: string): Promise<Plan> => (await wirksamerPlan(userId)).plan;

async function belegtePlaetze(orgId: string) {
  return (await store().mitglieder(orgId)).filter((m) => m.rolle === "studierende").length;
}

async function rolleIn(userId: string, orgId: string): Promise<Rolle | null> {
  return (await store().mitgliedschaften(userId)).find((m) => m.orgId === orgId)?.rolle ?? null;
}

export async function mussLehrendSein(userId: string, orgId: string) {
  const r = await rolleIn(userId, orgId);
  if (r !== "lehrende" && r !== "admin") throw new CampusFehler("Nur für Lehrende dieses Kurses.", 403);
}

async function beitreten(userId: string, org: Organisation, rolle: Exclude<Rolle, "admin">) {
  const s = store();
  if (!lizenzAktiv(org)) throw new CampusFehler("Die Lizenz dieser Hochschule ist abgelaufen.", 410);
  const bisher = await rolleIn(userId, org.id);
  if (bisher === "lehrende" || bisher === "admin") return bisher; // nie herabstufen
  if (rolle === "studierende" && !bisher && (await belegtePlaetze(org.id)) >= org.plaetze) {
    throw new CampusFehler("Alle Lizenzplätze sind belegt. Bitte wende dich an deine Lehrenden.", 409);
  }
  await s.mitgliedSetzen({ orgId: org.id, userId, rolle, beigetretenAm: new Date().toISOString() });
  return rolle;
}

export async function beitretenPerCode(userId: string, code: string) {
  const s = store();
  if (!(await s.konto(userId)).email) throw new CampusFehler("Bitte melde dich zuerst an.", 401);
  const e = await s.einladung(code.trim().toUpperCase());
  if (!e) throw new CampusFehler("Unbekannter Einladungscode.", 404);
  if (e.ablauf && e.ablauf < new Date().toISOString()) throw new CampusFehler("Der Einladungscode ist abgelaufen.", 410);
  if (e.genutzt >= e.maxNutzungen) throw new CampusFehler("Der Einladungscode ist aufgebraucht.", 410);
  const org = await s.org(e.orgId);
  if (!org) throw new CampusFehler("Kurs nicht gefunden.", 404);
  const rolle = await beitreten(userId, org, e.rolle);
  await s.einladungGenutzt(e.code);
  return { org, rolle };
}

/** Automatischer Beitritt über die Hochschul-Mail-Domain (auch Subdomains, z. B. stud.uni-x.de). */
export async function domainBeitritt(userId: string, email: string) {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) return [];
  const teile = domain.split(".");
  const kandidaten = teile.slice(0, -1).map((_, i) => teile.slice(i).join("."));
  const beigetreten: string[] = [];
  for (const d of kandidaten) {
    for (const org of await store().orgsPerDomain(d)) {
      try {
        await beitreten(userId, org, "studierende");
        beigetreten.push(org.id);
      } catch {
        /* voll oder abgelaufen: still überspringen, Code-Beitritt bleibt möglich */
      }
    }
  }
  return beigetreten;
}

const CODE_ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const neuerCode = () => Array.from(randomBytes(8), (b) => CODE_ZEICHEN[b % CODE_ZEICHEN.length]).join("");

export async function einladungErstellen(userId: string, orgId: string, rolle: Exclude<Rolle, "admin">, maxNutzungen: number, tage: number | null): Promise<Einladung> {
  await mussLehrendSein(userId, orgId);
  const e: Einladung = {
    code: neuerCode(), orgId, rolle, maxNutzungen: Math.max(1, Math.min(5000, Math.round(maxNutzungen))), genutzt: 0,
    ablauf: tage ? new Date(Date.now() + tage * 864e5).toISOString() : null,
  };
  await store().einladungAnlegen(e);
  return e;
}

export type KursFallEingabe = { titel: string; rechtsgebiet: FallDB["rechtsgebiet"]; sachverhalt: string; fallfrage: string; loesungsskizze: string; konzepte: string[] };

export async function kursFallAnlegen(userId: string, orgId: string, f: KursFallEingabe): Promise<FallDB> {
  await mussLehrendSein(userId, orgId);
  const s = store();
  if (f.titel.trim().length < 3 || f.sachverhalt.trim().length < 50 || f.fallfrage.trim().length < 5 || f.loesungsskizze.trim().length < 50) {
    throw new CampusFehler("Titel, Sachverhalt (mind. 50 Zeichen), Fallfrage und Lösungsskizze (mind. 50 Zeichen) sind nötig.");
  }
  const fall: FallDB = {
    id: `kurs-${randomUUID()}`, titel: f.titel.trim().slice(0, 120), rechtsgebiet: f.rechtsgebiet,
    rechtsgebietDetail: { zivil: "Zivilrecht", straf: "Strafrecht", oeffentlich: "Öffentliches Recht" }[f.rechtsgebiet] + " – Kursfall",
    schwierigkeit: "fortgeschritten", sachverhalt: f.sachverhalt.trim().slice(0, 12000), fallfrage: f.fallfrage.trim().slice(0, 1000),
    konzepte: f.konzepte.filter((k) => KONZEPTE.some((x) => x.id === k)), ownerId: null, isPublic: false, orgId,
  };
  await s.fallAnlegen(fall);
  const konto = await s.konto(userId);
  // Von Lehrenden eingestellte Skizzen gelten als geprüft (Verantwortung der Hochschule).
  await s.skizzeSpeichern({ caseId: fall.id, gliederung: f.loesungsskizze.trim().slice(0, 12000), schwerpunkte: [], geprueftVon: konto.email ?? "Lehrende", geprueftAm: new Date().toISOString(), erstelltVon: userId });
  return fall;
}

/** Darf userId diesen Fall bearbeiten? */
export async function fallZugriff(userId: string, fall: FallDB): Promise<boolean> {
  if (fall.ownerId) return fall.ownerId === userId;
  if (fall.orgId) return (await store().mitgliedschaften(userId)).some((m) => m.orgId === fall.orgId);
  return true;
}

/** Anonymisierte Kursstatistik – keine Einzelnoten, keine Zuordnung zu Personen. */
export async function kursStatistik(userId: string, orgId: string, tage = 120) {
  await mussLehrendSein(userId, orgId);
  const s = store();
  const studierende = (await s.mitglieder(orgId)).filter((m) => m.rolle === "studierende");
  const seit = new Date(Date.now() - tage * 864e5).toISOString();
  const eintraege = await s.diagnosenVon(studierende.map((m) => m.userId), seit);
  const aktiv = new Set<string>();
  // Aktivität ohne Personenbezug zählen: nur die Anzahl unterschiedlicher Abgebender.
  for (const m of studierende) if ((await s.lernerKonzepte(m.userId)).some((k) => k.letztePruefung && k.letztePruefung >= seit)) aktiv.add(m.userId);

  const basis = { studierende: studierende.length, aktiv: aktiv.size, abgaben: eintraege.length, zeitraumTage: tage };
  if (aktiv.size < MIN_GRUPPE) return { ...basis, ausreichend: false as const };

  const ursachen: Record<string, { anzahl: number; gravierend: number }> = {};
  const konzeptFehler: Record<string, number> = {};
  const proFall: Record<string, number> = {};
  for (const { caseId, diagnose } of eintraege) {
    proFall[caseId] = (proFall[caseId] ?? 0) + 1;
    for (const f of diagnose.fehler) {
      const u = (ursachen[f.typ] ??= { anzahl: 0, gravierend: 0 });
      u.anzahl++;
      if (f.schwere === "gravierend") u.gravierend++;
      if (f.konzept) konzeptFehler[f.konzept] = (konzeptFehler[f.konzept] ?? 0) + 1;
    }
  }
  const beherrschung: Record<string, number[]> = {};
  for (const m of studierende) for (const k of await s.lernerKonzepte(m.userId)) (beherrschung[k.conceptId] ??= []).push(k.beherrschung);
  const faelle = new Map((await Promise.all(Object.keys(proFall).map((id) => s.fall(id)))).filter(Boolean).map((f) => [f!.id, f!.titel]));

  return {
    ...basis,
    ausreichend: true as const,
    ursachen: Object.entries(ursachen).map(([typ, v]) => ({ typ, label: URSACHE_LABEL[typ as Fehlerursache] ?? typ, ...v })).sort((a, b) => b.anzahl - a.anzahl),
    schwacheKonzepte: Object.entries(beherrschung)
      .filter(([, w]) => w.length >= MIN_GRUPPE)
      .map(([id, w]) => ({ id, name: findeKonzept(id)?.name ?? id, mittel: Math.round((w.reduce((a, b) => a + b, 0) / w.length) * 100) / 100, fehler: konzeptFehler[id] ?? 0 }))
      .sort((a, b) => a.mittel - b.mittel)
      .slice(0, 8),
    faelle: Object.entries(proFall).map(([id, n]) => ({ id, titel: faelle.get(id) ?? id, abgaben: n })).sort((a, b) => b.abgaben - a.abgaben),
  };
}

export async function campusUebersicht(userId: string) {
  const s = store();
  const ms = await s.mitgliedschaften(userId);
  return Promise.all(
    ms.map(async (m: Mitgliedschaft) => {
      const org = await s.org(m.orgId);
      if (!org) return null;
      const lehrend = m.rolle !== "studierende";
      const mitglieder = lehrend ? await s.mitglieder(org.id) : [];
      return {
        org: { id: org.id, name: org.name, typ: org.typ, laufzeitEnde: org.laufzeitEnde, aktiv: lizenzAktiv(org), plaetze: org.plaetze, domains: lehrend ? org.domains : [] },
        rolle: m.rolle,
        faelle: (await s.orgFaelle(org.id)).map((f) => ({ id: f.id, titel: f.titel, rechtsgebiet: f.rechtsgebietDetail })),
        ...(lehrend
          ? {
              topf: await topfProzent(org, new Date().toISOString().slice(0, 7)),
              belegt: mitglieder.filter((x) => x.rolle === "studierende").length,
              einladungen: await s.einladungen(org.id),
              mitglieder: await Promise.all(mitglieder.map(async (x) => ({ userId: x.userId, rolle: x.rolle, email: (await s.konto(x.userId)).email, seit: x.beigetretenAm }))),
              statistik: await kursStatistik(userId, org.id),
            }
          : {}),
      };
    })
  ).then((l) => l.filter(Boolean));
}

/** Organisation anlegen (Betreiber, über die Admin-Route). */
export async function organisationAnlegen(o: Omit<Organisation, "id" | "stripeCustomerId">) {
  if (!o.name.trim() || o.plaetze < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(o.laufzeitEnde)) throw new CampusFehler("Name, Plätze und Laufzeitende (JJJJ-MM-TT) sind nötig.");
  const org = await store().orgAnlegen({ ...o, domains: o.domains.map((d) => d.toLowerCase().trim()).filter(Boolean), stripeCustomerId: null });
  const lehrendeCode = await (async () => {
    const e: Einladung = { code: neuerCode(), orgId: org.id, rolle: "lehrende", maxNutzungen: 20, genutzt: 0, ablauf: new Date(Date.now() + 60 * 864e5).toISOString() };
    await store().einladungAnlegen(e);
    return e.code;
  })();
  return { org, lehrendeCode };
}
