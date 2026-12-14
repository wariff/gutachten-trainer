-- Gutachten-Trainer: Datenmodell für das Multi-Agenten-System (Supabase, Region EU).
-- Alle Tabellen mit Row-Level-Security. Der Server greift mit dem Service-Role-Key zu;
-- Browser-Clients erhalten nur Lesezugriff auf eigene Lernerdaten.

create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  abo_status text not null default 'free' check (abo_status in ('free','plus','examen','campus','gekuendigt')),
  stripe_customer_id text unique,
  api_key_hash text unique,
  erstellt_am timestamptz not null default now()
);

create table if not exists cases (
  id text primary key,
  titel text not null,
  rechtsgebiet text not null check (rechtsgebiet in ('zivil','straf','oeffentlich')),
  rechtsgebiet_detail text,
  schwierigkeit text not null default 'anfaenger' check (schwierigkeit in ('anfaenger','fortgeschritten','examen','referendariat')),
  sachverhalt text not null,
  fallfrage text not null,
  tags text[] not null default '{}',
  konzepte text[] not null default '{}',
  owner_id uuid references users(id) on delete cascade,  -- null = Bibliothek
  is_public boolean not null default true,
  erstellt_am timestamptz not null default now()
);

-- Juristisch geprüfte Lösungsskizzen: verlassen nie den Server.
create table if not exists solution_sketches (
  case_id text primary key references cases(id) on delete cascade,
  gliederung jsonb not null,
  schwerpunkte text[] not null default '{}',
  geprueft_von text,          -- Pflicht vor Freigabe (Person mit 1. Staatsexamen)
  geprueft_am timestamptz
);

create table if not exists model_solutions (
  id uuid primary key default gen_random_uuid(),
  case_id text not null references cases(id) on delete cascade,
  inhalt jsonb not null,
  kritiker_freigabe boolean not null default false,
  kritiker_runden int not null default 0,
  kritiker_maengel jsonb not null default '[]',
  version int not null default 1,
  modell text,
  erstellt_am timestamptz not null default now(),
  unique (case_id, version)
);

create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  case_id text not null references cases(id) on delete cascade,
  gliederung text not null,
  text text not null,
  ocr_quelle text,
  erstellt_am timestamptz not null default now()
);
create index if not exists submissions_user_case on submissions(user_id, case_id);

create table if not exists diagnoses (
  submission_id uuid primary key references submissions(id) on delete cascade,
  fehler jsonb not null,               -- [{typ, ursache, fundstelle, schwere, konzept, fehler_id}]
  richtig jsonb not null default '[]', -- korrekt angewandte Konzepte
  rohpunkte jsonb not null,
  punkte_schaetzung int not null,
  punkte_min int not null,
  punkte_max int not null,
  tutor_feedback jsonb,
  modell text,
  erstellt_am timestamptz not null default now()
);

create table if not exists concepts (
  id text primary key,
  rechtsgebiet text not null,
  name text not null,
  definition text not null,
  merksatz text not null
);

create table if not exists learner_concepts (
  user_id uuid not null references users(id) on delete cascade,
  concept_id text not null references concepts(id) on delete cascade,
  beherrschung real not null default 0.3 check (beherrschung between 0 and 1),
  letzte_pruefung timestamptz,
  fehleranzahl int not null default 0,
  notiz text,
  primary key (user_id, concept_id)
);

create table if not exists learner_patterns (
  user_id uuid not null references users(id) on delete cascade,
  fehlertyp text not null,
  haeufigkeit int not null default 0,
  letzte_beobachtung timestamptz,
  primary key (user_id, fehlertyp)
);

create table if not exists norms (
  gesetz text not null,        -- z. B. 'BGB'
  paragraph text not null,     -- z. B. '433' oder 'Art. 8'
  absatz text not null default '',
  titel text,
  text text not null,
  stand text,
  primary key (gesetz, paragraph, absatz)
);

create table if not exists llm_nutzung (
  id bigserial primary key,
  user_id uuid references users(id) on delete set null,
  route text not null,
  modell text not null,
  input_tokens int not null,
  output_tokens int not null,
  kosten_cent numeric not null,
  erstellt_am timestamptz not null default now()
);

-- Row-Level-Security: standardmäßig alles gesperrt, Server nutzt Service-Role (umgeht RLS).
alter table users enable row level security;
alter table cases enable row level security;
alter table solution_sketches enable row level security;
alter table model_solutions enable row level security;
alter table submissions enable row level security;
alter table diagnoses enable row level security;
alter table concepts enable row level security;
alter table learner_concepts enable row level security;
alter table learner_patterns enable row level security;
alter table norms enable row level security;
alter table llm_nutzung enable row level security;

-- Öffentlich lesbar: Bibliotheksfälle (ohne Skizzen), Konzepte, Normen.
drop policy if exists cases_public_read on cases;
create policy cases_public_read on cases for select using (is_public and owner_id is null);
drop policy if exists concepts_read on concepts;
create policy concepts_read on concepts for select using (true);
drop policy if exists norms_read on norms;
create policy norms_read on norms for select using (true);
-- Eigene Daten (sobald Supabase Auth genutzt wird; auth.uid() = users.id).
drop policy if exists own_submissions on submissions;
create policy own_submissions on submissions for select using (user_id = auth.uid());
drop policy if exists own_learner_concepts on learner_concepts;
create policy own_learner_concepts on learner_concepts for select using (user_id = auth.uid());
drop policy if exists own_learner_patterns on learner_patterns;
create policy own_learner_patterns on learner_patterns for select using (user_id = auth.uid());
-- solution_sketches und model_solutions: keine Policy → für Clients unsichtbar.
