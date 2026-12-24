// Erzeugt die Bilder für das Karussell auf der Startseite („Ein Blick in die App“) aus der echten Oberfläche.
// Die Ansichten werden mit Beispieldaten gefüllt (Fall „Das Handy in der Mensa“); es wird keine KI aufgerufen.
//
//   npm run build && npx next start -p 3000      (in einem zweiten Terminal)
//   npm run einblick                             (optional: BASIS=http://localhost:3000)
//
// Nach Änderungen am Aussehen der App (Farben, Knöpfe, Layout) einfach erneut ausführen.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Playwright ist in der Entwicklungsumgebung global installiert (sonst: npm i -D playwright).
const { chromium } = createRequire(import.meta.url)("playwright");

const BASIS = (process.env.BASIS || "http://localhost:3000").replace(/\/$/, "");
const ZIEL = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "einblick");
const FALL = "stgb-diebstahl-handy";
const NUR = process.env.NUR ? process.env.NUR.split(",") : null; // z. B. NUR=bewertung,profil

// ---------- Beispieldaten ----------
const SCHRITTE = [
  {
    titel: "Obersatz: Diebstahl, § 242 I StGB",
    schwerpunkt: "gering",
    text: "T könnte sich wegen Diebstahls gemäß § 242 I StGB strafbar gemacht haben, indem er das Smartphone der O einsteckte und die Mensa verließ.",
  },
  {
    titel: "Fremde bewegliche Sache",
    schwerpunkt: "gering",
    text: "Das Smartphone ist ein körperlicher Gegenstand, der fortgeschafft werden kann, also eine bewegliche Sache. Es steht im Eigentum der O und ist für T damit fremd.",
  },
  {
    titel: "Wegnahme: Gewahrsam der O",
    schwerpunkt: "hoch",
    text:
      "T müsste das Smartphone weggenommen haben. Wegnahme ist der Bruch fremden und die Begründung neuen, nicht notwendig tätereigenen Gewahrsams. Gewahrsam ist die von einem natürlichen Herrschaftswillen getragene tatsächliche Sachherrschaft, deren Reichweite sich nach der Verkehrsauffassung bestimmt.\n" +
      "O war nur kurz zur Essensausgabe gegangen und konnte jederzeit an ihren Platz zurückkehren. Nach der Verkehrsauffassung blieb das Smartphone ihrem Herrschaftsbereich zugeordnet.",
    ergaenzung: " O hatte damit gelockerten Gewahrsam.",
  },
  {
    titel: "Wegnahme: Bruch und neuer Gewahrsam",
    schwerpunkt: "hoch",
    text: "T hat das Smartphone eingesteckt und damit den Gewahrsam der O gebrochen und eigenen Gewahrsam begründet.",
  },
  {
    titel: "Vorsatz und Zueignungsabsicht",
    schwerpunkt: "mittel",
    text: "T handelte vorsätzlich. Er wollte das Smartphone behalten und hatte daher Zueignungsabsicht.",
  },
  {
    titel: "Rechtswidrigkeit, Schuld und Ergebnis",
    schwerpunkt: "gering",
    text: "T handelte rechtswidrig und schuldhaft. Er hat sich gemäß § 242 I StGB strafbar gemacht.",
  },
];

const ANALYSE = {
  fallfrage: "Strafbarkeit des T nach § 242 I StGB?",
  rechtsgebiet: "Strafrecht – BT",
  beteiligte: [
    { kuerzel: "T", rolle: "Beschuldigter" },
    { kuerzel: "O", rolle: "Eigentümerin" },
  ],
  istHausarbeit: false,
  istEchterRechtsfall: false,
  schritte: SCHRITTE.map((s) => ({ titel: s.titel, schema: "wegnahme", schwerpunkt: s.schwerpunkt, sachverhaltZeilen: [1] })),
};

const leer = (text = "") => ({ text, feedback: null, hints: [], versucht: false, erledigt: false });
const fertig = (text) => ({ text, feedback: { lob: "", hauptmangel: "", fehlerIds: [], weiter: true }, hints: [], versucht: true, erledigt: true });

