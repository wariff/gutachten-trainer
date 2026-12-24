import { beforeEach, describe, expect, it, vi } from "vitest";
import { setzeStore, store } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { deckelProzent, KI_KOSTEN, mitDeckel, verbrauche, zeitraumVon } from "@/lib/kontingent";
import { kostenBuchen } from "@/lib/llm/budget";
import { PLAENE, PREIS_KEYS, REP_ANTWORTEN, TUTOR_FRAGEN_JE_KORREKTUR } from "@/lib/plaene";

const uid = "00000000-0000-4000-8000-0000000000c1";
let kiFehler = false;
vi.mock("@/lib/nutzer", () => ({ nutzerId: async () => uid }));
vi.mock("@/lib/agenten/laufen", () => ({
  agentLauf: async (o: { agent: string }) => {
    if (kiFehler) throw new Error("KI weg");
    if (o.agent.startsWith("experte:")) return { pruefungspunkte: ["A.", "B."].map((gliederung) => ({ gliederung, titel: "Punkt", obersatz: "…", definition: null, subsumtion: "…", ergebnis: "…", normen: [], schwerpunkt: "hoch", konzepte: ["angebot_annahme"] })), gesamtergebnis: "…" };
    if (o.agent === "kritik") return { freigabe: true, maengel: [] };
    if (o.agent === "kritik-rep") return { ok: true, probleme: [] };
    if (o.agent === "repetitor") return { bewertung: "falsch", rueckmeldung: "Noch nicht.", erklaerung: null, naechsteFrage: "Und jetzt?", punktErledigt: false, konzept: null };
    if (o.agent === "tutor") return { feedback: "Gut.", rueckfragen: [], hinweise: [], merksaetze: [], naechsterFokus: null };
    throw new Error(o.agent);
  },
}));
const { POST: abgabe } = await import("@/app/api/abgabe/route");
const { repAntworten, repStarten } = await import("@/lib/agenten/repetitor");
const { tutorGespraech } = await import("@/lib/agenten/orchestrator");
const teuer = { input_tokens: 0, output_tokens: 100_000 }; // Opus: 2 $ = 184 Cent

beforeEach(async () => {
  kiFehler = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
  process.env.ANTHROPIC_API_KEY ??= "test";
  setzeStore(speicherStore());
  await store().nutzerSichern(uid);
  await store().aboSetzen(uid, { plan: "plus" });
});

describe("Kostengrenze je Konto", () => {
  it("rechnet echte Kosten dem Konto zu und stoppt vor dem nächsten Vorgang", async () => {
    let laeufe = 0;
    const vorgang = () => mitDeckel(uid, async () => { laeufe++; await kostenBuchen("t", "claude-opus-5-5", teuer); });
    for (let i = 0; i < 6; i++) await vorgang(); // 6 × 1,84 € = 11,04 €
    await expect(vorgang()).rejects.toThrow(/Nutzungsgrenze für diesen Monat erreicht\. Ab dem \d+\. .+Plan sofort\. Deine Texte bleiben gespeichert/);
    expect(laeufe).toBe(6);
    expect(deckelProzent(await store().nutzung(uid, (await zeitraumVon(uid)).start), "plus")).toBe(100);
    await store().aboSetzen(uid, { plan: "examen" });
    await vorgang(); // größerer Plan: geht sofort weiter
  });
  it("vermischt gleichzeitige Konten nicht", async () => {
    const zwei = "00000000-0000-4000-8000-0000000000c2";
    await store().nutzerSichern(zwei);
    await Promise.all([mitDeckel(uid, () => kostenBuchen("t", "claude-opus-5-5", teuer)), mitDeckel(zwei, () => kostenBuchen("t", "claude-haiku-5-5", teuer))]);
    const k = async (u: string) => (await store().nutzung(u, (await zeitraumVon(u)).start))[KI_KOSTEN];
    expect(await k(uid)).toBe(184_000);
    expect(await k(zwei)).toBe(4_600);
  });
  it("liegt unter dem, was nach Umsatzsteuer und Zahlungsgebühr übrig bleibt", () => {
    for (const { plan, intervall, betrag } of Object.values(PREIS_KEYS)) {
      const netto = (betrag / 1.19 - betrag * 0.022 - 25) / (intervall === "year" ? 12 : 1);
      expect(PLAENE[plan].deckelCent).toBeLessThan(netto);
    }
  });
});

