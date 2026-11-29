# Datenschutz – technischer Stand und Entwurf der Hinweise

> Arbeitsentwurf. Die finale Datenschutzerklärung muss juristisch geprüft werden.

## Aktueller technischer Stand (ohne Konten)

| Daten | Wo | Dauer |
|---|---|---|
| Entwürfe, Fehlerprofil, Verlauf, Trainings | nur im Browser (localStorage) | bis zur Löschung durch Nutzer:in (Einstellungen → Löschen) |
| Hochgeladene Dateien | nur im Arbeitsspeicher des Servers zur Texterkennung | nicht gespeichert, keine EXIF-Weitergabe |
| Sachverhalt, Fallfrage, Bearbeitung | an die Claude-API (Anthropic, USA) zur Auswertung | laut Anbieter-Richtlinien; kein Training auf API-Daten |
| Bilder/Scans | an Mistral (EU) zur OCR, falls konfiguriert; sonst Claude Vision | laut Anbieter-Richtlinien |
| IP-Adresse | Rate-Limit und Nutzungsbudget (Arbeitsspeicher bzw. Upstash Redis) | max. 1 Stunde (Rate-Limit), Monatsbudget im Speicher |
| Nutzungsprotokoll | Server-Log: Route, Modell, Token, Kosten – ohne Inhalte | gemäß Hosting-Logrotation |

## Für die Datenschutzerklärung

- **Verantwortliche Stelle** und Kontakt.
- **Zwecke:** Bereitstellung des Übungswerkzeugs, Missbrauchsschutz (Rate-Limit), Kostenkontrolle.
- **Rechtsgrundlagen:** Art. 6 Abs. 1 lit. b DSGVO (Nutzung des Dienstes), lit. f (Missbrauchsschutz).
- **Auftragsverarbeitung:** AVV mit Anthropic, Mistral, Hosting (z. B. Vercel), später Supabase (EU, Frankfurt) und Stripe.
- **Drittlandübermittlung:** Anthropic (USA) – Grundlage benennen (EU-US Data Privacy Framework bzw. Standardvertragsklauseln).
- **Art. 22 DSGVO:** Nach Einschätzung nicht einschlägig – die Übungseinschätzung entfaltet keine rechtliche Wirkung; sie wird stets als unverbindliche Spanne gekennzeichnet.
- **Betroffenenrechte:** Export und Löschung per Knopf (Einstellungen); nach Einführung von Konten zusätzlich serverseitig.
- **Hinweis an Nutzer:innen:** keine personenbezogenen Daten Dritter in Sachverhalte oder Lösungen einfügen.

## Mit P1 (Supabase) ergänzen

- Konto-Daten, Fehlerereignisse und Trainings in Supabase (EU), Row-Level-Security.
- Uploads in privatem Bucket, signierte URLs, automatische Löschung nach 30 Tagen, EXIF-Entfernung vor Ablage.
