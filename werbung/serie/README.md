# TikTok-Serie

Hochkant, 1080 × 1920, 60 Bilder pro Sekunde, etwa 27 Sekunden. Gehört nicht zur Website und wird nicht ausgeliefert.

**Aufbau jedes Videos:** Harter Hook in der ersten Sekunde (möglichst ein Wort bildfüllend, „Stopp!“), dann Fall oder Satz, drei Sekunden selbst raten, Lösung, dann der abgewandelte Fall **ohne** Auflösung und „Schreib's in die Kommentare“. Am Ende nur kurz das Logo. Werbung mit Warteliste oder „kostenlos testen“ nur hin und wieder (höchstens jedes fünfte Video, Vorlage in `../video`).

| Nr. | Reihe | Thema |
|---|---|---|
| 1 | Findest du den Fehler? | Urteilsstil statt Gutachtenstil |
| 2 | Findest du den Fehler? | Kaufvertrag und Eigentum, Trennungsprinzip |
| 3 | Mini-Fall | Gewahrsamsenklave im Supermarkt |
| 4 | Mini-Fall | Preisschild, invitatio ad offerendum |
| 5 | Definition mit Lücke | Wegnahme, „tätereigenen“ |
| 6 | Definition mit Lücke | Fahrlässigkeit, § 276 II BGB |

| Datei | Zweck |
|---|---|
| `serie.html` | Alle Filme, `?n=1` bis `6`. `seek(t)` berechnet jedes Bild allein aus der Zeit |
| `zeiten.py` | Legt die Sätze der Aufnahmen auf die Filmzeit. `TEMPO` beschleunigt die Stimme. Neue Stimme: Pausen mit ffmpeg `silencedetect` suchen und hier eintragen |
| `ton.py`, `ton.sh` | Beat, Geräusche und Stimmenmischung, alles selbst erzeugt |
| `bilder.cjs` | Probe: `node bilder.cjs probe 3 0 7.4 17` schreibt nach `p/` |
| `bauen.sh` | `./bauen.sh 3` baut Film 3 nach `fertig/3.mp4` |
| `stimme/` | Aufnahmen (Higgsfield, elevenlabs_v4, Stimme „Max“, KI-erzeugt). Je Film eine Aufnahme mit allem, stability 0.15, Anweisung „voller Energie, aufgeregt, laut, sehr schnell, wie ein viraler TikTok“, viele Ausrufe, wichtige Wörter groß |

**Regeln:** Wichtiges zwischen y 230 und 1550 und links von x 960, darunter und rechts liegen die TikTok-Knöpfe. Keine Notenversprechen, keine erfundenen Zahlen. Rechtliches vor dem Bauen am Gesetz prüfen. Beim Posten als KI-Inhalt markieren. Stimme kostet etwa 2,5 Credits je Film, vorher Preis nennen.

**Ton (Vorgabe):** Keine Fahrstuhlmusik, also keine Akkorde oder Melodien im Hintergrund. Nur treibender Beat und Effekte. Stimme immer energisch, kurze Pausen, auf jedem Satz passiert etwas im Bild.

**Fälle (Vorgabe):** Nie einen Fall von der Website nacherzählen. Vor jedem neuen Video `lib/fallbibliothek/` und `app/ObersatzProbe.tsx` durchsehen und einen anderen Sachverhalt nehmen.
