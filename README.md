# Gutachten-Trainer (MVP)

KI-Korrektur für den juristischen Gutachtenstil. Studierende schreiben ihre Lösung selbst, Claude korrigiert wie ein Korrektor:

- Punkte (0–18) mit Notenstufe und kurzem Votum
- zeilengenaue Randbemerkungen nach Fehlerkategorien (Urteilsstil, Obersatz, Definition, Subsumtion …)
- Fehlerprofil über mehrere Versuche (lokal im Browser)
- 7 Beispielfälle (Zivil-, Straf-, Öffentliches Recht) mit vertraulicher Lösungsskizze (bleibt auf dem Server) oder eigener Sachverhalt
- Entwurf wird pro Fall automatisch gespeichert, Punkteverlauf bei Überarbeitungen
- Rate-Limiting pro IP (In-Memory oder global über Upstash Redis)
- Prompt-Caching des System-Prompts zur Kostensenkung

Bewusst **keine** Generierung von Musterlösungen.

## Start

```bash
npm install
cp .env.example .env.local   # ANTHROPIC_API_KEY eintragen
npm run dev                  # http://localhost:3000
```

## Deploy (Vercel)

Repo importieren → Umgebungsvariable `ANTHROPIC_API_KEY` setzen → Deploy.

## Seiten

| Pfad | Inhalt |
|---|---|
| `/` | Start: Weitermachen, Empfehlung, Fortschritt, Fokus-Tipp |
| `/faelle` | Fallbibliothek mit Filter, Status und Suche |
| `/fall/[id]` | Training: Sachverhalt, Editor, Korrektur (`/fall/eigen` für eigenen Sachverhalt) |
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

## Nächste Schritte

- Auth + Bezahlmodell (z. B. Clerk + Stripe)
- Mehr Fälle, kuratiert von Jurist:innen
- Korrekturqualität gegen menschliche Korrekturen evaluieren
