import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import Shell from "@/app/Shell";
import Start from "@/app/Start";
import Bibliothek from "@/app/faelle/Bibliothek";
import Profil from "@/app/profil/Profil";
import Training from "@/app/fall/[id]/Training";
import SchrittTraining from "@/app/training/[id]/SchrittTraining";
import Neu from "@/app/neu/Neu";
import Einstellungen from "@/app/einstellungen/Einstellungen";
import Leitfaden from "@/app/leitfaden/page";
import Ueber from "@/app/ueber/page";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { usePathname } from "next/navigation";

const faelle = oeffentlicheFaelle();

// Demo: alle KI-Aufrufe werden simuliert, es wird nichts versendet.
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (d: unknown) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
const RASTER_IDS = ["ergebnis", "probleme", "normen", "kenntnis", "subsumtion", "schwerpunkt", "stil", "aufbau", "sprache"];

const echt = window.fetch.bind(window);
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
    case "/faelle": return <Bibliothek faelle={faelle} />;
    case "/profil": return <Profil faelle={faelle} />;
    case "/leitfaden": return <Leitfaden />;
    case "/ueber": return <Ueber />;
    case "/neu": return <Neu />;
    case "/einstellungen": return <Einstellungen />;
    default: return <Start faelle={faelle} />;
  }
}

createRoot(document.getElementById("root")!).render(
  <Shell faelle={faelle}>
    <Seite />
  </Shell>
);