/** Mitten im Training: Schritt 3 ist geschrieben, das Feedback liegt vor, zwei Hilfen sind genutzt. */
const STAND_SCHRITT = {
  token: "vorschau",
  analyse: ANALYSE,
  schritte: [
    fertig(SCHRITTE[0].text),
    fertig(SCHRITTE[1].text),
    {
      text: SCHRITTE[2].text.replace("\n", "\n\n"),
      feedback: {
        lob: "Stark: Wegnahme und Gewahrsam sind vollständig definiert, und du arbeitest mit den Angaben aus dem Sachverhalt.",
        hauptmangel: "Es fehlt das Zwischenergebnis: Halte ausdrücklich fest, dass O gelockerten Gewahrsam hatte.",
        fehlerIds: [],
        weiter: true,
      },
      hints: [
        { stufe: 1, text: "Wegnahme = Bruch fremden + Begründung neuen Gewahrsams." },
        { stufe: 2, text: "Wem ordnet die Verkehrsauffassung das Smartphone zu, solange O nur kurz an der Essensausgabe steht?" },
      ],
      versucht: true,
      erledigt: true,
    },
    leer(),
    leer(),
    leer(),
  ],
  aktuell: 2,
  korrektur: null,
  eingereicht: "",
  nachbereitung: false,
};

const EINGEREICHT = SCHRITTE.map((s) => `${s.titel}\n${s.text}${s.ergaenzung ?? ""}`).join("\n");
// Zeilennummern im eingereichten Text (1-basiert), an denen die Randbemerkungen hängen.
const zeileMit = (anfang) => EINGEREICHT.split("\n").findIndex((z) => z.startsWith(anfang)) + 1;

const ROHPUNKTE = {
  ergebnis: { punkte: 13, begruendung: "Das Ergebnis ist zutreffend und folgt aus der Prüfung." },
  probleme: { punkte: 8, begruendung: "Gelockerter Gewahrsam erkannt, die Gewahrsamsenklave fehlt." },
  normen: { punkte: 7, begruendung: "§ 242 I StGB wird genau zitiert." },
  kenntnis: { punkte: 6, begruendung: "Gewahrsam sitzt, die Zueignungsabsicht ist lückenhaft." },
  subsumtion: { punkte: 7, begruendung: "Beim Gewahrsam der O gut, beim Gewahrsamswechsel nur behauptet." },
  schwerpunkt: { punkte: 7, begruendung: "Ein Schwerpunkt ist vertieft, der zweite zu knapp." },
  stil: { punkte: 5, begruendung: "Überwiegend Gutachtenstil, an einer Problemstelle nur Feststellung." },
  aufbau: { punkte: 4, begruendung: "Die Prüfungsreihenfolge stimmt." },
  sprache: { punkte: 4, begruendung: "Klar und knapp formuliert." },
};
const ROHSUMME = Object.values(ROHPUNKTE).reduce((s, r) => s + r.punkte, 0); // 61 → 9 Punkte (lib/noten.ts)

