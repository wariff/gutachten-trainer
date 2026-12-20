# Login (E-Mail-Link)

Ohne Passwort: Nutzer:innen bekommen einen Link per E-Mail. Der bisherige anonyme Lernstand auf dem Gerät wird beim ersten Login ins Konto übernommen; gibt es das Konto schon, wechselt die Sitzung dorthin. Nach jedem Login wird ein neues Sitzungs-Token ausgegeben (Cookie `gt_sitzung`, in der Datenbank nur als Hash).

## Einrichtung mit Supabase Auth (Stand: eingerichtet)

Bereits per Management API gesetzt: Site URL, erlaubte Rücksprung-Adressen (`https://*-law-ai3.vercel.app/**`, `https://gutachten-trainer.vercel.app/**`, `http://localhost:3000/**`), Link-Gültigkeit 15 Minuten.

Der Login funktioniert mit **beiden** Mail-Varianten:
- **Standard-Mail von Supabase** (jetzt aktiv): Der Link führt über Supabase zu `/auth/bestaetigen#access_token=…`; die Seite schickt das Token an `/api/auth/fragment`, das es über die öffentlichen Signaturschlüssel (JWKS) des Projekts prüft.
- **Eigene Vorlage** (nach Einrichtung eines Mail-Dienstes): Link mit `token_hash`, siehe unten.

### Für den Live-Betrieb: eigener Mail-Dienst (SMTP)

Der eingebaute Versand von Supabase schafft nur **2 Mails pro Stunde** – für den Start mit echten Nutzer:innen zu wenig. Einen Anbieter wählen (z. B. Brevo, Postmark, Resend), Absenderdomain verifizieren, dann in Supabase → Authentication → SMTP Settings eintragen. Danach kann die deutsche Vorlage gesetzt werden:

```html
<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Jetzt anmelden</a>
```

Wenn du die eigene Domain hast, die Site URL in Supabase auf die Produktionsadresse ändern.

## Entwicklungsmodus

Ohne `SUPABASE_ANON_KEY` und außerhalb der Produktion (oder mit `AUTH_DEV_LINKS=1`) wird der Link nicht verschickt, sondern direkt angezeigt. **In Produktion nie `AUTH_DEV_LINKS=1` setzen** – sonst kann sich jede:r als beliebige E-Mail anmelden.

## Was ein Konto voraussetzt

- Abo kaufen (das Abo hängt am Konto, nicht am Gerät)
- Campus-Beitritt per Code; automatischer Beitritt über die Hochschul-Mail-Domain beim Login
