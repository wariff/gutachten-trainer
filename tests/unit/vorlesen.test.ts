import { expect, it } from "vitest";
import { deutscheStimmen, sprechSaetze, stimmName } from "@/lib/vorlesen";

it("trennt nur an echten Satzenden", () => {
  expect(sprechSaetze("A kauft am 14. Januar von B ein Auto für 3.000 €. „Abgemacht!“, sagt B. Der Preis beträgt 12,50 €.")).toEqual([
    "A kauft am 14. Januar von B ein Auto für 3000 €.", "„Abgemacht!“, sagt B.", "Der Preis beträgt 12,50 €.",
  ]);
});
it("spricht juristische Abkürzungen aus", () => {
  expect(sprechSaetze("Anspruch aus § 433 Abs. 1 S. 1 BGB i.V.m. §§ 280, 281 BGB? Z sagt es S. Er geht.")).toEqual([
    "Anspruch aus Paragraf 433 Absatz 1 Satz 1 BGB in Verbindung mit Paragrafen 280, 281 BGB?", "Z sagt es S.", "Er geht.",
  ]);
});
it("nimmt natürliche Stimmen zuerst und lässt Spaßstimmen weg", () => {
  const v = (name: string, lang = "de-DE") => ({ name, lang, localService: true });
  expect(deutscheStimmen([v("Grandma (Deutsch (Deutschland))"), v("Anna"), v("Samantha", "en-US"), v("Petra (Premium)"), v("Microsoft Katja Online (Natural) - German (Germany)")]).map((x) => stimmName(x.name))).toEqual(["Katja", "Petra (Premium)", "Anna"]);
  expect(deutscheStimmen([v("Eddy (Deutsch)")])).toHaveLength(1);
  expect(stimmName("Google Deutsch")).toBe("Google Deutsch");
});
