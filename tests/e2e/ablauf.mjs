// Klickpfad: Fallbibliothek → Schritt-Training (3 Schritte, Hints) → Auswertung → Nachbereitung, Upload-Assistent.
// API-Aufrufe werden gemockt. Die Abläufe sind unabhängig und laufen parallel (je eigener Browser-Kontext).
// Start: BASE_URL=http://localhost:3000 npm run e2e (Server mit AUTH_DEV_LINKS=1, sonst fehlt das Testkonto)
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
const fehlerListe = [];

// Ein Testkonto für alle Abläufe: Ohne Konto liefert der Server nur die Vorschau mit sechs Fällen.
const anmeldung = await b.newContext();
const { devLink } = await (await anmeldung.request.post(`${BASE}/api/auth/link`, { data: { email: "du@beispiel.de" } })).json();
if (!devLink) throw new Error("Kein Testkonto: Server mit AUTH_DEV_LINKS=1 starten.");
await anmeldung.request.get(devLink, { maxRedirects: 0 });
const MIT_KONTO = await anmeldung.storageState();
await anmeldung.close();

/** Ein Ablauf aus Schritten; nach dem ersten Fehler werden seine übrigen Schritte übersprungen. */
async function ablauf(name, fn, { gast = false } = {}) {
  const kontext = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "de-DE", storageState: gast ? undefined : MIT_KONTO });
  kontext.setDefaultTimeout(8000);
  const p = await kontext.newPage();
  p.on("pageerror", (e) => fehlerListe.push(`${name}: ${e.message}`));
  if (!gast) await p.route("**/api/auth/ich", (r) => r.fulfill({ json: { angemeldet: true, email: "du@beispiel.de", plan: "plus", campus: [], loginPflicht: true } }));
  await p.route("**/api/sync", (r) => r.fulfill({ status: 401, json: { fehler: "Nicht angemeldet." } }));
  const zeilen = [];
  let kaputt = false;
  await fn(p, async (msg, tun) => {
    if (kaputt) return zeilen.push(`– ${msg} (übersprungen)`);
    try {
      await tun();
      zeilen.push(`✓ ${msg}`);
    } catch (e) {
      kaputt = true;
      zeilen.push(`✗ ${msg}: ${e.message.split("\n")[0]}`);
      process.exitCode = 1;
    }
  });
  await kontext.close();
  console.log([name, ...zeilen.map((z) => `  ${z}`)].join("\n"));
}
const bild = (p, n, opt = {}) => AUSGABE && p.screenshot({ path: `${AUSGABE}/e2e-${n}.png`, ...opt });
const gleich = (ist, soll, was) => {
  if (ist !== soll) throw new Error(`${was}: erwartet ${soll}, bekam ${ist}`);
};

