# Gutachten-Trainer 2.0

**Trainer statt Korrektor.** Für Examenskandidat:innen, die handschriftlich schreiben: Klausur hochladen → Fall wird in Prüfungsschritte zerlegt → Schwachstellen Schritt für Schritt neu schreiben, mit gestuften Hinweisen statt Lösung → kurze, zeilengenaue Auswertung mit Schweregrad.

- **Schritt-für-Schritt-Modus** (`/training/[id]`): verdeckte Prüfungsschritte, Feedback pro Schritt, Hint-Leiter in 4 Stufen (Eselsbrücke ohne KI-Aufruf → Leitfrage → Norm/Fundstelle → Satzgerüst), Training-Score.
- **Freier Modus** (`/fall/[id]`): ganze Lösung schreiben und auswerten lassen.
- **Upload** (`/neu`): PDF, Word, Fotos – auch Handschrift (Mistral OCR, Claude Vision als Rückfall), Prüfschritt mit Zeilennummern.
- **Auswertung:** Rohpunkte je Rasterdimension → Note **im Code** (`lib/noten.ts`) als Spanne ±1; höchstens 12 Randbemerkungen mit Schweregrad (rot/orange/grau/grün), „vertretbar“-Kennzeichen, Satzgerüste, Übersehenes, Arbeitsempfehlungen.
- **Nachbereitung:** die 3 schwächsten Abschnitte werden automatisch zu einem neuen Schritt-Training.
- **Schutz:** keine Musterlösungen (Prompt-Regeln + Output-Filter > 60 Wörter am Stück), Hausarbeits-Sperre (Methodik-Modus), Prompt-Injection-Abwehr, Rate-Limits, Kostenbudget.
- **Fallbibliothek:** 36 Übungsfälle vom Einstieg bis zum Examen, jeder mit Lösungsskizze. Die Empfehlung bringt zuerst Neues, holt schwache Fälle nach einer Woche zurück und schickt am Ende in eine zweite Runde (`lib/naechste-faelle.ts`).
- Wissensbasis in `lib/wissen/` (Raster, Fehlerkatalog, Formulierungsgerüste, Eselsbrücken).

## Agenten-Team

| Rolle | Aufgabe | Modell (Standard) |
|---|---|---|
| **Fach-Expert:innen** je Rechtsgebiet – Zivilrecht, Strafrecht, Staatsrecht/Grundrechte, Verwaltungsrecht (`lib/agenten/experten.ts`) | Personas mit Jahrzehnten Lehr-, Richter- und Prüfungserfahrung; schreiben die Musterlösung ihres Gebiets und beantworten Fachfragen | Opus 5.5 (Lösung), Sonnet 5.5 (Fragen) |
| **Kritik & Lösungen** | prüft jede Musterlösung (max. 2 Rückgaben) und jeden Zug des Repetitors vor der Ausgabe | Opus 5.5 / Sonnet 5.5 |
| **Repetitor** (`lib/agenten/repetitor.ts`, Seite `/rep/[id]`) | Fallbesprechung im Dialog wie im Rep: eine Frage pro Zug, Hilfe in Stufen, Erklärung erst nach eigenen Versuchen, Niveau Grundlagen / Fortgeschritten / Examen, fragt bei Bedarf die Fach-Expert:in | Sonnet 5.5 |

Didaktik und Sprechweise von Tutor und Repetitor stehen an einer Stelle (`lib/agenten/didaktik.ts`): erst der eigene Gedanke, ein Schritt pro Zug, nach dem Warum fragen, ganze Sätze ohne Floskeln. `lib/qualitaet/sprache.ts` räumt Reste (Gedankenstriche, Lob-Floskeln, Fettungen) ohne weiteren KI-Aufruf weg.

Selbstprüfung jedes Repetitor-Zugs: Entwurf → Kritik + Code-Check auf wörtliche Übernahmen aus der Musterlösung → ggf. Überarbeitung. Am Ende aktualisiert die Besprechung das Lernermodell und gibt die Musterlösung frei. Kontingent: Free 1, Plus 10, Examen/Campus 30 Besprechungen pro Monat.

## Multi-Agenten-System

Vier Agenten hinter einem Orchestrator (Code, kein LLM), siehe `lib/agenten/`:

