# Goldstandard-Set

Ziel laut Bauplan: **30 Fälle** (je 10 Zivilrecht, Strafrecht, Öffentliches Recht) mit juristisch geprüfter Lösung und je **3 echten Studierendenlösungen** mit Korrektur durch eine:n Korrektor:in.

Eine Datei pro Fall, `<fall-id>.json`:

```json
{
  "fallId": "bgb-kaufvertrag-fahrrad",
  "pruefpunkte": ["§ 433", "Angebot", "Annahme", "Zugang"],
  "erlaubteNormen": ["§ 433 I 1 BGB", "§ 130 I 1 BGB", "§ 145 BGB"],
  "abgaben": [
    {
      "gliederung": "A. …",
      "text": "…",
      "korrektorPunkte": 7,
      "markierungen": [{ "zeile": 3, "typ": "wissensluecke" }]
    }
  ]
}
```

`typ` ist eine der Fehlerursachen: `wissensluecke`, `problem_nicht_erkannt`, `denkfehler_subsumtion`, `aufbaufehler`, `formulierungsfehler`, `schwerpunkt_verfehlt`.

Lauf: `npm run eval` (nur mit `ANTHROPIC_API_KEY`, kostet API-Guthaben).

Gates: Löser-Abdeckung ≥ 90 %, Diagnose-Recall ≥ 80 %. Wird ein Gate verfehlt, wird die Phase verlängert statt weitergebaut.

Studierendenlösungen nur mit schriftlicher Einwilligung und anonymisiert verwenden; keine kopierten Klausuren aus Lehrbüchern oder Uni-Materialien (Urheberrecht).
