# Abo mit Stripe

## Pläne

| Plan | Preis | Auswertungen/Monat | Geführte Trainings/Monat | Uploads | Handschrift-OCR | Plugin |
|---|---|---|---|---|---|---|
| Free | 0 € | 3 | 3 | – | – | – |
| Plus | 16,90 €/Monat · 169 €/Jahr | 12 | 15 | PDF, Word | – | ✓ |
| Examen | 28,90 €/Monat · 289 €/Jahr | 25 | 30 | alle | 60 Seiten | ✓ |

Definiert in `lib/plaene.ts`. Schritt-Feedback und Hinweise sind nicht kontingentiert (nur Rate-Limit pro IP). Dazu gilt je Konto eine Kostengrenze (`deckelCent`), die echte Tokenkosten zählt (`mitDeckel` in `lib/kontingent.ts`).

## Einrichtung (zuerst im Testmodus)

1. `STRIPE_SECRET_KEY=sk_test_… npm run stripe:setup` – legt Produkte, 4 Preise (`gt_plus_monat`, `gt_plus_jahr`, `gt_examen_monat`, `gt_examen_jahr`) und das Kundenportal an. Mehrfach ausführbar.
2. Stripe-Dashboard → Entwickler → Webhooks → Endpunkt hinzufügen:
   - URL: `https://<deine-domain>/api/stripe/webhook`
   - Ereignisse: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Signaturgeheimnis (`whsec_…`) als `STRIPE_WEBHOOK_SECRET` bei Vercel eintragen.
3. Bei Vercel: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`, dazu **Supabase** (ohne Datenbank startet der Bezahlvorgang auf Vercel nicht).
4. Testen mit Karte `4242 4242 4242 4242`, beliebiges Datum in der Zukunft, beliebige Prüfziffer. Automatischer Test: `tests/e2e/stripe.mjs`.

## Live gehen – Checkliste

- [ ] Nebentätigkeit genehmigt, Gewerbe angemeldet
- [ ] Stripe-Konto aktiviert (Unternehmensdaten, IBAN, Steuer; bei Kleinunternehmerregelung keine USt ausweisen)
- [ ] Impressum, AGB (Laufzeit, Kündigung, Widerrufsbelehrung für digitale Inhalte), Datenschutzerklärung (Stripe als Empfänger)
- [ ] Supabase live, Migrationen 0001 + 0002 ausgeführt
- [ ] `npm run stripe:setup` mit `sk_live_…`, Live-Webhook angelegt
- [ ] Ein echter Kauf mit eigener Karte, danach im Portal gekündigt und erstattet

## Konto-Bindung

Ein Abo kann nur mit Konto (Login per E-Mail-Link, `docs/login.md`) gekauft werden; der Checkout übernimmt die Konto-E-Mail. Damit ist das Abo auf jedem Gerät nach dem Login verfügbar. Der Zugangsschlüssel (`gt_…`) bleibt für das Claude-Plugin.