| Agent | Aufgabe | Werkzeuge | Modell (Standard) |
|---|---|---|---|
| Löser | Musterlösung im Gutachtenstil auf Basis der geprüften Skizze | `skizze_lesen`, `norm_lookup` | Opus 5.5 |
| Kritiker | Prüft gegen Skizze und Fehlerkatalog, gibt höchstens 2× zurück | `norm_lookup` | Opus 5.5 |
| Diagnose | Vergleicht Abgabe (Gliederung + Text) mit der Musterlösung, bestimmt Fehlerursachen | `lernermodell_lesen` | Sonnet 5.5 |
| Tutor | Feedback, Rückfragen, Hinweise Stufe 1–3 – sieht nie die Musterlösung | `merksatz_suchen`, `lernermodell_schreiben` | Sonnet 5.5 |

- **Ablauf 1 – Fall starten** (`/api/fall/start`): Löser ↔ Kritiker erzeugen die Musterlösung einmal pro Fall, danach Cache (`model_solutions`).
- **Ablauf 2 – Abgabe** (`/api/abgabe`): erst Gliederung, dann Text → Diagnose → Lernermodell (Code) → Tutor. Gespräch über `/api/tutor`.
- **Musterlösung** (`/api/musterloesung`): nur Bibliotheksfälle und nur nach eigener Abgabe. Bei eigenen Sachverhalten bleibt sie intern (keine Abschreibhilfe für Hausarbeiten).
- **Lernermodell** (`lib/lernermodell.ts`): Beherrschung je Konzept 0–1, sinkt bei Fehlern nach Schwere, steigt bei richtiger Anwendung; nächster Fall = schwächste Konzepte.
- **Daten** (`lib/db/`): Supabase, wenn `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` gesetzt sind, sonst In-Memory. Schema: `supabase/migrations/0001_multi_agenten.sql`, Startdaten: `npm run seed:sql`.
- **Normen** (`npm run normen:import`): amtliche XML-Fassung von gesetze-im-internet.de → `data/normen/*.json` bzw. Tabelle `norms`.
- **MCP-Server** (`/api/mcp`) fürs Claude-Plugin: siehe `docs/plugin-mcp.md`.
- **Goldstandard** (`tests/eval/goldstandard/`): Gates Löser ≥ 90 % der Prüfpunkte, Diagnose ≥ 80 % Recall.

## Abo (Stripe)

Free / Plus / Examen mit Monatskontingenten (`lib/plaene.ts`, `lib/kontingent.ts`), Checkout und Kundenportal von Stripe, signierter Webhook mit Idempotenz. Einrichtung und Live-Checkliste: `docs/stripe.md`. Test gegen den Stripe-Testmodus: `tests/e2e/stripe.mjs`.

## Login & Campus

- **Login** per E-Mail-Link (Supabase Auth, im Entwicklungsmodus direkt angezeigt), eigene Sitzungen mit gehashten Tokens. Abos hängen am Konto. Details: `docs/login.md`.
- **Campus-Lizenzen** für Hochschulen: Plätze, Beitritt per Code oder Mail-Domain, Lehrenden-Bereich mit Kursfällen und anonymisierter Statistik, Rechnungen über Stripe Invoicing. Details: `docs/campus.md`.

## Start

```bash
npm install
cp .env.example .env.local   # ANTHROPIC_API_KEY eintragen
npm run dev                  # http://localhost:3000
npm test                     # Unit-Tests (Vitest)
npm run eval                 # Eval-Suite gegen die echte API (kostet Geld)
npm run e2e                  # Klickpfad mit Playwright (API gemockt), App muss laufen
```

## Deploy (Vercel)

Repo importieren → Supabase-Integration verbinden (setzt `SUPABASE_*`/`NEXT_PUBLIC_SUPABASE_*`) → von Hand setzen:
`ANTHROPIC_API_KEY`, `STRIPE_SECRET_KEY`, `ADMIN_SECRET` (≥ 24 Zeichen), später `STRIPE_WEBHOOK_SECRET` und `NEXT_PUBLIC_APP_URL`.
Nie `AUTH_DEV_LINKS` setzen. Variablen greifen erst nach einem neuen Deployment (Redeploy oder Push).

## Seiten

