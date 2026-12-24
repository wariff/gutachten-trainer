import { istEmail } from "./email";

export type ErklaerungArt = "widerruf" | "kuendigung";
export type ErklaerungEingabe = { art: ErklaerungArt; name: string; email: string; vertrag: string; angaben: string };
export const VERTRAEGE = { widerruf: ["Abo Plus", "Abo Examen", "Punkte"], kuendigung: ["Abo Plus", "Abo Examen"] } as const;
/** Betrag und Datum helfen bei der Zuordnung, sind aber keine Bedingung: Eine wirksame Erklärung darf daran nicht scheitern. */
const zeile = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);

export function pruefeErklaerung(b: Record<string, unknown>): ErklaerungEingabe | string {
  const art = b.art;
  if (art !== "widerruf" && art !== "kuendigung") return "Unbekannte Erklärung.";
  const name = zeile(b.name, 120), email = zeile(b.email, 200).toLowerCase(), vertrag = zeile(b.vertrag, 40);
  if (name.length < 2) return "Bitte gib deinen Namen an.";
  if (!istEmail(email)) return "Bitte gib eine gültige E-Mail-Adresse an.";
  if (!(VERTRAEGE[art] as readonly string[]).includes(vertrag)) return "Bitte wähle den Vertrag aus.";
  if (art === "widerruf") return { art, name, email, vertrag, angaben: zeile(b.bestellt, 40) && `Bestellt am: ${zeile(b.bestellt, 40)}` };
  const wichtig = b.kuendigungsart === "ausserordentlich";
  const grund = zeile(b.grund, 500);
  if (wichtig && grund.length < 3) return "Bitte nenne den Grund für die außerordentliche Kündigung.";
  const zum = zeile(b.zum, 40);
  return { art, name, email, vertrag, angaben: [wichtig ? `Außerordentliche Kündigung, Grund: ${grund}` : "Ordentliche Kündigung", `Vertragsende: ${zum || "zum frühestmöglichen Zeitpunkt"}`].join("\n") };
}

export const zeitText = (iso: string) => new Date(iso).toLocaleString("de-DE", { timeZone: "Europe/Berlin", dateStyle: "long", timeStyle: "medium" }) + " Uhr";

export function bestaetigungsText(e: ErklaerungEingabe, eingang: string): string {
  const satz = e.art === "widerruf" ? `Hiermit widerrufe ich den Vertrag: ${e.vertrag}.` : `Hiermit kündige ich den Vertrag: ${e.vertrag}.`;
  return [
    e.art === "widerruf" ? "Eingangsbestätigung deines Widerrufs" : "Eingangsbestätigung deiner Kündigung", "",
    `Eingegangen am ${zeitText(eingang)}`, "", "Inhalt der Erklärung:", satz, e.angaben, `Name: ${e.name}`, `E-Mail: ${e.email}`, "",
    e.art === "widerruf" ? "Abgegeben über die Schaltfläche „Widerruf bestätigen“ auf gutachten-trainer.de." : "Abgegeben über die Schaltfläche „Jetzt kündigen“ auf gutachten-trainer.de.",
  ].filter((z, i, a) => z || a[i - 1]).join("\n");
}
