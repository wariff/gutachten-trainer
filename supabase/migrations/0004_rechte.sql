-- Rechte für die Data API (neue Supabase-Projekte geben Tabellen nicht mehr automatisch frei).
-- Der Server nutzt service_role; Browser-Rollen sehen nur, was die RLS-Policies erlauben.
grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- Öffentlich lesbar (Policies schränken weiter ein): Bibliotheksfälle, Konzepte, Normen.
grant select on cases, concepts, norms to anon, authenticated;
-- Eigene Daten für angemeldete Nutzer:innen (Policies: user_id = auth.uid()).
grant select on submissions, learner_concepts, learner_patterns, usage_counters to authenticated;
