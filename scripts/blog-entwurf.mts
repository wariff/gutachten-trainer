// Erstellt einen Blog-Entwurf (status: entwurf) in content/blog/ mit dem Fachgebiets-Experten als Autor.
// Aufruf: npm run blog:entwurf -- "Thema" [zivilrecht|strafrecht|staatsrecht|verwaltungsrecht]
// Ohne Thema wird eines aus den Klassikern des Fachgebiets gewählt, das noch keinen Artikel hat.
// Veröffentlicht wird erst, wenn jemand den Entwurf prüft und status auf veroeffentlicht setzt.
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { EXPERTEN, FACHGEBIETE } from "../lib/agenten/experten.ts";
import { oeffentlicheFaelle } from "../lib/faelle.ts";

const [themaArg, gebietArg] = process.argv.slice(2);
const ordner = path.join(process.cwd(), "content", "blog");
const vorhanden = fs.readdirSync(ordner).filter((f) => f.endsWith(".md"));
const bestand = vorhanden.map((f) => fs.readFileSync(path.join(ordner, f), "utf8").match(/^titel: (.*)$/m)?.[1] ?? f).join("\n- ");

const gebiet = (FACHGEBIETE as readonly string[]).includes(gebietArg) ? (gebietArg as (typeof FACHGEBIETE)[number]) : FACHGEBIETE[new Date().getDate() % FACHGEBIETE.length];
const experte = EXPERTEN[gebiet];
const thema = themaArg || experte.klassiker.find((k) => !bestand.toLowerCase().includes(k.toLowerCase().slice(0, 18))) || experte.schemata[0];
const faelle = oeffentlicheFaelle().map((f) => `${f.id}: ${f.titel} (${f.rechtsgebietDetail})`).join("\n");

const SYSTEM = `${experte.persona}

Du schreibst für den Blog des Gutachten-Trainers, einer Lern-App für Jurastudium und Staatsexamen.
Regeln:
- Deutsch, präzise, verständlich für Studierende ab dem 1. Semester; Examensniveau in den Vertiefungen.
- Nur gesichertes Wissen; Streitstände als solche kennzeichnen (h.M./a.A.), keine erfundenen Urteile, Aktenzeichen oder Fundstellen.
- Normen genau zitieren (z. B. § 433 II BGB, Art. 8 I GG).
- Aufbau: kurzer Einstieg, Schema, Definitionen, typische Klausurprobleme, typische Fehler, Formulierungsbeispiel, kurzer Schluss mit Verweis auf den Übungsfall.
- 700–1100 Wörter, Markdown mit ##-Überschriften, gern eine Tabelle. Keine H1.
- Keine Werbefloskeln.`;

const AUFGABE = `Thema: ${thema}
Bereits vorhandene Artikel (nicht doppeln):
- ${bestand}

Verfügbare Übungsfälle (wähle den passendsten oder keinen):
${faelle}

Antworte ausschließlich mit der fertigen Datei in genau diesem Format:
---
titel: <Titel, max. 70 Zeichen, mit Suchbegriff>
beschreibung: <Meta-Beschreibung, 120–160 Zeichen>
datum: ${new Date().toISOString().slice(0, 10)}
rechtsgebiet: <Zivilrecht|Strafrecht|Öffentliches Recht|Methodik>
fall: <Fall-ID oder leer>
schlagworte: <4–7 Suchbegriffe, kommagetrennt>
status: entwurf
---

<Artikeltext>`;

const client = new Anthropic();
const r = await client.messages.create({
  model: process.env.LLM_MODEL_DEEP || "claude-opus-5-5",
  max_tokens: 6000,
  system: SYSTEM,
  messages: [{ role: "user", content: AUFGABE }],
});
let text = r.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
text = text.replace(/^```(?:markdown|md)?\s*/i, "").replace(/```\s*$/, "").trim();
if (!text.startsWith("---") || !/^status: entwurf$/m.test(text)) throw new Error("Antwort hat nicht das erwartete Format:\n" + text.slice(0, 500));

const titel = text.match(/^titel: (.*)$/m)?.[1] ?? thema;
const slug = titel.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/§/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
const datei = path.join(ordner, `${slug}.md`);
if (fs.existsSync(datei)) throw new Error(`Gibt es schon: ${datei}`);
fs.writeFileSync(datei, text + "\n");
console.log(`Entwurf angelegt: content/blog/${slug}.md (${gebiet}: ${thema})`);
