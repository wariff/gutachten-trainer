// Klickpfad: Fallbibliothek → Schritt-Training (3 Schritte, Hints) → Auswertung → Nachbereitung, Upload-Assistent.
// API-Aufrufe werden gemockt. Start: BASE_URL=http://localhost:3000 npm run e2e
import { createRequire } from "node:module";
// Playwright ist in der Entwicklungsumgebung global installiert (sonst: npm i -D playwright).
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const AUSGABE = process.env.SCREENSHOTS || "";

const analyse = {
  analyseToken: "test-token",
  analyse: {
    fallfrage: "Kann B von A die Übereignung verlangen?",
    rechtsgebiet: "zivil",
    beteiligte: [{ kuerzel: "A", rolle: "Verkäufer" }, { kuerzel: "B", rolle: "Käufer" }],
    istHausarbeit: false,
    istEchterRechtsfall: false,
    schritte: [
      { titel: "Anspruchsgrundlage § 433 I 1 BGB", schema: "anspruch", schwerpunkt: "gering", sachverhaltZeilen: [1] },
      { titel: "Angebot des A", schema: "gutachtenstil", schwerpunkt: "hoch", sachverhaltZeilen: [1] },
      { titel: "Annahme des B", schema: "gutachtenstil", schwerpunkt: "mittel", sachverhaltZeilen: [1] },
    ],
  },
};
const rb = (zeile, kategorie, schwere, kommentar, extra = {}) => ({ zeile, kategorie, schwere, fehlerId: null, kommentar, vertretbar: false, formulierungsgeruest: null, ...extra });
const korrektur = {
  rohpunkte: Object.fromEntries(["ergebnis", "probleme", "normen", "kenntnis", "subsumtion", "schwerpunkt", "stil", "aufbau", "sprache"].map((k) => [k, { punkte: 5, begruendung: "Solide, mit Lücken." }])),
  rohpunkteSumme: 57, punkte: 8, spanne: { min: 7, max: 9 },
  votum: "Die Bearbeitung erkennt die Anspruchsgrundlage und trennt Angebot und Annahme. Der Rechtsbindungswille wird nur behauptet.",
  staerken: ["Klarer Obersatz"], uebersehen: ["Bindung an das Angebot (§ 145 BGB)"],
  randbemerkungen: [
    rb(2, "lob", "positiv", "Sauberer Obersatz."),
    rb(4, "subsumtion", "gravierend", "Woraus folgt der Rechtsbindungswille?", { fehlerId: "subsumtion_fehlt", formulierungsgeruest: "Aus [Tatsache] ergibt sich, dass A sich binden wollte." }),
    rb(6, "definition", "mittel", "Definition der Annahme fehlt.", { fehlerId: "definition_fehlt" }),
  ],
  empfehlungen: ["Vor jeder Subsumtion eine Definition formulieren."],
  erwartungshorizontUnsicher: false, methodikModus: false,
};

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const fehlerListe = [];
p.on("pageerror", (e) => fehlerListe.push(e.message));
await p.route("**/api/analyse", (r) => r.fulfill({ json: analyse }));
await p.route("**/api/schritt", (r) => r.fulfill({ json: { lob: "Norm korrekt benannt.", hauptmangel: "Anspruchsinhalt präzisieren.", fehlerIds: ["obersatz_unvollstaendig"], weiter: true } }));
await p.route("**/api/hinweis", (r) => r.fulfill({ json: { stufe: 2, text: "Welche Formulierung in der Nachricht zeigt Bindungswillen?", markiereZeilen: [1] } }));
await p.route("**/api/korrektur", (r) => r.fulfill({ json: korrektur }));
await p.route("**/api/ocr", (r) => r.fulfill({ json: { text: "A bietet B sein Fahrrad für 300 € an.\nB nimmt an.\nKann B Übereignung verlangen?", engine: "claude", qualitaet: 0.93 } }));

const shot = async (n) => AUSGABE && (await p.screenshot({ path: `${AUSGABE}/e2e-${n}.png`, fullPage: false }));
const schritt = async (msg, fn) => {
  try { await fn(); console.log("✓", msg); } catch (e) { console.log("✗", msg, e.message); process.exitCode = 1; }
};

