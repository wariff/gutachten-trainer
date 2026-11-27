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

## Struktur

| Datei | Zweck |
|---|---|
| `lib/faelle.ts` | Beispielfälle inkl. Lösungsskizzen – hier neue Fälle ergänzen |
| `lib/korrektur.ts` | System-Prompt, Bewertungsschema, Fehlerkategorien |
| `lib/ratelimit.ts` | Rate-Limit pro IP (`RATE_LIMIT_PRO_STUNDE`, optional Upstash) |
| `app/api/korrektur/route.ts` | API-Route: ruft Claude mit erzwungenem Tool-Output auf |
| `app/Trainer.tsx` | Oberfläche: Editor, Randbemerkungen, Fehlerprofil |

## Nächste Schritte

- Auth + Bezahlmodell (z. B. Clerk + Stripe)
- Mehr Fälle, kuratiert von Jurist:innen
- Korrekturqualität gegen menschliche Korrekturen evaluieren
