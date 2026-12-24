import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import Shell from "@/app/Shell";
import Start from "@/app/Start";
import Bibliothek from "@/app/faelle/Bibliothek";
import Profil from "@/app/profil/Profil";
import Training from "@/app/fall/[id]/Training";
import SchrittTraining from "@/app/training/[id]/SchrittTraining";
import Rep from "@/app/rep/[id]/Rep";
import Neu from "@/app/neu/Neu";
import Einstellungen from "@/app/einstellungen/Einstellungen";
import Leitfaden from "@/app/leitfaden/page";
import Ueber from "@/app/ueber/page";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { vorschau } from "@/lib/vorschau-faelle";
import { usePathname } from "next/navigation";

const faelle = oeffentlicheFaelle();

// Demo: alle KI-Aufrufe werden simuliert, es wird nichts versendet.
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (d: unknown) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
const RASTER_IDS = ["ergebnis", "probleme", "normen", "kenntnis", "subsumtion", "schwerpunkt", "stil", "aufbau", "sprache"];

const echt = window.fetch.bind(window);
const demoRep: { verlauf: Record<string, unknown>[] } = { verlauf: [] };
window.fetch = async (url, init) => {
  const u = String(url);
  const body = typeof init?.body === "string" ? JSON.parse(init.body) : {};
  if (u.includes("/api/analyse")) {
    await warte(900);
    return json({
      analyseToken: "demo",
      analyse: {
        fallfrage: "", rechtsgebiet: "zivil", istHausarbeit: !!body.hausarbeit, istEchterRechtsfall: false,
        beteiligte: [{ kuerzel: "A", rolle: "Anspruchsgegner" }, { kuerzel: "B", rolle: "Anspruchsteller" }],
        schritte: [
          { titel: "Anspruchsgrundlage und Obersatz", schema: "anspruch", schwerpunkt: "gering", sachverhaltZeilen: [1] },
          { titel: "Erstes Tatbestandsmerkmal", schema: "gutachtenstil", schwerpunkt: "hoch", sachverhaltZeilen: [1] },
          { titel: "Zweites Tatbestandsmerkmal", schema: "gutachtenstil", schwerpunkt: "mittel", sachverhaltZeilen: [1] },
          { titel: "Ergebnis", schema: "gutachtenstil", schwerpunkt: "gering", sachverhaltZeilen: [] },
        ].slice(0, body.fokus?.length ? body.fokus.length : 4),
      },
    });
  }
  if (u.includes("/api/schritt")) {
    await warte(700);
    return json({ lob: "Demo: Norm und Obersatz sind erkennbar.", hauptmangel: "Demo: Welche Tatsache aus dem Sachverhalt trägt das Merkmal?", fehlerIds: ["subsumtion_fehlt"], weiter: true });
  }
  if (u.includes("/api/hinweis")) {
    await warte(600);
    const t = { 2: "Demo-Leitfrage: Welche Formulierung im Sachverhalt spricht für oder gegen das Merkmal?", 3: "Demo: Schau dir Zeile 1 des Sachverhalts und die einschlägige Norm genau an.", 4: "Demo-Gerüst: Aus [Tatsache] folgt, dass [Merkmal] vorliegt." } as Record<number, string>;
    return json({ stufe: body.stufe, text: t[body.stufe] ?? "", markiereZeilen: body.stufe === 3 ? [1] : [] });
  }
  if (u.includes("/api/korrektur")) {
    await warte(1300);
    const zeilen = String(body.loesung ?? "").split("\n").length;
    const z = (n: number) => Math.min(n, zeilen);
    const rb = (zeile: number, kategorie: string, schwere: string, kommentar: string, extra = {}) => ({ zeile: z(zeile), kategorie, schwere, fehlerId: null, kommentar, vertretbar: false, formulierungsgeruest: null, ...extra });
    return json({
      rohpunkte: Object.fromEntries(RASTER_IDS.map((k, i) => [k, { punkte: [9, 8, 6, 6, 8, 8, 6, 3, 3][i], begruendung: "Demo-Begründung." }])),
      rohpunkteSumme: 57, punkte: 8, spanne: { min: 7, max: 9 },
      votum: "Demo-Auswertung: Anspruchsgrundlage und Aufbau stimmen. Definitionen fehlen teilweise, einige Merkmale werden nur behauptet statt subsumiert.",
      staerken: ["Klarer Obersatz mit Anspruchsgrundlage"], uebersehen: ["Ein Schwerpunkt des Falls (Demo)"],
      randbemerkungen: [
        rb(1, "lob", "positiv", "Sauberer Obersatz."),
        rb(2, "subsumtion", "gravierend", "Nur behauptet – welche Fakten tragen das?", { fehlerId: "subsumtion_fehlt", formulierungsgeruest: "Aus [Tatsache] ergibt sich [Merkmal]." }),
        rb(3, "definition", "mittel", "Definition des Merkmals fehlt.", { fehlerId: "definition_fehlt" }),
        rb(4, "sprache", "gering", "„offensichtlich“ streichen.", { fehlerId: "evidenzbehauptung" }),
      ],
      empfehlungen: ["Vor jeder Subsumtion eine Definition formulieren.", "Sachverhaltsangaben wörtlich verwerten."],
      erwartungshorizontUnsicher: !body.fallId, methodikModus: !!body.hausarbeit,
    });
  }
  if (u.includes("/api/fall/start")) return json({ status: "bereit" });
  if (u.includes("/api/abgabe")) {
    await warte(1600);
    const rb = (zeile: number, kategorie: string, schwere: string, kommentar: string) => ({ zeile, kategorie, schwere, fehlerId: null, kommentar, vertretbar: false, formulierungsgeruest: null });
    return json({
      abgabeId: "demo", caseId: body.caseId ?? "eigen", musterloesungVerfuegbar: body.caseId !== "eigen", kritikerFreigabe: true,
      empfehlung: { id: "stgb-diebstahl-handy", titel: "Das Handy in der Mensa" },
      fehler: [
        { typ: "wissensluecke", label: "Wissenslücke", ursache: "Demo: Die Definition des zentralen Merkmals fehlt.", zeile: 1, gliederungspunkt: "A.I.", schwere: "gravierend", konzept: null, fehlerId: "definition_fehlt" },
        { typ: "problem_nicht_erkannt", label: "Problem nicht erkannt", ursache: "Demo: Ein Schwerpunkt des Sachverhalts bleibt unverwertet.", zeile: null, gliederungspunkt: "A.II.", schwere: "mittel", konzept: null, fehlerId: null },
      ],
      korrektur: {
        rohpunkte: Object.fromEntries(RASTER_IDS.map((k, i) => [k, { punkte: [9, 8, 6, 6, 8, 8, 6, 3, 3][i], begruendung: "Demo-Begründung." }])),
        rohpunkteSumme: 57, punkte: 8, spanne: { min: 7, max: 9 },
        votum: "Demo-Tutor: Dein Obersatz sitzt, der Aufbau stimmt. Beim zentralen Merkmal fehlt die Definition – daran hängt die ganze Subsumtion.",
        staerken: ["Klarer Obersatz"], uebersehen: ["Problem nicht erkannt (A.II.): Ein Schwerpunkt bleibt unverwertet."],
        randbemerkungen: [rb(1, "definition", "gravierend", "Wissenslücke: Definition fehlt.")],
        empfehlungen: ["O-D-S-E: Obersatz, Definition, Subsumtion, Ergebnis."], erwartungshorizontUnsicher: false, methodikModus: false,
      },
      tutor: { feedback: "Demo-Tutor: Dein Obersatz sitzt, der Aufbau stimmt. Beim zentralen Merkmal fehlt die Definition.", rueckfragen: ["Wie würdest du das Merkmal abstrakt definieren?"], hinweise: [{ stufe: 1, text: "Erst definieren, dann subsumieren." }], merksaetze: ["O-D-S-E"], naechsterFokus: null },
    });
  }
  if (u.includes("/api/tutor")) {
    await warte(800);
    return json({ feedback: "Demo-Tutor: Schau dir den Sachverhalt noch einmal genau an – welche Angabe hast du noch nicht verwertet?", rueckfragen: [], hinweise: [{ stufe: 2, text: "Welche Formulierung im zweiten Satz ist auffällig?" }], merksaetze: [], naechsterFokus: null });
  }
  if (u.includes("/api/musterloesung")) {
    await warte(500);
    return json({ kritikerFreigabe: true, inhalt: { gesamtergebnis: "Demo: Ergebnis der Musterlösung.", pruefungspunkte: [
      { gliederung: "A.", titel: "Demo-Prüfungspunkt", obersatz: "Demo: Obersatz im Konjunktiv.", definition: "Demo: Abstrakte Definition.", subsumtion: "Demo: Subsumtion mit Sachverhaltsbezug.", ergebnis: "Demo: Zwischenergebnis.", normen: [], schwerpunkt: "hoch", konzepte: [] },
    ] } });
  }
  if (u.includes("/api/rep/start") || u.includes("/api/rep/antwort")) {
    await warte(1200);
    const start = u.includes("/start");
    const nr = start ? 0 : (demoRep.verlauf.length / 2) | 0;
    if (start) demoRep.verlauf = [];
    else demoRep.verlauf.push({ rolle: "ich", text: body.hilfe ? "Ich komme nicht weiter – kannst du mir helfen?" : body.text, zeit: "" });
    const fragen = [
      "Willkommen zur Fallbesprechung. Wer will hier was von wem – und woraus?",
      "Genau, die Anspruchsgrundlage stimmt. Woran erkennst du im Sachverhalt, dass A sich rechtlich binden wollte?",
      "Gut begründet. Und warum ändert das spätere Angebot von C nichts mehr?",
    ];
    const ende = nr >= 2;
    demoRep.verlauf.push({ rolle: "repetitor", text: ende ? "Sehr gut – der Fall ist durch. (Demo)" : `${fragen[Math.min(nr, 2)]} (Demo)`, bewertung: start ? "frage" : body.hilfe ? "hilfe" : "richtig", erklaerung: null, zeit: "" });
    return json({
      id: "demo-rep", caseId: "bgb-kaufvertrag-fahrrad", niveau: body.niveau ?? "fortgeschritten", aktuell: Math.min(nr, 2), abgeschlossen: ende, selbstkorrekturen: 1,
      punkte: ["A. Anspruch aus § 433 I 1 BGB", "I. Angebot des A", "II. Bindung an das Angebot"].map((t, i) => ({ nr: i + 1, status: i < nr || ende ? "erledigt" : i === nr ? "aktiv" : "offen", schwerpunkt: i <= nr ? (i === 1 ? "hoch" : "gering") : null, titel: i < nr || ende ? t : null, versuche: i < nr ? 1 : 0, hilfen: 0 })),
      verlauf: demoRep.verlauf,
    });
  }
  if (u.includes("/api/rep?")) return new Response("{}", { status: 404 });
  if (u.includes("/api/lernstand")) return json({ konzepte: [], muster: [], empfehlung: null });
  if (u.includes("/api/auth/ich")) return json({ angemeldet: false, email: null, plan: "free", campus: [] });
  if (u.includes("/api/campus")) return json({ kurse: [] });
  if (u.includes("/api/abo")) return json({ plan: "free", eigenerPlan: "free", angemeldet: false, planName: "Free", limits: { auswertung: 3, training: 3, ocr_seiten: 0 }, nutzung: {}, periodeEnde: null, kunde: false });
  if (u.includes("/api/auth/link")) return json({ ok: true, devLink: "#/einstellungen" });
  if (u.includes("/api/ocr")) {
    await warte(1000);
    return json({ text: "A bietet B per WhatsApp sein Fahrrad für 300 € an.\nB antwortet: „Abgemacht.“\nAm nächsten Tag will A nicht mehr liefern.", engine: "claude", qualitaet: 0.94, warnung: "Demo: Text wurde nicht wirklich erkannt." });
  }
  return echt(url, init);
};

