-- Widerrufe (§ 356a BGB) und Kündigungen (§ 312k BGB) aus den Formularen auf der Website.
create table if not exists erklaerungen (
  id uuid primary key default gen_random_uuid(),
  art text not null check (art in ('widerruf', 'kuendigung')),
  name text not null,
  email text not null,
  vertrag text not null,
  angaben text not null default '',
  eingang timestamptz not null default now()
);
alter table erklaerungen enable row level security;
grant select, insert, update, delete on erklaerungen to service_role;
