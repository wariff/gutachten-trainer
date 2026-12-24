import { beforeEach, describe, expect, it } from "vitest";
import { PLAENE } from "@/lib/plaene";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import {
  beitretenPerCode, campusTopfCent, campusUebersicht, CampusFehler, domainBeitritt, effektiverPlan, einladungErstellen, fallZugriff, kursFallAnlegen, kursStatistik, MIN_GRUPPE, organisationAnlegen,
} from "@/lib/campus";
import { mitDeckel, monat, verbrauche, zeitraumVon } from "@/lib/kontingent";
import { kostenBuchen } from "@/lib/llm/budget";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const LEHR = id(1);
const morgen = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const gestern = new Date(Date.now() - 864e5).toISOString().slice(0, 10);

async function konto(uid: string, email: string) {
  await store().nutzerSichern(uid);
  await store().kontoVerknuepfen(uid, null, email);
}

async function uniMitLehrender(plaetze = 3, laufzeitEnde = morgen) {
  const { org, lehrendeCode } = await organisationAnlegen({ name: "Uni Test", typ: "uni", domains: ["uni-test.de"], plaetze, laufzeitEnde });
  await konto(LEHR, "prof@uni-test.de");
  await beitretenPerCode(LEHR, lehrendeCode);
  return org;
}

beforeEach(() => setzeStore(speicherStore()));

describe("Campus", () => {
  it("Lehrende treten per Code bei und werden durch Domain-Beitritt nicht herabgestuft", async () => {
    const org = await uniMitLehrender();
    expect((await store().mitgliedschaften(LEHR))[0]).toMatchObject({ orgId: org.id, rolle: "lehrende" });
    await domainBeitritt(LEHR, "prof@uni-test.de");
    expect((await store().mitgliedschaften(LEHR))[0].rolle).toBe("lehrende");
  });

  it("Code-Beitritt braucht ein Konto", async () => {
    const org = await uniMitLehrender();
    const e = await einladungErstellen(LEHR, org.id, "studierende", 10, 30);
    await store().nutzerSichern(id(2));
    await expect(beitretenPerCode(id(2), e.code)).rejects.toThrow(/melde dich zuerst an/);
  });

  it("Studierende über Domain (auch Subdomain) und Code, Plätze werden begrenzt", async () => {
    const org = await uniMitLehrender(2);
    await konto(id(2), "a@stud.uni-test.de");
    expect(await domainBeitritt(id(2), "a@stud.uni-test.de")).toEqual([org.id]);
    const e = await einladungErstellen(LEHR, org.id, "studierende", 10, 30);
    await konto(id(3), "b@gmail.com");
    await beitretenPerCode(id(3), e.code.toLowerCase());
    await konto(id(4), "c@gmail.com");
    await expect(beitretenPerCode(id(4), e.code)).rejects.toThrow(/Lizenzplätze sind belegt/);
    expect(await domainBeitritt(id(5), "x@uni-test.de")).toEqual([]); // voll → still übersprungen
  });

  it("Campus wertet den Plan auf, abgelaufene Lizenz nicht", async () => {
    const org = await uniMitLehrender();
    await konto(id(2), "a@uni-test.de");
    await domainBeitritt(id(2), "a@uni-test.de");
    expect(await effektiverPlan(id(2))).toBe("campus");
    for (let i = 0; i < PLAENE.campus.limits.auswertung; i++) await verbrauche(id(2), "auswertung");
    await expect(verbrauche(id(2), "auswertung")).rejects.toThrow(/Kontingent für/);
    await store().orgSetzen(org.id, { laufzeitEnde: gestern });
    expect(await effektiverPlan(id(2))).toBe("free");
    const e = await einladungErstellen(LEHR, org.id, "studierende", 10, 30);
    await konto(id(9), "z@x.de");
    await expect(beitretenPerCode(id(9), e.code)).rejects.toThrow(/abgelaufen/);
  });

  it("nur Lehrende verwalten; Kursfälle nur für Mitglieder", async () => {
    const org = await uniMitLehrender();
    await konto(id(2), "a@uni-test.de");
    await domainBeitritt(id(2), "a@uni-test.de");
    await expect(einladungErstellen(id(2), org.id, "studierende", 5, 5)).rejects.toBeInstanceOf(CampusFehler);
    const fall = await kursFallAnlegen(LEHR, org.id, {
      titel: "Kursfall", rechtsgebiet: "straf", sachverhalt: "T nimmt O das Fahrrad weg und fährt davon. ".repeat(3), fallfrage: "Strafbarkeit des T?",
      loesungsskizze: "§ 242 I StGB: fremde bewegliche Sache, Wegnahme, Zueignungsabsicht. ".repeat(2), konzepte: ["wegnahme", "unbekannt"],
    });
    expect(fall.konzepte).toEqual(["wegnahme"]);
    expect((await store().skizze(fall.id))?.geprueftVon).toBe("prof@uni-test.de");
    expect(await fallZugriff(id(2), fall)).toBe(true);
    expect(await fallZugriff(id(7), fall)).toBe(false);
    expect((await store().orgFaelle(org.id)).map((f) => f.id)).toEqual([fall.id]);
  });

  it("Statistik erst ab Mindestgruppe, nie mit Personenbezug", async () => {
    const org = await uniMitLehrender(20);
    for (let i = 2; i < 2 + MIN_GRUPPE; i++) {
      await konto(id(i), `s${i}@uni-test.de`);
      await domainBeitritt(id(i), `s${i}@uni-test.de`);
      await store().lernerKonzeptSetzen(id(i), { conceptId: "wegnahme", beherrschung: 0.2 + i / 100, letztePruefung: new Date().toISOString(), fehleranzahl: 1, notiz: null });
      if (i === 2) {
        const zu = await kursStatistik(LEHR, org.id);
        expect(zu.ausreichend).toBe(false);
      }
    }
    const s = await kursStatistik(LEHR, org.id);
    expect(s.ausreichend).toBe(true);
    expect(JSON.stringify(s)).not.toMatch(/@|0000-4000/); // keine E-Mails oder IDs
    if (s.ausreichend) expect(s.schwacheKonzepte[0].id).toBe("wegnahme");
    await expect(kursStatistik(id(2), org.id)).rejects.toThrow(/Lehrende/);
  });
});