const KORREKTUR = {
  rohpunkte: ROHPUNKTE,
  rohpunkteSumme: ROHSUMME,
  punkte: 9,
  spanne: { min: 8, max: 10 },
  votum:
    "Die Arbeit ist klar aufgebaut und kommt zum richtigen Ergebnis. Der Gewahrsam der O wird überzeugend hergeleitet. Beim zweiten Schwerpunkt, der Begründung neuen Gewahrsams, bleibt es bei einer Behauptung, und die Zueignungsabsicht wird nicht definiert.",
  staerken: [
    "Sauberer Aufbau: erst objektiver, dann subjektiver Tatbestand",
    "Gewahrsam vollständig definiert und am Sachverhalt subsumiert",
    "Gelockerten Gewahrsam der O erkannt",
  ],
  randbemerkungen: [
    {
      zeile: zeileMit("T könnte sich"),
      kategorie: "lob",
      schwere: "positiv",
      fehlerId: null,
      kommentar: "Vollständiger Obersatz: Täter, Delikt mit Norm und Tathandlung sind benannt.",
      vertretbar: false,
      formulierungsgeruest: null,
    },
    {
      zeile: zeileMit("T müsste das Smartphone"),
      kategorie: "lob",
      schwere: "positiv",
      fehlerId: null,
      kommentar: "Wegnahme und Gewahrsam sind vollständig definiert, die Verkehrsauffassung ist genannt.",
      vertretbar: false,
      formulierungsgeruest: null,
    },
    {
      zeile: zeileMit("T hat das Smartphone eingesteckt"),
      kategorie: "subsumtion",
      schwere: "gravierend",
      fehlerId: "subsumtion_fehlt",
      kommentar:
        "Hier liegt ein Schwerpunkt, du stellst das Ergebnis aber nur fest. Warum handelte T ohne den Willen der O? Und warum hatte er schon in der Mensa neuen Gewahrsam? Stichwort Gewahrsamsenklave.",
      vertretbar: false,
      formulierungsgeruest:
        "Bruch ist die Aufhebung des Gewahrsams ohne den Willen des bisherigen Inhabers. O war mit … Neuen Gewahrsam hat begründet, wer … Bei kleinen Gegenständen genügt …, weil …",
    },
    {
      zeile: zeileMit("T handelte vorsätzlich"),
      kategorie: "definition",
      schwere: "mittel",
      fehlerId: "definition_fehlt",
      kommentar:
        "Die Zueignungsabsicht ist nicht definiert. Trenne Aneignungsabsicht (zumindest vorübergehende Aneignung, Absicht erforderlich) und Enteignungsvorsatz (dauerhafte Verdrängung der Eigentümerin, Eventualvorsatz genügt).",
      vertretbar: false,
      formulierungsgeruest: "T müsste mit Zueignungsabsicht gehandelt haben. Das setzt … voraus. T wollte …, sodass …",
    },
    {
      zeile: zeileMit("T handelte rechtswidrig"),
      kategorie: "subsumtion",
      schwere: "gering",
      fehlerId: null,
      kommentar: "Kurz begründen: Rechtfertigungs- und Entschuldigungsgründe sind nicht ersichtlich.",
      vertretbar: false,
      formulierungsgeruest: null,
    },
  ],
  uebersehen: [
    "Gewahrsamsenklave: neuer Gewahrsam schon mit dem Einstecken",
    "Rechtswidrigkeit der erstrebten Zueignung und Vorsatz dazu",
  ],
  empfehlungen: [
    "Schreibe den Abschnitt zum neuen Gewahrsam neu: Definition, Gewahrsamsenklave, Subsumtion.",
    "Wiederhole die Zueignungsabsicht mit ihren beiden Bestandteilen.",
  ],
  erwartungshorizontUnsicher: false,
  methodikModus: false,
};

const STAND_KORREKTUR = {
  ...STAND_SCHRITT,
  schritte: SCHRITTE.map((s) => fertig(s.text + (s.ergaenzung ?? ""))),
  aktuell: 5,
  korrektur: KORREKTUR,
  eingereicht: EINGEREICHT,
};

const REP = {
  id: "vorschau",
  caseId: FALL,
  niveau: "fortgeschritten",
  aktuell: 2,
  abgeschlossen: false,
  selbstkorrekturen: 0,
  punkte: [
    { nr: 1, status: "erledigt", schwerpunkt: "gering", titel: "Fremde bewegliche Sache", versuche: 1, hilfen: 0 },
    { nr: 2, status: "erledigt", schwerpunkt: "hoch", titel: "Gewahrsam der O", versuche: 1, hilfen: 0 },
    { nr: 3, status: "aktiv", schwerpunkt: "hoch", titel: null, versuche: 1, hilfen: 0 },
    { nr: 4, status: "offen", schwerpunkt: null, titel: null, versuche: 0, hilfen: 0 },
    { nr: 5, status: "offen", schwerpunkt: null, titel: null, versuche: 0, hilfen: 0 },
  ],
  verlauf: [
    {
      rolle: "repetitor",
      bewertung: "frage",
      text: "O holt sich kurz ihr Essen, ihr Smartphone liegt auf dem Tisch. Hat sie noch Gewahrsam?",
    },
    {
      rolle: "ich",
      text: "Ja. Sie kommt gleich zurück, nach der Verkehrsauffassung gehört das Handy weiter zu ihrem Herrschaftsbereich.",
    },
    {
      rolle: "repetitor",
      bewertung: "richtig",
      text: "Genau, das ist gelockerter Gewahrsam.\n\nWeiter: Wann hat T neuen Gewahrsam begründet, beim Einstecken oder erst beim Verlassen der Mensa?",
    },
    { rolle: "ich", text: "Erst beim Verlassen der Mensa. Vorher könnte O ihm das Handy ja noch abnehmen." },
    {
      rolle: "repetitor",
      bewertung: "teilweise",
      text: "Nachvollziehbar, trägt hier aber nicht. Wohin hat T das Smartphone gesteckt, und was müsste O tun, um wieder heranzukommen?",
    },
  ],
};