await schritt("Bibliothek öffnet Schritt-Training", async () => {
  await p.goto(`${BASE}/faelle`);
  await p.click("text=Das Fahrrad");
  await p.waitForURL("**/training/bgb-kaufvertrag-fahrrad");
  await p.click("text=Training starten");
  await p.waitForSelector(".schritt-nav");
  await shot("1-start");
});
await schritt("Titel verdeckt bis zum ersten Versuch", async () => {
  const t = await p.textContent(".schritt-titel h2");
  if (t.includes("§ 433")) throw new Error("Titel nicht verdeckt");
});
await schritt("Hint-Leiter: Stufe 1 lokal, Stufe 2 per API", async () => {
  await p.click(".hilfe-spalte .sekundaer");
  await p.waitForSelector(".leiter li.offen");
  await p.click(".hilfe-spalte .sekundaer");
  await p.waitForSelector(".leiter li.offen >> nth=1");
  await p.waitForSelector(".sv-zeilen li.markiert");
});
await schritt("Drei Schritte mit Feedback", async () => {
  for (let i = 0; i < 3; i++) {
    await p.fill(".schritt-editor", "B könnte gegen A einen Anspruch aus § 433 I 1 BGB haben. Dazu müsste …");
    await p.click("text=Feedback holen");
    await p.waitForSelector(".feedback .fb-lob");
    if (i < 2) await p.click(".feedback .primaer");
  }
  await shot("2-schritt");
});
await schritt("Auswertung mit Schweregrad-Tags und Spanne", async () => {
  await p.click("text=Zur Auswertung");
  await p.waitForSelector(".ergebnis .tag.gravierend");
  const ring = await p.textContent(".ring strong");
  if (!ring.includes("7–9")) throw new Error(`Spanne fehlt: ${ring}`);
  await p.waitForSelector(".zeile.s-gravierend");
  await p.click("text=Bewertungsraster anzeigen");
  if (AUSGABE) await (await p.$(".ergebnis")).screenshot({ path: `${AUSGABE}/e2e-3-auswertung.png` });
});
await schritt("Nachbereitung startet mit Fokus", async () => {
  await p.click("text=schwächste Abschnitte neu schreiben");
  await p.waitForURL("**modus=nachbereitung");
  await p.waitForSelector("text=Nachbereitung");
});
await schritt("Upload-Assistent: Datei → Prüfen → Modus", async () => {
  await p.goto(`${BASE}/neu`);
  await p.setInputFiles("#datei-aufgabe", { name: "aufgabe.png", mimeType: "image/png", buffer: Buffer.from("x") });
  await p.waitForSelector("textarea[placeholder^='Deine Bearbeitung']");
  await p.click("button:has-text('Überspringen')");
  await p.waitForSelector(".nummeriert .gutter span");
  await shot("4-pruefen");
  await p.click("button:has-text('Text bestätigen')");
  await p.click("button:has-text('Schritt für Schritt trainieren')");
  await p.waitForURL("**/training/eigen");
  await p.waitForSelector("textarea");
});
await schritt("Klausur-Modus: Gliederung → Text → Diagnose → Tutor → Musterlösung", async () => {
  const k2 = { ...korrektur, randbemerkungen: [rb(1, "definition", "gravierend", "Wissenslücke: Definition fehlt.")], uebersehen: ["Problem nicht erkannt (A.II.): Bindung an das Angebot"] };
  await p.route("**/api/fall/start", (r) => r.fulfill({ json: { status: "wird_erstellt" } }));
  await p.route("**/api/abgabe", (r) => r.fulfill({ json: {
    abgabeId: "a1", caseId: "stgb-diebstahl-handy", korrektur: k2, musterloesungVerfuegbar: true, kritikerFreigabe: true,
    empfehlung: { id: "oer-versammlung", titel: "Die spontane Demo" },
    fehler: [{ typ: "wissensluecke", label: "Wissenslücke", ursache: "Definition fehlt.", zeile: 1, gliederungspunkt: "A.I.", schwere: "gravierend", konzept: "wegnahme", fehlerId: null }],
    tutor: { feedback: "Dein Obersatz sitzt. Bei der Wegnahme fehlt die Definition.", rueckfragen: ["Was gehört zur Wegnahme?"], hinweise: [{ stufe: 1, text: "Bruch fremden, Begründung neuen Gewahrsams." }], merksaetze: ["Erst Gewahrsam prüfen."], naechsterFokus: "wegnahme" },
  } }));
  await p.route("**/api/tutor", (r) => r.fulfill({ json: { feedback: "Schau dir den Gewahrsam der O an.", rueckfragen: [], hinweise: [{ stufe: 2, text: "Wo befand sich O?" }], merksaetze: [], naechsterFokus: null } }));
  await p.route("**/api/musterloesung**", (r) => r.fulfill({ json: { kritikerFreigabe: true, inhalt: { gesamtergebnis: "T ist strafbar.", pruefungspunkte: [{ gliederung: "A.", titel: "§ 242 I StGB", obersatz: "T könnte …", definition: null, subsumtion: "Hier …", ergebnis: "Somit …", normen: [], schwerpunkt: "hoch", konzepte: [] }] } } }));
  await p.goto(`${BASE}/fall/stgb-diebstahl-handy`);
  await p.fill(".gliederung-editor", "A. § 242 I StGB\n I. Tatbestand\n  1. Wegnahme (Schwerpunkt)");
  await p.click("button:has-text('Weiter zum Ausformulieren')");
  await p.fill("#loesung", "T könnte sich wegen Diebstahls gemäß § 242 I StGB strafbar gemacht haben, indem er das Handy einsteckte. Das Handy ist eine fremde bewegliche Sache.");
  await p.click("button:has-text('Abgeben')");
  await p.waitForSelector(".ursachen li");
  await p.waitForSelector(".blase.tutor");
  await p.fill(".chat-eingabe input", "Was übersehe ich?");
  await p.click(".chat-eingabe button");
  await p.waitForSelector(".blase.ich");
  await p.waitForSelector("text=Schau dir den Gewahrsam");
  await p.click("button:has-text('Musterlösung aufdecken')");
  await p.waitForSelector(".muster-punkt");
  if (AUSGABE) await p.screenshot({ path: `${AUSGABE}/e2e-5-klausur.png`, fullPage: true });
});
await schritt("MCP: ohne Schlüssel 401, Schlüssel im Free-Plan gesperrt", async () => {
  const ctx = p.context().request;
  const ohne = await ctx.post(`${BASE}/api/mcp`, { data: { jsonrpc: "2.0", id: 1, method: "tools/list" } });
  if (ohne.status() !== 401) throw new Error(`erwartet 401, bekam ${ohne.status()}`);
  const k = await ctx.post(`${BASE}/api/schluessel`);
  if (k.status() !== 402) throw new Error(`erwartet 402, bekam ${k.status()}`);
});
await schritt("Preisseite", async () => {
  await p.goto(`${BASE}/preise`);
  await p.waitForSelector(".preiskarte.hervor");
  await p.click("text=Jährlich");
  await p.waitForSelector("text=149 €");
  if (AUSGABE) await p.screenshot({ path: `${AUSGABE}/e2e-6-preise.png` });
});
await schritt("Rep-Fallbesprechung: Niveau, Dialog, Hilfe, Plan, Abschluss", async () => {
  const sicht = (aktuell, ende, verlauf) => ({
    id: "r1", caseId: "bgb-kaufvertrag-fahrrad", niveau: "examen", aktuell, abgeschlossen: ende, selbstkorrekturen: 1, verlauf,
    punkte: [0, 1].map((i) => ({ nr: i + 1, status: ende || i < aktuell ? "erledigt" : i === aktuell ? "aktiv" : "offen", schwerpunkt: i <= aktuell ? "hoch" : null, titel: ende || i < aktuell ? ["A. Anspruch", "I. Angebot"][i] : null, versuche: 1, hilfen: 0 })),
  });
  const v1 = [{ rolle: "repetitor", text: "Wer will was von wem woraus?", bewertung: "frage", zeit: "" }];
  await p.route("**/api/rep/start", (r) => r.fulfill({ json: sicht(0, false, v1) }));
  let n = 0;
  await p.route("**/api/rep/antwort", (r) => {
    n++;
    const v = [...v1, { rolle: "ich", text: "B gegen A aus § 433", zeit: "" }, { rolle: "repetitor", text: n === 1 ? "Richtig. Woran erkennst du den Bindungswillen?" : "Sehr gut, der Fall ist durch.", bewertung: "richtig", erklaerung: n === 1 ? null : "Kurze Erklärung zum Angebot.", zeit: "" }];
    return r.fulfill({ json: sicht(n, n >= 2, v) });
  });
  await p.goto(`${BASE}/rep/bgb-kaufvertrag-fahrrad`);
  await p.click("button.niveau:has-text('Examen')");
  await p.click("button:has-text('Besprechung starten')");
  await p.waitForSelector(".rep-chat .blase.tutor");
  await p.fill(".rep-eingabe textarea", "B gegen A aus § 433");
  await p.keyboard.press("Enter");
  await p.waitForSelector("text=Woran erkennst du den Bindungswillen");
  await p.waitForSelector(".rep-plan li.offen >> text=A. Anspruch");
  if (AUSGABE) await p.screenshot({ path: `${AUSGABE}/rep-1-dialog.png` });
  await p.click("button:has-text('Ich komme nicht weiter')");
  await p.waitForSelector(".rep-ende");
  await p.waitForSelector(".erklaerung");
});
if (fehlerListe.length) { console.log("Seitenfehler:", fehlerListe); process.exitCode = 1; }
await b.close();
