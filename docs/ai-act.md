# Einordnung nach der KI-Verordnung (Entwurf)

> Arbeitsentwurf, keine Rechtsberatung. Vor B2B-Verträgen anwaltlich prüfen lassen.

## System

Der Gutachten-Trainer ist ein Übungswerkzeug. Er gibt Studierenden Rückmeldung zu selbst verfassten Falllösungen (Randbemerkungen, Punktespanne, Hinweise). Er erzeugt keine verbindlichen Bewertungen und keine fertigen Gutachten.

## Hochrisiko? (Art. 6, Anhang III Nr. 3)

- **Anhang III Nr. 3 lit. b** erfasst KI-Systeme, die *bestimmungsgemäß* Lernergebnisse in Einrichtungen oder Programmen der allgemeinen und beruflichen Bildung bewerten.
- **B2C-Nutzung** (Einzelpersonen, außerhalb eines Bildungsprogramms, freiwillige Übung): nach unserer Einschätzung eher nicht erfasst.
- **Art. 6 Abs. 3:** Ausnahme für vorbereitende bzw. eng begrenzte Aufgaben ohne wesentlichen Einfluss auf Entscheidungen; das Ergebnis ist ausdrücklich nur eine Übungseinschätzung.
- **Risiko:** Setzt eine Hochschule das Tool zur Benotung echter Prüfungs- oder Studienleistungen ein, droht die Hochrisiko-Einstufung.

## Maßnahmen im Produkt

| Maßnahme | Umsetzung |
|---|---|
| Transparenz (Art. 50) | KI-Hinweis unter jeder Auswertung; „Übungseinschätzung“, Punktespanne statt Einzelnote |
| Keine echte Benotung | AGB und B2B-Vertrag schließen Nutzung für Prüfungs-/Studienleistungen aus (Entwurf folgt) |
| Keine Gutachten-Erzeugung | Prompt-Regeln, Structured Outputs mit Längenlimits, Output-Filter (> 60 zusammenhängende Wörter → verworfen) |
| Hausarbeits-Sperre | Nutzerangabe oder Erkennung → Methodik-Modus ohne inhaltliche Lösungsschritte |
| Determinismus der Note | Umrechnung Rohpunkte → Punkte im Code (`lib/noten.ts`), mit Tests |
| Qualitätssicherung | Eval-Suite (`tests/eval`), Abgleich mit menschlichen Korrekturen geplant |

## Fristen

- Transparenzpflichten: gelten seit August 2026.
- Hochrisiko-Pflichten für Anhang III: laut Verordnung (EU) 2026/1744 („KI-Omnibus“) ab 2. Dezember 2027.

## Offene Punkte

- Anwaltliche Prüfung der B2C/B2B-Abgrenzung.
- Vertragsklausel für Campus-Lizenzen.
- Dokumentation der Eval-Ergebnisse je Release.