describe("Kostentopf der Hochschule", () => {
  const teuer = { input_tokens: 0, output_tokens: 100_000 }; // 184 Cent
  const vorgang = (n: number) => mitDeckel(id(n), () => kostenBuchen("t", "claude-opus-5-5", teuer));

  it("wächst mit den Plätzen und kostet nie mehr als 40 % des Paketpreises", () => {
    for (const [plaetze, preis] of [[100, 2900], [300, 6900], [500, 9900], [1000, 16900]]) {
      expect(campusTopfCent(plaetze) * 12).toBeLessThanOrEqual(preis * 100 * 0.4 + 12);
      expect(campusTopfCent(plaetze) * 12).toBeGreaterThan(preis * 100 * 0.39);
    }
    for (let p = 2; p < 1500; p++) expect(campusTopfCent(p)).toBeGreaterThanOrEqual(campusTopfCent(p - 1));
  });

  it("gilt für alle Mitglieder zusammen und lässt eigene Abos unberührt", async () => {
    const org = await uniMitLehrender(4); // Topf 3,86 €
    for (const n of [2, 3, 4]) { await konto(id(n), `s${n}@uni-test.de`); await domainBeitritt(id(n), `s${n}@uni-test.de`); }
    await vorgang(2); await vorgang(3); await vorgang(2);
    await expect(vorgang(4)).rejects.toThrow(/deiner Hochschule .+ aufgebraucht.+eigenen Abo sofort/);
    expect((await store().nutzung(id(4), (await zeitraumVon(id(4))).start)).ki_kosten).toBeUndefined();
    const u = (await campusUebersicht(LEHR))[0] as { topf: number };
    expect(u.topf).toBe(100);
    await store().aboSetzen(id(4), { plan: "plus" });
    expect(await effektiverPlan(id(4))).toBe("plus"); // zahlende Kunden werden nicht auf Campus herabgestuft
    await vorgang(4);
    expect(await store().zaehlerErhoehen(`campus-kosten:${org.id}`, monat(), 0)).toBe(3 * 184_000);
  });
});
