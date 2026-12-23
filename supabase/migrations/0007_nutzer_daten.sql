-- Lernstand pro Konto (Entwürfe, Fehlerprofil, Verlauf, Trainingsstände …) – geräteübergreifend.
create table if not exists nutzer_daten (
  user_id uuid not null references users(id) on delete cascade,
  schluessel text not null,
  wert jsonb not null,
  aktualisiert_am timestamptz not null default now(),
  primary key (user_id, schluessel)
);
alter table nutzer_daten enable row level security;
-- Keine Client-Policies: nur der Server (service_role) liest und schreibt.
grant select, insert, update, delete on nutzer_daten to service_role;