const tage = (n) => new Date(Date.now() - n * 864e5).toISOString();
const VERLAUF = {
  "bgb-kaufvertrag-fahrrad": [{ punkte: 5, datum: tage(21) }, { punkte: 8, datum: tage(16) }, { punkte: 11, datum: tage(9) }],
  "bgb-minderjaehriger-handy": [{ punkte: 7, datum: tage(12) }, { punkte: 10, datum: tage(5) }],
  [FALL]: [{ punkte: 6, datum: tage(4) }, { punkte: 9, datum: tage(1) }],
  "oer-versammlung": [{ punkte: 8, datum: tage(2) }],
};
const PROFIL = { subsumtion: 7, definition: 5, urteilsstil: 4, schwerpunkt: 3, obersatz: 2, ergebnis: 1, __versuche: 8 };
const LERNSTAND = {
  konzepte: [
    { conceptId: "zueignungsabsicht", beherrschung: 0.34, fehleranzahl: 3, notiz: "Aneignung und Enteignung noch nicht getrennt." },
    { conceptId: "taschengeldparagraph", beherrschung: 0.52, fehleranzahl: 2, notiz: null },
    { conceptId: "wegnahme", beherrschung: 0.61, fehleranzahl: 2, notiz: null },
    { conceptId: "gewahrsam", beherrschung: 0.78, fehleranzahl: 1, notiz: null },
    { conceptId: "angebot_annahme", beherrschung: 0.9, fehleranzahl: 0, notiz: null },
  ],
  muster: [],
  empfehlung: { id: "stgb-koerperverletzung-notwehr", titel: "Gerangel im Club" },
};

// ---------- Ansichten ----------
// Ausschnitt je Gerät: Laptop 16:10, Handy 3:4. „oben“ ist das Element, an dem der Ausschnitt beginnt (Zahl = Abstand darüber).
const DESKTOP = { viewport: { width: 1440, height: 700 }, deviceScaleFactor: 2, breite: 1120, hoehe: 700 };
const MOBIL = { viewport: { width: 390, height: 520 }, deviceScaleFactor: 2, breite: 390, hoehe: 520, isMobile: true, hasTouch: true };
const TRAINING = `gutachten-trainer:training:${FALL}`;

const ANSICHTEN = [
  {
    id: "schritt",
    pfad: `/training/${FALL}`,
    speicher: { [TRAINING]: STAND_SCHRITT },
    oben: { desktop: [".schritt-kopf", 24], mobil: [".schritt-kopf", 14] },
  },
  {
    id: "randbemerkungen",
    pfad: `/training/${FALL}`,
    speicher: { [TRAINING]: STAND_KORREKTUR, "gutachten-trainer:verlauf": VERLAUF },
    oben: { desktop: [".korrigiert .zeile:nth-child(6)", 0], mobil: [".korrigiert .zeile:nth-child(8)", 0] },
    ohne: ".tabs",
  },
  {
    id: "bewertung",
    pfad: `/training/${FALL}`,
    speicher: { [TRAINING]: STAND_KORREKTUR, "gutachten-trainer:verlauf": VERLAUF },
    oben: { desktop: [".block.ergebnis", 4], mobil: [".block.ergebnis", 0] },
    ohne: ".tabs",
  },
  {
    id: "repetitor",
    pfad: `/rep/${FALL}`,
    speicher: { [`gutachten-trainer:rep:${FALL}`]: "vorschau" },
    oben: { desktop: [".rep-chat .blase:nth-child(2)", 28], mobil: [".rep-chat", 16] }, // so passt die letzte Frage ganz ins Bild
    ohne: { mobil: ".rep-eingabe" }, // klebt auf dem Handy am unteren Rand und würde den Dialog verdecken
  },
  {
    id: "profil",
    pfad: "/profil",
    speicher: { "gutachten-trainer:fehlerprofil": PROFIL, "gutachten-trainer:verlauf": VERLAUF },
    oben: { desktop: [".kennzahlen", 28], mobil: [".kennzahlen", 16] },
  },
];

