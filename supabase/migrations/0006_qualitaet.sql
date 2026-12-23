-- Qualitätsprotokoll: jede automatische Prüfung (Normen-Check, Kritiker), die etwas beanstandet hat.
create table if not exists qualitaet_protokoll (
  id uuid primary key default gen_random_uuid(),
  erstellt_am timestamptz not null default now(),
  agent text not null,          -- z. B. experte:strafrecht, diagnose, tutor, repetitor
  pruefung text not null,       -- normen | kritiker | diagnose_kritik | rep_kritik
  bezug text,                   -- Fall-, Abgabe- oder Sitzungs-ID
  befunde jsonb not null default '[]'::jsonb,
  korrigiert boolean not null default false,  -- Agent hat überarbeitet
  entfernt boolean not null default false     -- Code hat Restfehler herausgefiltert
);
create index if not exists qualitaet_protokoll_zeit on qualitaet_protokoll(erstellt_am desc);
alter table qualitaet_protokoll enable row level security;
-- Keine Client-Policies: nur der Server (service_role) liest und schreibt.
grant select, insert on qualitaet_protokoll to service_role;
