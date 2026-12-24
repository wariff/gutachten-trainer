import { describe, expect, it } from "vitest";
import { natuerlich, natuerlichAlle } from "@/lib/qualitaet";

describe("Natürliche Sprache des Tutors", () => {
  it.each([
    // Gedankenstriche
    ["Fast – woran erkennst du den Bindungswillen?", "Fast. Woran erkennst du den Bindungswillen?"],
    ["Der Vertrag – ein Kauf über das Rad – ist wirksam.", "Der Vertrag, ein Kauf über das Rad, ist wirksam."],
    ["Prüfe Obersatz – Definition – Subsumtion – Ergebnis.", "Prüfe Obersatz, Definition, Subsumtion, Ergebnis."],
    ["Der Zugang fehlt noch — er steht im zweiten Satz.", "Der Zugang fehlt noch, er steht im zweiten Satz."],
    ["Der Zugang fehlt noch - er steht im zweiten Satz.", "Der Zugang fehlt noch, er steht im zweiten Satz."],
    ["Lies die §§ 104–113 BGB und § 280 I–III BGB.", "Lies die §§ 104 bis 113 BGB und § 280 I bis III BGB."],
    ["Angebot (+), Annahme (–).", "Angebot (+), Annahme (-)."],
    ["Obersatz → Definition", "Obersatz, Definition"],
    // Lob als Auftakt, Mutmacher am Schluss
    ["Super Ansatz! Der Zugang fehlt noch.", "Der Zugang fehlt noch."],
    ["Das ist eine sehr gute Frage. Sie zielt auf den Gewahrsam.", "Sie zielt auf den Gewahrsam."],
    ["Sehr gut gemacht! die Definition stimmt.", "Die Definition stimmt."],
    ["Die Definition stimmt. Weiter so!", "Die Definition stimmt."],
    ["Der Obersatz passt. Du bist auf einem guten Weg!", "Der Obersatz passt."],
    // Auszeichnung
    ["Die **Wegnahme** ist noch offen 🎉", "Die Wegnahme ist noch offen"],
    ['Du schreibst "Bruch", meinst aber den Gewahrsam.', "Du schreibst „Bruch“, meinst aber den Gewahrsam."],
  ])("%s", (vorher, nachher) => expect(natuerlich(vorher)).toBe(nachher));

  it.each([
    "Gut. Dann zur Annahme: Was hat B geschrieben?",
    "Genau, § 130 I 1 BGB. Wann ist die Nachricht zugegangen?",
    "Guter Ansatz, aber der Schaden kommt erst nach dem Verschulden.",
    "Sehr gut!",
    "Der E-Mail-Zugang richtet sich nach § 130 I 1 BGB; lies auch Art. 5 I GG.",
    "Erster Absatz.\n\nZweiter Absatz mit Frage?",
    "S. 1 oder S. 2? Schau dir den Wortlaut von § 164 I BGB an …",
  ])("lässt normale Sätze stehen: %s", (t) => expect(natuerlich(t)).toBe(t));

  it("bereinigt strukturierte Antworten, ohne IDs und Zahlen anzufassen", () => {
    expect(natuerlichAlle({ bewertung: "richtig", stufe: 2, konzept: "angebot_annahme", leer: null, liste: ["Fast – was fehlt?"] })).toEqual({
      bewertung: "richtig", stufe: 2, konzept: "angebot_annahme", leer: null, liste: ["Fast. Was fehlt?"],
    });
  });
});
