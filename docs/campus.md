# Campus-Lizenzen für Hochschulen

## Was eine Hochschule bekommt

- Lizenzplätze für Studierende (Plan „Campus“: 3 Korrekturen, 5 geführte Trainings und 1 Rep-Besprechung pro Monat; ein eigenes Abo geht vor)
- Beitritt per Einladungscode oder automatisch über die Hochschul-Mail-Domain (inkl. Subdomains wie `stud.uni-x.de`)
- Lehrenden-Bereich `/campus`: Plätze, Einladungscodes, Kursfälle mit eigener Lösungsskizze, Mitgliederverwaltung
- Anonymisierte Kursstatistik (häufigste Fehlerursachen, schwächste Konzepte) – **erst ab 5 aktiven Studierenden, keine Einzelnoten, kein Personenbezug**

## Lizenz anlegen (Betreiber)

`ADMIN_SECRET` (mind. 24 Zeichen) bei Vercel setzen. Dann:

```bash
curl -X POST https://<deine-domain>/api/admin/organisation \
  -H "Authorization: Bearer $ADMIN_SECRET" -H "Content-Type: application/json" \
  -d '{
    "name": "Universität Beispielstadt – Lehrstuhl für Strafrecht",
    "typ": "uni",
    "domains": ["uni-beispielstadt.de"],
    "plaetze": 200,
    "laufzeitEnde": "2027-09-30",
    "rechnung": { "email": "beschaffung@uni-beispielstadt.de", "preisProPlatzCent": 2000, "zahlungszielTage": 30 }
  }'
```

Antwort: Organisation, **Einladungscode für Lehrende** (60 Tage gültig) und – mit `rechnung` – eine über Stripe versendete Rechnung (Überweisung, Zahlungsziel). Ohne `rechnung` z. B. für kostenlose Piloten.

Den Code bzw. den Link `https://<deine-domain>/campus?code=…` an die Lehrenden schicken. Sie melden sich an, treten bei und erzeugen selbst Codes für ihre Studierenden.

## Vertrag – Pflichtpunkte

- **Nur Übungszwecke, keine Bewertung von Prüfungs- oder Studienleistungen** (sonst Hochrisiko-KI nach Anhang III Nr. 3 KI-VO). Ohne diese Klausel nicht verkaufen; anwaltlich prüfen lassen.
- Auftragsverarbeitungsvertrag (AVV), Hosting in der EU, Löschfristen
- Laufzeit, Platzanzahl, Preis pro Platz, Nachkauf von Plätzen
- Urheberrecht: Kursfälle stellt die Hochschule ein und verantwortet sie

## Preis (Vorschlag, noch nicht am Markt geprüft)

| Plätze | Preis im Jahr (netto) | KI-Budget im Monat |
|---|---|---|
| 100 | 2.900 € | 96,67 € |
| 300 | 6.900 € | 230,00 € |
| 500 | 9.900 € | 330,00 € |
| 1.000 | 16.900 € | 563,33 € |

Das KI-Budget ist ein gemeinsamer Topf je Hochschule (40 % des Preises, `campusTopfCent` in `lib/campus.ts`). Ist er leer, pausiert die KI für diese Hochschule bis zum nächsten Monat. Lehrende sehen den Stand in der Übersicht. Pilot über ein Semester: Der Preis muss über sechs Monatsbudgets liegen, bei 100 Plätzen also über 580 €. Der Umfang je Platz und der Topf gehören in den Lizenzvertrag.
