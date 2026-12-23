import { store } from "../db";
import { findeKonzept, KONZEPTE } from "../konzepte";
import { ESELSBRUECKEN } from "../wissen/eselsbruecken";
import { wissenFinden } from "../wissen/recherche";
import type { Werkzeug } from "./laufen";

/** "§ 433 Abs. 1 S. 1 BGB" / "Art. 8 GG" → { gesetz, paragraph } */
export function zerlegeNorm(eingabe: { gesetz?: string; paragraph?: string }) {
  const gesetz = (eingabe.gesetz ?? "").trim().toUpperCase().replace(/\s+/g, "");
  const roh = (eingabe.paragraph ?? "").trim();
  const art = /^art/i.test(roh);
  const nr = roh.replace(/^(§+|art\.?)\s*/i, "").match(/^\d+[a-z]?/i)?.[0] ?? roh;
  return { gesetz, paragraph: art ? `Art. ${nr}` : nr };
}

export const normLookup: Werkzeug = {
  name: "norm_lookup",
  beschreibung:
    "Liefert den amtlichen Wortlaut einer Norm aus der Normen-Datenbank. Normen NUR zitieren, wenn sie hier gefunden wurden oder in der Lösungsskizze stehen.",
  eingabe: {
    gesetz: { type: "string", description: "Abkürzung des Gesetzes, z. B. BGB, StGB, GG, VwGO, VwVfG" },
    paragraph: { type: "string", description: "Paragraph oder Artikel, z. B. '433' oder 'Art. 8'" },
  },
  async ausfuehren(e) {
    const n = zerlegeNorm(e);
    const treffer = await store().normen(n.gesetz, n.paragraph);
    if (!treffer.length) return `Nicht in der Normen-Datenbank: ${n.paragraph} ${n.gesetz}. Nur zitieren, wenn die Norm in der Lösungsskizze steht; sonst weglassen.`;
    return treffer
      .map((t) => `${t.paragraph.startsWith("Art") ? "" : "§ "}${t.paragraph} ${t.gesetz}${t.absatz ? ` Abs. ${t.absatz}` : ""}${t.titel ? ` – ${t.titel}` : ""} (Stand ${t.stand ?? "unbekannt"}):\n${t.text}`)
      .join("\n\n")
      .slice(0, 6000);
  },
};

export const skizzeLesen = (caseId: string): Werkzeug => ({
  name: "skizze_lesen",
  beschreibung: "Liest die juristisch geprüfte Lösungsskizze des aktuellen Falls.",
  eingabe: {},
  async ausfuehren() {
    const s = await store().skizze(caseId);
    if (!s) return "Für diesen Fall gibt es keine geprüfte Lösungsskizze.";
    return `${s.gliederung}\n\nPrüfstatus: ${s.geprueftVon ? `geprüft von ${s.geprueftVon}` : "NOCH NICHT juristisch geprüft"}`;
  },
});

export const lernermodellLesen = (userId: string): Werkzeug => ({
  name: "lernermodell_lesen",
  beschreibung: "Liest das Lernermodell: Beherrschung je Konzept (0–1) und wiederkehrende Fehlermuster.",
  eingabe: {},
  async ausfuehren() {
    const [k, m] = await Promise.all([store().lernerKonzepte(userId), store().lernerMuster(userId)]);
    if (!k.length && !m.length) return "Noch keine Daten – neue:r Nutzer:in.";
    const konz = k.map((x) => `${findeKonzept(x.conceptId)?.name ?? x.conceptId}: ${x.beherrschung.toFixed(2)} (${x.fehleranzahl} Fehler)${x.notiz ? ` – ${x.notiz}` : ""}`);
    const must = m.sort((a, b) => b.haeufigkeit - a.haeufigkeit).map((x) => `${x.fehlertyp}: ${x.haeufigkeit}×`);
    return `Konzepte:\n${konz.join("\n")}\n\nFehlermuster:\n${must.join("\n")}`;
  },
});

export const lernermodellSchreiben = (userId: string): Werkzeug => ({
  name: "lernermodell_schreiben",
  beschreibung: "Hinterlegt eine kurze Tutor-Notiz zu einem Konzept (z. B. beobachtete Fehlvorstellung). Ändert nicht die Beherrschung.",
  eingabe: {
    konzept: { type: "string", description: `Konzept-ID, eine von: ${KONZEPTE.map((k) => k.id).join(", ")}` },
    notiz: { type: "string", description: "Höchstens 20 Wörter" },
  },
  async ausfuehren(e) {
    const k = findeKonzept(e.konzept);
    if (!k) return "Unbekanntes Konzept.";
    const alt = (await store().lernerKonzepte(userId)).find((x) => x.conceptId === k.id);
    await store().lernerKonzeptSetzen(userId, {
      conceptId: k.id, beherrschung: alt?.beherrschung ?? 0.3, letztePruefung: alt?.letztePruefung ?? null,
      fehleranzahl: alt?.fehleranzahl ?? 0, notiz: e.notiz.split(/\s+/).slice(0, 20).join(" "),
    });
    return "Notiz gespeichert.";
  },
});

export const merksatzSuchen: Werkzeug = {
  name: "merksatz_suchen",
  beschreibung: "Sucht Merksätze und Eselsbrücken zu einem Konzept oder Stichwort.",
  eingabe: { stichwort: { type: "string", description: "Konzept-ID oder Stichwort, z. B. 'wegnahme', 'notwehr'" } },
  async ausfuehren(e) {
    const s = e.stichwort.toLowerCase();
    const k = KONZEPTE.filter((x) => x.id.includes(s) || x.name.toLowerCase().includes(s)).map((x) => `${x.name}: ${x.merksatz}`);
    const eb = ESELSBRUECKEN.filter((x) => x.schema.toLowerCase().includes(s) || x.text.toLowerCase().includes(s)).map((x) => x.text);
    const alle = [...k, ...eb];
    return alle.length ? alle.slice(0, 5).join("\n") : "Kein Merksatz gefunden.";
  },
};

/** Geprüftes, recherchiertes Wissen (Gutachtenstil, Aufbau, Rechtsprechung) mit Quelle. */
export const wissenSuchen: Werkzeug = {
  name: "wissen_suchen",
  beschreibung: "Durchsucht die geprüfte Wissensbasis (Gutachtenstil, Prüfungsaufbau, examensrelevante Rechtsprechung) nach einem Stichwort. Liefert Kernaussagen mit Quelle.",
  eingabe: { stichwort: { type: "string", description: "Stichwort, z. B. 'obersatz', 'kaufvertrag zugang', 'notwehr gebotenheit'" } },
  async ausfuehren(e) {
    const t = wissenFinden(String(e.stichwort ?? ""));
    return t.length ? t.map((x) => `[${x.thema}] ${x.text} (Quelle: ${x.quelle.titel}${x.lizenz ? `, ${x.lizenz}` : ""}, ${x.quelle.url})`).join("\n") : "Kein Eintrag gefunden.";
  },
};
