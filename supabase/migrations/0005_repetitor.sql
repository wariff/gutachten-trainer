-- Repetitor: Fallbesprechungen im Dialog (Zustand als JSON, Server-Zugriff über service_role).
create table if not exists rep_sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  case_id text not null references cases(id) on delete cascade,
  niveau text not null check (niveau in ('grundlagen','fortgeschritten','examen')),
  zustand jsonb not null,
  abgeschlossen boolean not null default false,
  erstellt_am timestamptz not null default now(),
  aktualisiert_am timestamptz not null default now()
);
create index if not exists rep_sessions_user_case on rep_sessions(user_id, case_id);
alter table rep_sessions enable row level security;
grant all on rep_sessions to service_role;