const json = (daten, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(daten) });

async function aufnehmen(browser, ansicht, art, geraet) {
  const { breite, hoehe, ...optionen } = geraet;
  const kontext = await browser.newContext({ ...optionen, locale: "de-DE", reducedMotion: "reduce" });
  // Beispieldaten in den Browser-Speicher legen, bevor die Seite startet.
  await kontext.addInitScript((speicher) => {
    for (const [k, v] of Object.entries(speicher)) localStorage.setItem(k, JSON.stringify(v));
  }, ansicht.speicher);
  // Keine echten Aufrufe: Konto, Abgleich, Besuchszähler und KI-Routen werden hier beantwortet.
  await kontext.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/auth/ich")
      return route.fulfill(json({ angemeldet: true, email: "du@beispiel.de", plan: "plus", campus: [], passwortMoeglich: true, loginPflicht: true }));
    if (url.pathname === "/api/rep") return route.fulfill(json(REP));
    if (url.pathname === "/api/lernstand") return route.fulfill(json(LERNSTAND));
    if (url.pathname === "/api/sync") return route.fulfill(json({ fehler: "Nicht angemeldet." }, 401));
    return route.fulfill(json({}));
  });
  const seite = await kontext.newPage();
  await seite.goto(BASIS + ansicht.pfad, { waitUntil: "networkidle" });
  // Die schwebende Kopfleiste (und fixierte Reiter) würden den Ausschnitt überdecken; unten Platz zum Scrollen schaffen.
  const ohne = typeof ansicht.ohne === "string" ? ansicht.ohne : ansicht.ohne?.[art];
  await seite.addStyleTag({
    content: `.topbar${ohne ? `, ${ohne}` : ""} { display: none !important; } main.inhalt { padding-bottom: 1200px !important; }`,
  });
  await seite.waitForTimeout(700);

  const [wahl, luft] = ansicht.oben[art];
  const gefunden = await seite.evaluate(
    ([sel, luft]) => {
      const el = document.querySelector(sel);
      if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - luft));
      return !!el;
    },
    [wahl, luft],
  );
  if (!gefunden) throw new Error(`${ansicht.id}: Element „${wahl}“ nicht gefunden – hat sich die Oberfläche geändert?`);
  await seite.waitForTimeout(500);
  const x = art === "mobil" ? 0 : await seite.evaluate((b) => {
    const r = document.querySelector("main.inhalt").getBoundingClientRect();
    return Math.max(0, Math.round(r.left + (r.width - b) / 2));
  }, breite);
  const png = await seite.screenshot({ clip: { x, y: 0, width: breite, height: hoehe } });
  await kontext.close();
  return png;
}

/** PNG → WebP über den Browser (kein zusätzliches Paket nötig). */
async function alsWebp(browser, png, guete = 0.82) {
  const seite = await browser.newPage();
  const b64 = await seite.evaluate(
    async ([daten, q]) => {
      const bild = new Image();
      bild.src = "data:image/png;base64," + daten;
      await bild.decode();
      const c = document.createElement("canvas");
      c.width = bild.naturalWidth;
      c.height = bild.naturalHeight;
      c.getContext("2d").drawImage(bild, 0, 0);
      return c.toDataURL("image/webp", q).split(",")[1];
    },
    [png.toString("base64"), guete],
  );
  await seite.close();
  return Buffer.from(b64, "base64");
}

const browser = await chromium.launch();
mkdirSync(ZIEL, { recursive: true });
for (const ansicht of ANSICHTEN) {
  if (NUR && !NUR.includes(ansicht.id)) continue;
  for (const [art, geraet] of [["desktop", DESKTOP], ["mobil", MOBIL]]) {
    const png = await aufnehmen(browser, ansicht, art, geraet);
    if (process.env.PNG) writeFileSync(join(process.env.PNG, `${ansicht.id}-${art}.png`), png);
    const webp = await alsWebp(browser, png);
    const datei = `${ansicht.id}${art === "mobil" ? "-mobil" : ""}.webp`;
    writeFileSync(join(ZIEL, datei), webp);
    console.log(`${datei}  ${Math.round(webp.length / 1024)} kB`);
  }
}
await browser.close();
