# Supabase: Datenbank-Änderungen

Supabase ist mit diesem GitHub-Repo verbunden. Änderungen am Datenbankschema liegen als Dateien in `supabase/migrations/` und werden in Dateinamen-Reihenfolge eingespielt.

## Ablauf

1. Neue Migration als nächste Nummer anlegen, z. B. `supabase/migrations/0006_<thema>.sql`.
2. Jede Migration muss **wiederholbar** sein (`create table if not exists`, `add column if not exists`, `drop policy if exists` vor `create policy`, `create or replace function`, `on conflict`). Grund: Die Migrationen 0001–0004 wurden zunächst von Hand im SQL-Editor ausgeführt; Supabase spielt sie bei der ersten automatischen Übernahme erneut ein.
3. Rechte für neue Tabellen: `grant all on <tabelle> to service_role;` (neue Projekte geben Tabellen nicht automatisch frei).
4. Einspielen – zwei gleichwertige Wege, die dieselbe Buchführung nutzen (`supabase_migrations.schema_migrations`):
   - **Sofort:** `SUPABASE_ACCESS_TOKEN=sbp_… SUPABASE_PROJECT_REF=mtvacdlmbaofqpkspova npm run db:migrate` (Status ohne Änderung: `-- --status`). Jede Migration läuft samt Buchung in einer Transaktion.
   - **Automatisch:** Über die GitHub-Integration beim Zusammenführen in `main` (falls in deinem Supabase-Tarif verfügbar).

## Startdaten

`supabase/seed.sql` (Fälle, Skizzen, Konzepte) erzeugt `npm run seed:sql`. Sie ist **keine** Migration; nach Änderungen an der Fallbibliothek einmal im SQL-Editor ausführen. `supabase/setup.sql` enthält alles in einer Datei für eine frische Datenbank.