function Seite() {
  const pfad = usePathname();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pfad]);
  if (pfad.startsWith("/rep/")) {
    const id = pfad.slice(5);
    const f = faelle.find((x) => x.id === id);
    return f ? <Rep key={id} fall={f} experte="Fach-Expertin Zivilrecht" /> : <Start faelle={faelle} />;
  }
  if (pfad.startsWith("/training/")) {
    const id = pfad.slice(10);
    return <SchrittTraining key={id} fall={faelle.find((f) => f.id === id) ?? null} />;
  }
  if (pfad.startsWith("/fall/")) {
    const id = pfad.slice(6);
    const i = faelle.findIndex((f) => f.id === id);
    return <Training key={id} fall={faelle[i] ?? null} vorher={faelle[i - 1] ?? null} nachher={i >= 0 ? faelle[i + 1] ?? null : null} />;
  }
  switch (pfad) {
    case "/faelle": return <Bibliothek faelle={vorschau(faelle)} gesamt={faelle.length} />;
    case "/profil": return <Profil faelle={faelle} />;
    case "/leitfaden": return <Leitfaden />;
    case "/ueber": return <Ueber />;
    case "/neu": return <Neu />;
    case "/einstellungen": return <Einstellungen />;
    default: return <Start faelle={faelle} />;
  }
}

createRoot(document.getElementById("root")!).render(
  <Shell alleFaelle={faelle} vorschauIds={vorschau(faelle).map((f) => f.id)}>
    <Seite />
  </Shell>
);