describe("Kontingente", () => {
  it("lässt gleichzeitig nur so viele Anfragen durch wie erlaubt", async () => {
    const r = await Promise.allSettled(Array.from({ length: 6 }, () => verbrauche(uid, "rep")));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(2);
    expect((await store().nutzung(uid, (await zeitraumVon(uid)).start)).rep).toBe(2);
  });
  const post = () => abgabe(new Request("http://localhost/api", { method: "POST", body: JSON.stringify({ caseId: "eigen", sachverhalt: "A verkauft B ein Fahrrad. ".repeat(4), fallfrage: "?", gliederung: "A. Anspruch aus § 433 BGB", text: "B könnte einen Anspruch haben. ".repeat(6) }) }));
  it("begrenzt eigene Sachverhalte, ohne dabei eine Korrektur zu verbrauchen", async () => {
    await store().nutzungErhoehen(uid, (await zeitraumVon(uid)).start, "eigen", 1);
    const r = await post();
    expect(r.status).toBe(402);
    expect((await r.json()).fehler).toContain("1 von 1 eigenen Sachverhalten");
    expect((await store().nutzung(uid, (await zeitraumVon(uid)).start)).auswertung).toBe(0);
  });
  it("erstattet beides, wenn die KI ausfällt", async () => {
    kiFehler = true;
    expect((await post()).status).toBe(502);
    expect(await store().nutzung(uid, (await zeitraumVon(uid)).start)).toMatchObject({ auswertung: 0, eigen: 0 });
  });
});

it(`Repetitor endet nach ${REP_ANTWORTEN} Antworten mit einem Schlusswort und ohne falsches Lob im Lernstand`, async () => {
  const s = await repStarten({ userId: uid, caseId: "bgb-kaufvertrag-fahrrad", niveau: "examen", schluessel: "t" });
  let r = s;
  for (let i = 0; i < REP_ANTWORTEN; i++) {
    expect(r.abgeschlossen).toBe(false);
    r = await repAntworten({ userId: uid, id: s.id, text: "Antwort", hilfe: false, schluessel: "t" });
  }
  expect(r).toMatchObject({ abgeschlossen: true, restAntworten: 0 });
  expect(r.verlauf.at(-1)!.text).toContain("2 Punkte sind noch offen");
  const k = (await store().lernerKonzepte(uid)).find((x) => x.conceptId === "angebot_annahme");
  expect(k?.beherrschung ?? 0).toBeLessThan(0.5);
});

it("Tutor beantwortet drei Rückfragen je Korrektur; Ausfälle zählen nicht", async () => {
  const a = await store().abgabeSpeichern({ userId: uid, caseId: "bgb-kaufvertrag-fahrrad", gliederung: "A.", text: "Text", ocrQuelle: null });
  await store().diagnoseSpeichern({ submissionId: a.id, fehler: [], richtig: [], rohpunkte: {} as never, punkteSchaetzung: 5, punkteMin: 4, punkteMax: 6, tutorFeedback: {} as never, modell: "t" });
  const frag = () => tutorGespraech({ userId: uid, schluessel: "t", abgabeId: a.id, verlauf: [], nachricht: "Warum?" });
  kiFehler = true;
  await expect(frag()).rejects.toThrow("KI weg");
  kiFehler = false;
  for (let i = 1; i <= TUTOR_FRAGEN_JE_KORREKTUR; i++) expect((await frag()).restfragen).toBe(TUTOR_FRAGEN_JE_KORREKTUR - i);
  await expect(frag()).rejects.toThrow(/aufgebraucht/);
});

it.each(["schritt", "hinweis"])("stoppt an der Kostengrenze auch im laufenden Training: %s", async (r) => {
  const { fallKontextAsync } = await import("@/lib/llm/fall-kontext");
  const { versiegleAnalyse } = await import("@/lib/llm/analyse-token");
  const { POST } = r === "schritt" ? await import("@/app/api/schritt/route") : await import("@/app/api/hinweis/route");
  const fallId = "bgb-kaufvertrag-fahrrad";
  const ctx = await fallKontextAsync({ fallId }, uid);
  if (typeof ctx === "string") throw new Error(ctx);
  const analyseToken = versiegleAnalyse({ schritte: [{}] } as never, ctx);
  await store().nutzungErhoehen(uid, (await zeitraumVon(uid)).start, KI_KOSTEN, PLAENE.plus.deckelCent * 1000);
  const a = await POST(new Request("http://localhost/api", { method: "POST", body: JSON.stringify({ fallId, analyseToken, idx: 0, stufe: 2, text: "Das Angebot liegt in der Nachricht des A." }) }));
  expect(a.status).toBe(402);
  expect((await a.json()).fehler).toContain("Nutzungsgrenze");
});
