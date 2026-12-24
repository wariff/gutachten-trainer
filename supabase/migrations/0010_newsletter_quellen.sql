-- 1) Herkunft der Besuche: nur Tagessummen je Quelle. Die Quelle der laufenden Tageskennung wird mit ihr gelöscht.
create table if not exists besuch_quellen (
  tag date not null,
  quelle text not null,
  besucher int not null default 0,
  konten int not null default 0,
  primary key (tag, quelle)
);
alter table besuch_kennungen add column if not exists quelle text not null default 'direkt';

-- Alte Fassung mit drei Parametern ersetzen; der Standardwert hält ältere Aufrufe lauffähig.
drop function if exists besuch_zaehlen(date, text, text);
create or replace function besuch_zaehlen(p_tag date, p_kennung text, p_pfad text, p_quelle text default 'direkt')
returns void language plpgsql as $$
declare neu int;
begin
  delete from besuch_kennungen where tag < p_tag;
  insert into besuch_kennungen (tag, kennung, quelle) values (p_tag, p_kennung, p_quelle) on conflict do nothing;
  get diagnostics neu = row_count;
  insert into besuch_tage (tag, besucher, aufrufe) values (p_tag, neu, 1)
    on conflict (tag) do update set besucher = besuch_tage.besucher + excluded.besucher, aufrufe = besuch_tage.aufrufe + 1;
  insert into besuch_seiten (tag, pfad, aufrufe) values (p_tag, p_pfad, 1)
    on conflict (tag, pfad) do update set aufrufe = besuch_seiten.aufrufe + 1;
  if neu > 0 then
    insert into besuch_quellen (tag, quelle, besucher) values (p_tag, p_quelle, 1)
      on conflict (tag, quelle) do update set besucher = besuch_quellen.besucher + 1;
  end if;
end;
$$;

-- Neues Konto der Quelle des heutigen Besuchs zurechnen (ohne Bezug zum Konto).
create or replace function besuch_konto(p_tag date, p_kennung text)
returns void language sql as $$
  insert into besuch_quellen (tag, quelle, konten)
    values (p_tag, coalesce((select quelle from besuch_kennungen where tag = p_tag and kennung = p_kennung), 'unbekannt'), 1)
    on conflict (tag, quelle) do update set konten = besuch_quellen.konten + 1;
$$;

-- 2) Newsletter: Nachweis der Einwilligung (wann, welcher Text, welche bestätigte Adresse).
create table if not exists newsletter (
  user_id uuid primary key references users(id) on delete cascade,
  email text not null,
  einwilligung text not null,
  eingewilligt_am timestamptz not null default now(),
  abgemeldet_am timestamptz,
  token uuid not null unique default gen_random_uuid()
);

-- Keine Client-Policies: nur der Server (service_role) liest und schreibt.
alter table besuch_quellen enable row level security;
alter table newsletter enable row level security;
revoke all on besuch_quellen, newsletter from public, anon, authenticated;
grant select, insert, update, delete on besuch_quellen, newsletter to service_role;
revoke execute on function besuch_zaehlen(date, text, text, text) from public, anon, authenticated;
revoke execute on function besuch_konto(date, text) from public, anon, authenticated;
grant execute on function besuch_zaehlen(date, text, text, text) to service_role;
grant execute on function besuch_konto(date, text) to service_role;
