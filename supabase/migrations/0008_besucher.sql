-- Besucherzähler ohne Cookies: Tagessummen, dazu Tageskennungen nur für den laufenden Tag.
create table if not exists besuch_tage (
  tag date primary key,
  besucher int not null default 0,
  aufrufe int not null default 0
);
create table if not exists besuch_seiten (
  tag date not null,
  pfad text not null,
  aufrufe int not null default 0,
  primary key (tag, pfad)
);
create table if not exists besuch_kennungen (
  tag date not null,
  kennung text not null,
  primary key (tag, kennung)
);

-- Zählt atomar einen Aufruf und löscht Kennungen früherer Tage.
create or replace function besuch_zaehlen(p_tag date, p_kennung text, p_pfad text)
returns void language plpgsql as $$
declare neu int;
begin
  delete from besuch_kennungen where tag < p_tag;
  insert into besuch_kennungen (tag, kennung) values (p_tag, p_kennung) on conflict do nothing;
  get diagnostics neu = row_count;
  insert into besuch_tage (tag, besucher, aufrufe) values (p_tag, neu, 1)
    on conflict (tag) do update set besucher = besuch_tage.besucher + excluded.besucher, aufrufe = besuch_tage.aufrufe + 1;
  insert into besuch_seiten (tag, pfad, aufrufe) values (p_tag, p_pfad, 1)
    on conflict (tag, pfad) do update set aufrufe = besuch_seiten.aufrufe + 1;
end;
$$;

-- Keine Client-Policies: nur der Server (service_role) liest und schreibt.
alter table besuch_tage enable row level security;
alter table besuch_seiten enable row level security;
alter table besuch_kennungen enable row level security;
grant select, insert, update, delete on besuch_tage, besuch_seiten, besuch_kennungen to service_role;
revoke execute on function besuch_zaehlen(date, text, text) from public, anon, authenticated;
grant execute on function besuch_zaehlen(date, text, text) to service_role;
