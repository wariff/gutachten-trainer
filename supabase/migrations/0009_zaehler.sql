-- Allgemeine Zähler (z. B. Free-Kontingent pro Gerät und Tag, Tagesbudget aller Free-Nutzer).
-- Schlüssel enthalten keine IP-Adressen, nur verschlüsselte Tageskennungen.
create table if not exists zaehler (
  schluessel text not null,
  zeitraum text not null,
  anzahl int not null default 0,
  primary key (schluessel, zeitraum)
);

create or replace function zaehler_erhoehen(p_schluessel text, p_zeitraum text, p_menge int)
returns int language plpgsql as $$
declare n int;
begin
  delete from zaehler where zeitraum < to_char((now() at time zone 'Europe/Berlin') - interval '3 days', 'YYYY-MM-DD') and zeitraum like '____-__-__';
  insert into zaehler (schluessel, zeitraum, anzahl) values (p_schluessel, p_zeitraum, p_menge)
    on conflict (schluessel, zeitraum) do update set anzahl = greatest(0, zaehler.anzahl + excluded.anzahl)
    returning anzahl into n;
  return n;
end;
$$;

alter table zaehler enable row level security;
grant select, insert, update, delete on zaehler to service_role;
revoke execute on function zaehler_erhoehen(text, text, int) from public, anon, authenticated;
grant execute on function zaehler_erhoehen(text, text, int) to service_role;
