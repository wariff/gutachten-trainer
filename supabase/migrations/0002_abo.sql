-- Abo-Status, Stripe-Ereignisse (Idempotenz) und Nutzungskontingente.
alter table users add column if not exists abo_plan text not null default 'free' check (abo_plan in ('free','plus','examen'));
alter table users add column if not exists abo_periode_ende timestamptz;
alter table users add column if not exists email_rechnung text;

create table if not exists stripe_events (
  id text primary key,
  typ text not null,
  verarbeitet_am timestamptz not null default now()
);

create table if not exists usage_counters (
  user_id uuid not null references users(id) on delete cascade,
  monat text not null,         -- 'YYYY-MM'
  art text not null,           -- 'auswertung' | 'training' | 'ocr_seiten'
  anzahl int not null default 0,
  primary key (user_id, monat, art)
);

-- Atomares Hochzählen (vermeidet Wettläufe bei parallelen Anfragen).
create or replace function usage_erhoehen(p_user uuid, p_monat text, p_art text, p_menge int)
returns int language sql as $$
  insert into usage_counters (user_id, monat, art, anzahl) values (p_user, p_monat, p_art, p_menge)
  on conflict (user_id, monat, art) do update set anzahl = usage_counters.anzahl + excluded.anzahl
  returning anzahl;
$$;

alter table stripe_events enable row level security;
alter table usage_counters enable row level security;
drop policy if exists own_usage on usage_counters;
create policy own_usage on usage_counters for select using (user_id = auth.uid());