| Pfad | Inhalt |
|---|---|
| `/` | Ohne Konto: Vorstellung mit Beispielkorrektur und Bilder-Karussell. Mit Konto: Weitermachen, nächster Fall, Fortschritt |
| `/faelle` | Fallbibliothek mit Filter, Status und Suche |
| `/training/[id]` | Schritt-für-Schritt-Modus mit Hint-Leiter und Auswertung (`?modus=nachbereitung`) |
| `/rep/[id]` | Fallbesprechung mit dem Repetitor |
| `/fall/[id]` | Freier Modus: ganze Lösung schreiben und auswerten |
| `/neu` | Upload-Assistent: Aufgabe/Bearbeitung → OCR → Prüfen → Modus |
| `/einstellungen` | Datenexport, Löschung, Hausarbeits-Hinweis |
| `/profil` | Fehlerprofil, Kennzahlen, Verlauf je Fall |
| `/leitfaden` | Gutachtenstil in vier Schritten, Fehlerkategorien |
| `/ueber` | FAQ, Datenschutz, Grenzen |

Menü: einklappbar (`Strg/⌘ + B`), Suche (`/`), Fälle blättern (`Alt + ↑/↓`).

## Demo ohne Server

`npm run demo` erzeugt `beispiel.html` – eine klickbare Einzeldatei mit allen Seiten. Die Korrektur ist dort simuliert, es wird nichts versendet.

## Logo

GT-Monogramm: Der Kopf des T bildet den Querbalken im Bauch des G. Dateien: `public/brand/logo-gt.svg` (hell), `public/brand/logo-gt-kachel.svg` und `app/icon.svg` (App-Icon/Favicon), Komponente `app/Logo.tsx`.

## Struktur

| Datei | Zweck |
|---|---|
| `lib/fallbibliothek/*.ts` | Übungsfälle mit Lösungsskizzen, Niveau und Konzepten. Hier neue Fälle ergänzen, danach `npm run seed:sql` und `supabase/seed.sql` in Supabase ausführen |
| `lib/konzepte.ts` | Konzepte für Lernermodell und Merksätze |
| `lib/korrektur.ts` | System-Prompt, Bewertungsschema, Fehlerkategorien |
| `lib/ratelimit.ts` | Rate-Limit pro IP (`RATE_LIMIT_PRO_STUNDE`, optional Upstash) |
| `app/api/korrektur/route.ts` | API-Route: ruft Claude mit erzwungenem Tool-Output auf |
| `app/Shell.tsx` | Rahmen mit Seitenmenü (Suche, Gruppen, Einklappen, Tastenkürzel) |
| `app/fall/[id]/Training.tsx` | Editor, Randbemerkungen, Ergebnis |
| `lib/speicher.ts` | Lernstand im Browser (Profil, Verlauf, Entwürfe) |

## Gestaltung

Eine handgeschriebene Datei, `app/globals.css`, mit Tokens am Anfang. Regeln:

- **Indigo ist die Tinte** (`--akzent`): Aktionen und aktive Zustände, sonst nichts.
- **Bewertung nie nur über Farbe:** gefüllter Punkt = gravierend, Ring = mittel, kleiner Punkt = gering, Haken = gelungen, immer mit Wort daneben. Farbe steckt im Zeichen und im Wort, nicht in der Fläche.
- **Korrekturrand** wie auf Papier: links der Text, rechts die Anmerkung auf Höhe der Zeile. Punkte auf der 18er-Skala mit Notenstufen.
- Prüfen: `npm run e2e` (Klickpfade), `npm run einblick` (Karussell-Bilder aus der echten Oberfläche neu erzeugen).

Als Prüflisten dienten [Hallmark](https://github.com/Nutlope/hallmark) (MIT), [Astryx](https://github.com/meta/astryx) (MIT, Rollenmodell für Statusfarben) und „unslop“ von Damir Sokolovsky (@heydamir), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Übernommen wurden Regeln, kein Code.

## Stand

| Bereich | Status |
|---|---|
| Wissensbasis, Auswertungsschema, Note im Code | läuft |
| Schritt-für-Schritt-Modus, Repetitor, Klausur, Nachbereitung | läuft |
| Upload (PDF, Word, Foto, Handschrift), ohne Speicherung der Dateien | läuft |
| Supabase (Login, Lernstand, Fälle), Stripe (Abos), Campus-Lizenzen | läuft |
| Fachliche Prüfung der Lösungsskizzen durch Jurist:innen (`geprueftVon`) | offen |
| Eval-Bestand erweitern, Referendariats-Modus | offen |
