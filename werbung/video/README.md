# Werbevideo „Der Rand antwortet“

25,5 Sekunden, 1080 × 1920, 60 Bilder pro Sekunde. Gehört nicht zur Website und wird nicht ausgeliefert.

**Idee:** Der Korrekturrand der Klausur bleibt wochenlang leer. Aus der roten Randlinie wird die App, und der Rand antwortet. Eine Kamerafahrt an einer Linie, keine Folien.

| Datei | Zweck |
|---|---|
| `film.html` | Der ganze Film. `seek(t)` berechnet jedes Bild allein aus der Zeit. Texte und Zeiten (`T`, `HZ`, `BL`) stehen oben im Skript |
| `bilder.cjs` | Nimmt Bilder mit Playwright auf. Probe: `node bilder.cjs probe 0 4.5 12 22` schreibt nach `p/` |
| `ton.py` | Erzeugt treibenden Beat und Geräusche selbst, keine Melodie, keine fremden Musikrechte |
| `stimme.py`, `schnitte.json` | Legt die Sätze der Sprecherstimme auf die Szenen: `[Anfang, Ende, Zeit im Film]`, nach dem Beschleunigen um 1,12 |
| `stimme/sprecher.mp3` | Sprecherstimme (Higgsfield, Modell elevenlabs_v4, Stimme „Max“, KI-erzeugt) |
| `stimme/ende.mp3` | Schluss mit Start am 1. Februar und Warteliste |
| `bauen.sh` | Baut alles. `./bauen.sh ton` mischt nur den Ton neu |

Braucht Node mit Playwright, ffmpeg, Python mit numpy und die Schrift Inter. Die Handschrift ist Caveat (SIL Open Font License).

**Regeln:** Keine Notenversprechen, keine erfundenen Bewertungen. Punkte immer als „Beispiel. Übungseinschätzung, keine Note.“ kennzeichnen. Stimme beim Posten als KI-Inhalt markieren. Neue Stimme kostet etwa 2 Higgsfield-Credits, vorher Preis nennen.