await Promise.all([
  ablauf("Geführtes Training", async (p, schritt) => {
    await p.route("**/api/analyse", (r) => r.fulfill({ json: analyse }));
    await p.route("**/api/schritt", (r) => r.fulfill({ json: { lob: "Norm korrekt benannt.", hauptmangel: "Anspruchsinhalt präzisieren.", fehlerIds: ["obersatz_unvollstaendig"], weiter: true } }));
    await p.route("**/api/hinweis", (r) => r.fulfill({ json: { stufe: 2, text: "Welche Formulierung in der Nachricht zeigt Bindungswillen?", markiereZeilen: [1] } }));
    await p.route("**/api/korrektur", (r) => r.fulfill({ json: korrektur }));
    await schritt("Bibliothek filtert und öffnet das Training", async () => {
      await p.goto(`${BASE}/faelle`, { waitUntil: "networkidle" });
      await p.click("main .chip:has-text('Zivilrecht')");
      gleich(await p.locator("main .fallgruppe").count(), 2, "Gruppen nach Filter"); // Zivilrecht + Eigene Aufgabe
      await p.click("main .fallzeile:has-text('Das Fahrrad')");
      await p.waitForURL("**/training/bgb-kaufvertrag-fahrrad");
      await p.click("text=Training starten");
      await p.waitForSelector(".schritt-nav");
      await bild(p, "1-start");
    });
    await schritt("Titel verdeckt bis zum ersten Versuch", async () => {
      if ((await p.textContent(".schritt-titel h2")).includes("§ 433")) throw new Error("Titel nicht verdeckt");
    });
    await schritt("Hinweise: Stufe 1 lokal, Stufe 2 per API mit markierter Fundstelle", async () => {
      await p.click(".hilfe-spalte .sekundaer");
      await p.waitForSelector(".leiter li.offen");
      await p.click(".hilfe-spalte .sekundaer");
      await p.waitForSelector(".leiter li.offen >> nth=1");
      await p.waitForSelector(".sv-zeilen li.markiert");
      gleich(await p.locator(".sv-zeilen li.markiert").count(), 1, "markierte Absätze");
    });
    await schritt("Drei Schritte mit Feedback", async () => {
      for (let i = 0; i < 3; i++) {
        await p.fill(".schritt-editor", "B könnte gegen A einen Anspruch aus § 433 I 1 BGB haben. Dazu müsste …");
        await p.click("text=Feedback holen");
        await p.waitForSelector(".feedback .fb-lob");
        if (i < 2) await p.click(".feedback .primaer");
      }
      await bild(p, "2-schritt");
    });
    await schritt("Auswertung mit Spanne, Notenstufe und Randbemerkungen", async () => {
      await p.click("text=Zur Auswertung");
      await p.waitForSelector(".korrigiert .rb.gravierend");
      const kopf = await p.textContent(".ergebnis .punkte-zeile");
      if (!/7–9/.test(kopf) || !/befriedigend/.test(kopf)) throw new Error(`Kopf: ${kopf}`);
      await p.click("text=Bewertungsraster anzeigen");
      if (AUSGABE) await (await p.$(".ergebnis")).screenshot({ path: `${AUSGABE}/e2e-3-auswertung.png` });
    });
    await schritt("Nachbereitung startet mit Fokus", async () => {
      await p.click("button:has-text('neu schreiben')");
      await p.waitForURL("**modus=nachbereitung");
      await p.waitForSelector("main >> text=Nachbereitung");
    });
  }),

  ablauf("Upload-Assistent", async (p, schritt) => {
    await p.route("**/api/ocr", (r) => r.fulfill({ json: { text: "A bietet B sein Fahrrad für 300 € an.\nB nimmt an.\nKann B Übereignung verlangen?", engine: "claude", qualitaet: 0.93 } }));
    await schritt("Datei, Prüfen, Modus", async () => {
      await p.goto(`${BASE}/neu`);
      await p.setInputFiles("#datei-aufgabe", { name: "aufgabe.png", mimeType: "image/png", buffer: Buffer.from("x") });
      await p.waitForSelector("textarea[placeholder^='Deine Bearbeitung']");
      await bild(p, "4a-bearbeitung");
      await p.click("button:has-text('Überspringen')");
      await p.waitForSelector(".nummeriert .gutter span");
      await bild(p, "4b-pruefen");
      await p.click("button:has-text('Text bestätigen')");
      await p.waitForSelector(".modus-karte");
      await bild(p, "4c-modus");
      await p.click("button:has-text('Schritt für Schritt trainieren')");
      await p.waitForURL("**/training/eigen");
      await p.waitForSelector("textarea");
    });
  }),

  ablauf("Klausur", async (p, schritt) => {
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
    await schritt("Gliederung, Text und Diagnose", async () => {
      await p.goto(`${BASE}/fall/stgb-diebstahl-handy`, { waitUntil: "networkidle" });
      await p.fill(".gliederung-editor", "A. § 242 I StGB\n I. Tatbestand\n  1. Wegnahme (Schwerpunkt)");
      await p.click("button:has-text('Weiter zum Ausformulieren')");
      await p.fill("#loesung", "T könnte sich wegen Diebstahls gemäß § 242 I StGB strafbar gemacht haben, indem er das Handy einsteckte. Das Handy ist eine fremde bewegliche Sache.");
      await p.click("button:has-text('Abgeben')");
      await p.waitForSelector(".ursachen li");
      await p.waitForSelector(".blase.tutor");
    });
    await schritt("Rückfrage an den Tutor", async () => {
      await p.fill(".chat-eingabe input", "Was übersehe ich?");
      await p.click(".chat-eingabe button");
      await p.waitForSelector(".blase.ich");
      await p.waitForSelector("text=Schau dir den Gewahrsam");
    });
    await schritt("Musterlösung aufdecken", async () => {
      await p.click("button:has-text('Musterlösung aufdecken')");
      await p.waitForSelector(".muster-punkt");
      await bild(p, "5-klausur", { fullPage: true });
    });
  }),

  ablauf("Repetitor", async (p, schritt) => {
    const sicht = (aktuell, ende, verlauf) => ({
      id: "r1", caseId: "bgb-kaufvertrag-fahrrad", niveau: "examen", aktuell, abgeschlossen: ende, selbstkorrekturen: 1, verlauf,
      punkte: [0, 1].map((i) => ({ nr: i + 1, status: ende || i < aktuell ? "erledigt" : i === aktuell ? "aktiv" : "offen", schwerpunkt: i <= aktuell ? "hoch" : null, titel: ende || i < aktuell ? ["A. Anspruch", "I. Angebot"][i] : null, versuche: 1, hilfen: 0 })),
    });
    const v1 = [{ rolle: "repetitor", text: "Wer will was von wem woraus?", bewertung: "frage", zeit: "" }];
    await p.route("**/api/fall/start", (r) => r.fulfill({ json: { status: "wird_erstellt" } }));
    await p.route("**/api/rep/start", (r) => r.fulfill({ json: sicht(0, false, v1) }));
    let n = 0;
    await p.route("**/api/rep/antwort", (r) => {
      n++;
      const v = [...v1, { rolle: "ich", text: "B gegen A aus § 433", zeit: "" }, { rolle: "repetitor", text: n === 1 ? "Richtig. Woran erkennst du den Bindungswillen?" : "Damit ist der Fall durch.", bewertung: "richtig", erklaerung: n === 1 ? null : "Kurze Erklärung zum Angebot.", zeit: "" }];
      return r.fulfill({ json: sicht(n, n >= 2, v) });
    });
    await schritt("Niveau wählen und antworten", async () => {
      await p.goto(`${BASE}/rep/bgb-kaufvertrag-fahrrad`, { waitUntil: "networkidle" });
      await p.click("button.niveau:has-text('Examen')");
      await p.click("button:has-text('Besprechung starten')");
      await p.waitForSelector(".rep-chat .blase.tutor");
      await p.fill(".rep-eingabe textarea", "B gegen A aus § 433");
      await p.keyboard.press("Enter");
      await p.waitForSelector("text=Woran erkennst du den Bindungswillen");
      await p.waitForSelector(".rep-plan >> text=A. Anspruch");
      await bild(p, "6-rep");
    });
    await schritt("Hilfe holen und abschließen", async () => {
      await p.click("button:has-text('Ich komme nicht weiter')");
      await p.waitForSelector(".rep-ende");
      await p.waitForSelector(".erklaerung");
    });
  }),

  ablauf("Menü und Preise", async (p, schritt) => {
    await schritt("Offener Fall ist im langen Menü sichtbar", async () => {
      await p.goto(`${BASE}/training/stgb-urkunde-attest`, { waitUntil: "networkidle" });
      await p.waitForFunction(() => {
        const r = document.querySelector(".seitenleiste .nav-item.an")?.getBoundingClientRect();
        return r && r.top > 40 && r.bottom < innerHeight;
      });
    });
    await schritt("Zugeklappte Gruppen sind nicht per Tastatur erreichbar", async () => {
      const zu = await p.locator(".nav-sub:not(.offen) .nav-item").evaluateAll((l) => l.filter((e) => getComputedStyle(e).visibility !== "hidden").length);
      gleich(zu, 0, "erreichbare Einträge");
    });
    await schritt("Suche im Menü öffnet den Treffer", async () => {
      await p.fill(".seitenleiste .suche input", "Hund");
      await p.keyboard.press("Enter");
      await p.waitForURL("**/training/bgb-tierhalter-hund");
    });
    await schritt("Preisseite: jährlich", async () => {
      await p.goto(`${BASE}/preise`, { waitUntil: "networkidle" });
      await p.waitForSelector(".preiskarte.hervor");
      await p.click("main >> text=Jährlich");
      await p.waitForSelector("main >> text=pro Jahr, das sind");
      await bild(p, "7-preise");
    });
  }),

  ablauf("Gast ohne Konto", async (p, schritt) => {
    await schritt("Startseite: Obersatz verbessern, ohne KI-Aufruf", async () => {
      const ki = [];
      p.on("request", (r) => /\/api\/(analyse|tutor|abgabe|korrektur|fall|rep)/.test(r.url()) && ki.push(r.url()));
      await p.goto(`${BASE}/`, { waitUntil: "networkidle" });
      await p.waitForSelector(".probe .rb.gravierend");
      await p.click(".probe-wahl button >> nth=0");
      await p.waitForSelector(".probe .rb.mittel");
      await p.click(".probe-wahl button >> nth=1");
      await p.waitForSelector(".probe .rb.positiv");
      gleich(await p.locator(".probe a[href='/training/bgb-kaufvertrag-fahrrad']").count(), 1, "Weg zum Fall");
      gleich(ki.length, 0, "KI-Aufrufe");
    });
    await schritt("Leere Fallseite behauptet keinen gespeicherten Entwurf", async () => {
      await p.goto(`${BASE}/fall/bgb-kaufvertrag-fahrrad`, { waitUntil: "networkidle" });
      gleich(await p.locator(".speicher").count(), 0, "Anzeige");
      await p.fill(".gliederung-editor", "A. Anspruch");
      await p.waitForSelector(".speicher.ok");
    });
    await schritt("Bibliothek zeigt sechs Fälle und den Weg zum Konto", async () => {
      await p.goto(`${BASE}/faelle`, { waitUntil: "networkidle" });
      gleich(await p.locator("main .fallzeile:not(.eigen)").count(), 6, "Fälle");
      gleich(await p.locator(".seitenleiste .nav-item.fall").count(), 6, "Fälle im Menü");
      await p.waitForSelector("main >> text=30 weitere Fälle mit kostenlosem Konto");
      await bild(p, "8-gast", { fullPage: true });
    });
    await schritt("Vorschaufall ist lesbar", async () => {
      await p.goto(`${BASE}/training/bgb-kaufvertrag-fahrrad`, { waitUntil: "networkidle" });
      await p.waitForSelector(".sv-text");
    });
    await schritt("Andere Fälle ohne Sachverhalt, auch nicht im Quelltext", async () => {
      for (const modus of ["fall", "training", "rep"]) {
        const t = await (await p.request.get(`${BASE}/${modus}/stgb-raub-handtasche`)).text();
        if (!t.includes("Den Sachverhalt gibt es mit Konto") || t.includes("lose über der Schulter")) throw new Error(`/${modus} nicht gesperrt`);
      }
      for (const pfad of ["/faelle", "/", "/fall/bgb-minderjaehriger-handy"]) {
        if ((await (await p.request.get(BASE + pfad)).text()).includes("lose über der Schulter")) throw new Error(`Sachverhalt in ${pfad}`);
      }
      await p.goto(`${BASE}/fall/stgb-raub-handtasche`, { waitUntil: "networkidle" });
      await bild(p, "9-gesperrt");
    });
  }, { gast: true }),

  ablauf("Zugang", async (p, schritt) => {
    await schritt("MCP ohne Schlüssel: 401, Schlüssel ohne Abo: gesperrt", async () => {
      const ohne = await p.request.post(`${BASE}/api/mcp`, { data: { jsonrpc: "2.0", id: 1, method: "tools/list" } });
      gleich(ohne.status(), 401, "MCP");
      const k = await p.request.post(`${BASE}/api/schluessel`);
      if (![401, 402].includes(k.status())) throw new Error(`Schlüssel: ${k.status()}`);
    });
  }),
]);
if (fehlerListe.length) {
  console.log("Seitenfehler:", fehlerListe);
  process.exitCode = 1;
}
await b.close();
