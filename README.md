# Gutachten-Trainer 2.0

**Trainer statt Korrektor.** Für Examenskandidat:innen, die handschriftlich schreiben: Klausur hochladen → Fall wird in Prüfungsschritte zerlegt → Schwachstellen Schritt für Schritt neu schreiben, mit gestuften Hinweisen statt Lösung → kurze, zeilengenaue Auswertung mit Schweregrad.

- **Schritt-für-Schritt-Modus** (`/training/[id]`): verdeckte Prüfungsschritte, Feedback pro Schritt, Hint-Leiter in 4 Stufen (Eselsbrücke ohne KI-Aufruf → Leitfrage → Norm/Fundstelle → Satzgerüst), Training-Score.
- **Freier Modus** (`/fall/[id]`): ganze Lösung schreiben und auswerten lassen.
- **Upload** (`/neu`): PDF, Word, Fotos – auch Handschrift (Mistral OCR, Claude Vision als Rückfall), Prüfschritt mit Zeilennummern.
- **Auswertung:** Rohpunkte je Rasterdimension → Note **im Code** (`lib/noten.ts`) als Spanne ±1; höchstens 12 Randbemerkungen mit Schweregrad (rot/orange/grau/grün), „vertretbar“-Kennzeichen, Satzgerüste, Übersehenes, Arbeitsempfehlungen.
- **Nachbereitung:** die 3 schwächsten Abschnitte werden automatisch zu einem neuen Schritt-Training.
- **Schutz:** keine Musterlösungen (Prompt-Regeln + Output-Filter > 60 Wörter am Stück), Hausarbeits-Sperre (Methodik-Modus), Prompt-Injection-Abwehr, Rate-Limits, Kostenbudget.
- Wissensbasis in `lib/wissen/` (Raster, Fehlerkatalog, Formulierungsgerüste, Eselsbrücken).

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

Repo importieren → Umgebungsvariable `ANTHROPIC_API_KEY` setzen → Deploy.

## Seiten

| Pfad | Inhalt |
|---|---|
| `/` | Start: Weitermachen, Empfehlung, Fortschritt, Fokus-Tipp |
| `/faelle` | Fallbibliothek mit Filter, Status und Suche |
| `/training/[id]` | Schritt-für-Schritt-Modus mit Hint-Leiter und Auswertung (`?modus=nachbereitung`) |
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
| `lib/faelle.ts` | Beispielfälle inkl. Lösungsskizzen – hier neue Fälle ergänzen |
| `lib/korrektur.ts` | System-Prompt, Bewertungsschema, Fehlerkategorien |
| `lib/ratelimit.ts` | Rate-Limit pro IP (`RATE_LIMIT_PRO_STUNDE`, optional Upstash) |
| `app/api/korrektur/route.ts` | API-Route: ruft Claude mit erzwungenem Tool-Output auf |
| `app/Shell.tsx` | Rahmen mit Seitenmenü (Suche, Gruppen, Einklappen, Tastenkürzel) |
| `app/fall/[id]/Training.tsx` | Editor, Randbemerkungen, Ergebnis |
| `lib/speicher.ts` | Lernstand im Browser (Profil, Verlauf, Entwürfe) |

## Roadmap (Stand)

| Phase | Inhalt | Status |
|---|---|---|
| P0 | Wissensbasis, neues Auswertungsschema, Note im Code | ✅ |
| P1 | Supabase (Auth, DB, Storage EU), Profil serverseitig | offen – braucht Supabase-Projekt |
| P2 | Schritt-für-Schritt-Modus, Hint-Leiter, Eselsbrücken | ✅ |
| P3 | Upload DOCX/PDF/Foto, OCR, Prüfschritt | ✅ (ohne Speicherung) |
| P4 | Stripe, Planlimits, Rechtstexte | teilweise: Limits/Budget/Hausarbeits-Sperre ✅, Stripe offen |
| P5 | Nachbereitungsmodus, Eval-Suite | ✅ (Eval-Bestand erweitern) |
| P6/P7 | Campus-Dashboard, Referendariats-Modus | offen |
