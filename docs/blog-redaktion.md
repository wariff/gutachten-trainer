# Blog-Redaktion (automatisch, 2× pro Woche)

Ziel: **organischer Traffic** von Jurastudierenden über Google, danach Registrierungen. Jeder Beitrag
beantwortet genau eine häufige Suchanfrage besser als die bisherigen Treffer: vollständig, korrekt,
klausurnah, gut gegliedert.

## Ablauf pro Lauf

1. Arbeitszweig `claude/blog-<JJJJ-MM-TT>` von `origin/main` anlegen.
2. `content/blog/` lesen: Welche Themen gibt es schon? Keine Dubletten, keine Kannibalisierung
   (zwei Beiträge auf dasselbe Suchwort).
3. Das **erste noch nicht erledigte Thema** aus dem Themenplan unten nehmen. Passt es nicht
   (z. B. schon abgedeckt), das nächste.
4. **Genau einen** Beitrag schreiben (siehe Regeln), als `content/blog/<slug>.md`.
5. Im Themenplan das Thema mit `[x]` und Datum abhaken.
6. Prüfen: `npx tsc --noEmit -p .`, `npx vitest run`, `npx next build`. Der Test
   `tests/unit/blog-normen.test.ts` prüft jede zitierte Norm gegen die Normen-Datenbank und die
   Längen von Titel/Beschreibung. Schlägt etwas fehl: Beitrag korrigieren, nie den Test ändern.
7. Selbstkontrolle: Beitrag vollständig gegenlesen. Stimmt jede Definition? Ist jeder Streit
   zutreffend dargestellt (Rechtsprechung vs. Literatur richtig zugeordnet)? Unsicheres streichen.
8. Nur wenn alles grün ist und **nur** `content/blog/*.md` und diese Datei geändert wurden:
   pushen, PR nach `main`, mergen, Vercel-Status prüfen. Sonst PR offen lassen und begründen.
9. Kurzbericht: Thema, Ziel-Suchbegriff, Länge, interne Links, live ja/nein.

## Regeln für jeden Beitrag

- **Kopfzeilen** wie in den bestehenden Beiträgen: `titel`, `beschreibung`, `datum` (heute),
  `rechtsgebiet` (Zivilrecht | Strafrecht | Öffentliches Recht | Klausurtechnik), `fall`
  (passende Fall-ID aus `lib/faelle` oder leer), `schlagworte` (5–8, Suchbegriff zuerst),
  `status: veroeffentlicht`.
- **Titel** ≤ 70 Zeichen, Suchbegriff vorn, Muster: „<Thema>, <Norm>: Prüfungsschema, Definitionen
  und Klausurprobleme“ oder als Frage („Was ist …?“).
- **Beschreibung** 70–160 Zeichen, nennt konkret, was man lernt.
- **Länge** 900–1.600 Wörter. Erster Absatz beantwortet die Suchanfrage direkt (Featured Snippet).
- **Aufbau:** Einleitung (2–4 Sätze) → `## Das Prüfungsschema` (nummerierte Liste) → `## Die
  Definitionen` (fett gesetzte Begriffe, je 1–2 Sätze) → 2–4 Abschnitte `## Klausurproblem …`
  → `## Formulierungsbeispiel` (Zitatblock im Gutachtenstil) → `## Üben statt nur lesen` mit Link
  `[Kostenlos Konto erstellen](/anmelden?modus=registrieren)`.
- **Interne Links:** mindestens 2 auf passende bestehende Beiträge (`/blog/<slug>`), bei passendem
  Fall zusätzlich die Kopfzeile `fall` setzen.
- **Normen** in der Form `§ 263 Abs. 1 StGB`, `Art. 8 Abs. 1 GG`. Nur Normen, die es gibt; der
  Wortlaut lässt sich in der Normen-Datenbank (`store().normen`) oder auf gesetze-im-internet.de
  prüfen.
- **Richtigkeit vor Masse:** nur gesichertes Lehrbuchwissen. Rechtsprechung nur mit Gericht, Datum
  und Aktenzeichen, wenn sie aus `lib/wissen/recherche.ts` oder einer dort zulässigen Quelle belegt
  ist; sonst allgemein („nach der Rechtsprechung“). Keine erfundenen Zahlen, Statistiken, Zitate.
- **Ton:** du-Form, klar, ohne Floskeln, keine Superlative über das eigene Produkt.
- Keine fremden Texte übernehmen. Alles in eigenen Worten.

## Themenplan (nach Suchvolumen grob priorisiert; Traffic vor Conversion)

Strafrecht
- [x] Betrug, § 263 StGB (2026-12-24)
- [x] Raub, § 249 StGB, und Abgrenzung zur räuberischen Erpressung (2026-12-27)
- [x] Versuch und Rücktritt, §§ 22–24 StGB (2026-12-29)
- [ ] Mord, § 211 StGB: Mordmerkmale
- [ ] Erlaubnistatbestandsirrtum
- [ ] Täterschaft und Teilnahme: Mittäterschaft, Anstiftung, Beihilfe
- [ ] Unterlassungsdelikte, § 13 StGB: Garantenstellung
- [ ] Gefährliche Körperverletzung, § 224 StGB
- [ ] Urkundenfälschung, § 267 StGB
- [ ] Räuberischer Diebstahl, § 252 StGB

Zivilrecht
- [ ] Anfechtung, §§ 119 ff. BGB: Prüfungsschema
- [ ] Stellvertretung, §§ 164 ff. BGB, Anscheins- und Duldungsvollmacht
- [ ] Gewährleistung im Kaufrecht, §§ 437 ff. BGB
- [ ] Schadensersatz, §§ 280 ff. BGB: neben und statt der Leistung
- [ ] Culpa in contrahendo, § 311 Abs. 2 BGB
- [ ] Bereicherungsrecht, § 812 BGB: Leistungs- und Nichtleistungskondiktion
- [ ] Gutgläubiger Erwerb beweglicher Sachen, §§ 932 ff. BGB
- [ ] Eigentümer-Besitzer-Verhältnis, §§ 987 ff. BGB
- [ ] Geschäftsführung ohne Auftrag, §§ 677 ff. BGB
- [ ] § 823 Abs. 1 BGB: Prüfungsschema Deliktsrecht

Öffentliches Recht
- [ ] Verhältnismäßigkeitsprüfung
- [ ] Verfassungsbeschwerde: Prüfungsschema
- [ ] Anfechtungsklage, § 42 Abs. 1 VwGO
- [ ] Allgemeine Handlungsfreiheit, Art. 2 Abs. 1 GG
- [ ] Gleichheitssatz, Art. 3 Abs. 1 GG

Klausurtechnik (breite Suchanfragen, viel Traffic)
- [ ] Obersatz formulieren: Beispiele für jedes Rechtsgebiet
- [ ] Gutachtenstil vs. Urteilsstil: Unterschiede mit Beispielen
- [ ] Zeitmanagement in der Jura-Klausur
- [ ] Meinungsstreit in der Klausur darstellen
- [ ] Jura-Hausarbeit: Aufbau, Fußnoten, häufige Fehler
