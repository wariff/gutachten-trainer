# Login (E-Mail-Link)

Ohne Passwort: Nutzer:innen bekommen einen Link per E-Mail. Der bisherige anonyme Lernstand auf dem Gerät wird beim ersten Login ins Konto übernommen; gibt es das Konto schon, wechselt die Sitzung dorthin. Nach jedem Login wird ein neues Sitzungs-Token ausgegeben (Cookie `gt_sitzung`, in der Datenbank nur als Hash).

## Einrichtung mit Supabase Auth

1. Supabase → Authentication → Providers → **Email** aktiv, „Confirm email“ an.
2. Authentication → URL Configuration: **Site URL** = deine App-URL, unter Redirect URLs `https://<deine-domain>/auth/bestaetigen*` eintragen.
3. Authentication → Email Templates → **Magic Link** (und „Confirm signup“) – Link ersetzen durch:

   ```html
   <a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Jetzt anmelden</a>
   ```

4. Für echten Versand: Authentication → SMTP Settings (z. B. Brevo, Postmark oder Resend, Absender mit eigener Domain). Der eingebaute Supabase-Versand ist stark begrenzt.
5. Bei Vercel: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## Entwicklungsmodus

Ohne `SUPABASE_ANON_KEY` und außerhalb der Produktion (oder mit `AUTH_DEV_LINKS=1`) wird der Link nicht verschickt, sondern direkt angezeigt. **In Produktion nie `AUTH_DEV_LINKS=1` setzen** – sonst kann sich jede:r als beliebige E-Mail anmelden.

## Was ein Konto voraussetzt

- Abo kaufen (das Abo hängt am Konto, nicht am Gerät)
- Campus-Beitritt per Code; automatischer Beitritt über die Hochschul-Mail-Domain beim Login
