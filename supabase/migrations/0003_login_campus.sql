-- Login (Supabase Auth + eigene Sitzungen) und Campus-Lizenzen für Hochschulen.

alter table users add column if not exists auth_id uuid unique;   -- auth.users.id
alter table users add column if not exists konto_email text unique;

-- Sitzungen: Cookie enthält ein Zufallstoken, gespeichert wird nur dessen Hash.
create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  ablauf timestamptz not null,
  erstellt_am timestamptz not null default now()
);
create index if not exists sessions_user on sessions(user_id);

create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  typ text not null default 'uni' check (typ in ('uni','fh_verwaltung','repetitorium','sonstige')),
  domains text[] not null default '{}',       -- z. B. {'uni-passau.de','stud.uni-passau.de'}
  plaetze int not null check (plaetze > 0),
  laufzeit_ende date not null,
  stripe_customer_id text,
  erstellt_am timestamptz not null default now()
);

create table if not exists org_members (
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  rolle text not null check (rolle in ('studierende','lehrende','admin')),
  beigetreten_am timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index if not exists org_members_user on org_members(user_id);

create table if not exists org_invites (
  code text primary key,
  org_id uuid not null references organizations(id) on delete cascade,
  rolle text not null check (rolle in ('studierende','lehrende')),
  max_nutzungen int not null default 1000,
  genutzt int not null default 0,
  ablauf timestamptz,
  erstellt_am timestamptz not null default now()
);

alter table cases add column if not exists org_id uuid references organizations(id) on delete cascade;
alter table solution_sketches add column if not exists erstellt_von uuid references users(id) on delete set null;

alter table sessions enable row level security;
alter table organizations enable row level security;
alter table org_members enable row level security;
alter table org_invites enable row level security;
-- Keine Client-Policies: Zugriff ausschließlich über den Server (Service-Role).
