-- Warteliste bis zum Start. Nachweis der Einwilligung: Zeitpunkt, Wortlaut und Bestätigung per Mail. Abmelden löscht die Zeile.
create table if not exists warteliste (
  token uuid primary key default gen_random_uuid(),
  email text not null unique,
  einwilligung text not null,
  eingetragen_am timestamptz not null default now(),
  bestaetigt_am timestamptz
);
alter table warteliste enable row level security;
revoke all on warteliste from public, anon, authenticated;
grant select, insert, update, delete on warteliste to service_role;
