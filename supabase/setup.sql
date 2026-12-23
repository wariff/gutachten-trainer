-- Gutachten-Trainer: komplettes Datenbank-Setup (Migrationen 0001–0005 + Startdaten).
-- In Supabase: SQL Editor → New query → alles einfügen → Run. Mehrfach ausführbar.

-- ===== supabase/migrations/0001_multi_agenten.sql =====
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

-- ===== supabase/migrations/0002_abo.sql =====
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

-- ===== supabase/migrations/0003_login_campus.sql =====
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

-- ===== supabase/seed.sql =====
-- Automatisch erzeugt mit npm run seed:sql – nicht von Hand bearbeiten.
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gutachtenstil', 'methodik', 'Gutachtenstil', 'Prüfungsreihenfolge Obersatz – Definition – Subsumtion – Ergebnis; das Ergebnis steht am Ende.', 'Problem = Gutachten, Selbstverständliches = ein Satz.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('willenserklaerung', 'zivil', 'Willenserklärung', 'Äußerung eines auf die Herbeiführung einer Rechtsfolge gerichteten Willens.', 'Objektiv: Erklärungsbewusstsein von außen erkennbar; subjektiv: Handlungswille, Erklärungsbewusstsein, Geschäftswille.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('rechtsbindungswille', 'zivil', 'Rechtsbindungswille', 'Wille, sich rechtlich zu binden; maßgeblich ist die Auslegung aus Sicht eines objektiven Empfängers (§§ 133, 157 BGB).', 'Gefälligkeit oder Vertrag? Frag: Wie durfte der Empfänger das verstehen?') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('angebot_annahme', 'zivil', 'Angebot und Annahme', 'Vertrag durch zwei übereinstimmende, mit Bezug aufeinander abgegebene Willenserklärungen (§§ 145 ff. BGB).', 'Angebot muss so bestimmt sein, dass ein bloßes „Ja“ genügt.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('beschraenkte_geschaeftsfaehigkeit', 'zivil', 'Beschränkte Geschäftsfähigkeit', 'Minderjährige ab 7 Jahren (§ 106 BGB) brauchen für nicht lediglich rechtlich vorteilhafte Geschäfte die Einwilligung des gesetzlichen Vertreters (§ 107 BGB).', 'Rechtlich vorteilhaft schaut nur auf Rechtsfolgen, nie auf den wirtschaftlichen Vorteil.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('taschengeldparagraph', 'zivil', 'Taschengeldparagraph (§ 110 BGB)', 'Vertrag des Minderjährigen gilt als von Anfang an wirksam, wenn er die Leistung mit Mitteln bewirkt, die ihm zu diesem Zweck oder zur freien Verfügung überlassen wurden.', '§ 110 wirkt erst mit vollständiger Bewirkung – Ratenkauf fällt raus.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('rechtsgutsverletzung', 'zivil', 'Rechtsgutsverletzung (§ 823 I BGB)', 'Verletzung eines der in § 823 I BGB genannten Rechtsgüter oder eines sonstigen absoluten Rechts.', 'Erst das Rechtsgut, dann die Handlung, dann die Kausalität.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('haftungsbegruendende_kausalitaet', 'zivil', 'Haftungsbegründende Kausalität', 'Ursächlicher Zusammenhang zwischen Verletzungshandlung und Rechtsgutsverletzung (Äquivalenz, Adäquanz, Schutzzweck).', 'Handlung → Verletzung (begründend); Verletzung → Schaden (ausfüllend).') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('fahrlaessigkeit', 'zivil', 'Fahrlässigkeit (§ 276 II BGB)', 'Außerachtlassen der im Verkehr erforderlichen Sorgfalt.', 'Objektiver Maßstab: Was hätte ein sorgfältiger Mensch in dieser Lage getan?') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('fremdheit', 'straf', 'Fremdheit', 'Eine Sache ist fremd, wenn sie zumindest auch im Eigentum eines anderen steht und nicht herrenlos ist.', 'Fremd richtet sich allein nach dem Zivilrecht.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('wegnahme', 'straf', 'Wegnahme', 'Bruch fremden und Begründung neuen, nicht notwendig tätereigenen Gewahrsams.', 'Erst Gewahrsam prüfen, dann Bruch, dann neuer Gewahrsam.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gewahrsam', 'straf', 'Gewahrsam', 'Tatsächliche Sachherrschaft, getragen von einem Herrschaftswillen, nach der Verkehrsauffassung.', 'Kurz weg heißt nicht Gewahrsam weg – gelockerter Gewahrsam reicht.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('zueignungsabsicht', 'straf', 'Zueignungsabsicht', 'Absicht zumindest vorübergehender Aneignung und Vorsatz dauerhafter Enteignung.', 'Aneignung: Absicht; Enteignung: Vorsatz genügt.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('koerperliche_misshandlung', 'straf', 'Körperliche Misshandlung', 'Üble, unangemessene Behandlung, die das körperliche Wohlbefinden oder die körperliche Unversehrtheit nicht nur unerheblich beeinträchtigt.', 'Misshandlung oder Gesundheitsschädigung – beide Varianten sauber trennen.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('notwehr', 'straf', 'Notwehr (§ 32 StGB)', 'Verteidigung, die erforderlich ist, um einen gegenwärtigen rechtswidrigen Angriff von sich oder einem anderen abzuwenden.', 'Lage – Handlung (erforderlich, geboten) – Verteidigungswille. Keine Güterabwägung.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('versammlung_schutzbereich', 'oeffentlich', 'Schutzbereich Versammlungsfreiheit', 'Örtliche Zusammenkunft mehrerer Personen zur gemeinschaftlichen, auf die Teilhabe an der öffentlichen Meinungsbildung gerichteten Erörterung oder Kundgebung.', 'Friedlich und ohne Waffen – sonst kein Schutz durch Art. 8 GG.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('grundrechtseingriff', 'oeffentlich', 'Grundrechtseingriff', 'Jedes staatliche Handeln, das dem Einzelnen ein grundrechtlich geschütztes Verhalten ganz oder teilweise unmöglich macht (moderner Eingriffsbegriff).', 'Klassisch: final, unmittelbar, rechtsförmig, mit Befehl. Modern: jede Beeinträchtigung.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('verhaeltnismaessigkeit', 'oeffentlich', 'Verhältnismäßigkeit', 'Legitimer Zweck, Geeignetheit, Erforderlichkeit und Angemessenheit der Maßnahme.', 'Nie nur behaupten – jede Stufe mit Sachverhaltsbezug.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('verwaltungsakt', 'oeffentlich', 'Verwaltungsakt (§ 35 S. 1 VwVfG)', 'Hoheitliche Maßnahme einer Behörde zur Regelung eines Einzelfalls auf dem Gebiet des öffentlichen Rechts mit unmittelbarer Rechtswirkung nach außen.', 'Regelung + Einzelfall + Außenwirkung sind die Knackpunkte.') on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-kaufvertrag-fahrrad', 'Das Fahrrad', 'zivil', 'Zivilrecht – BGB AT', 'anfaenger', 'A bietet B per WhatsApp sein gebrauchtes Fahrrad für 300 € an. B antwortet: „Abgemacht, ich hole es morgen.“ Am nächsten Tag will A das Rad nicht mehr hergeben, weil C ihm 400 € geboten hat.', 'Kann B von A die Übereignung und Übergabe des Fahrrads verlangen?', array['willenserklaerung','rechtsbindungswille','angebot_annahme','gutachtenstil']::text[]) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-kaufvertrag-fahrrad', to_jsonb('Anspruch B gegen A aus § 433 I 1 BGB.
1. Wirksamer Kaufvertrag: zwei übereinstimmende Willenserklärungen (Angebot, Annahme).
 a) Angebot des A: WhatsApp-Nachricht; Rechtsbindungswille (+), essentialia negotii (Kaufsache, Preis, Parteien) bestimmt. Zugang unter Abwesenden § 130 I 1 BGB (+).
 b) Annahme des B: „Abgemacht“ = vorbehaltlose Zustimmung; Zugang (+).
2. Keine rechtshindernden Einwendungen (Formfreiheit; kein Widerruf, § 130 I 2 BGB greift nicht, da Widerruf nicht vor/gleichzeitig zugegangen).
3. Späteres besseres Angebot des C unbeachtlich (pacta sunt servanda).
Ergebnis: Anspruch (+).
Typische Fehler: Urteilsstil, Prüfung ohne Anspruchsgrundlage, fehlende Definition der Willenserklärung, § 145 BGB/Bindung übersehen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-diebstahl-handy', 'Das Handy in der Mensa', 'straf', 'Strafrecht – BT', 'anfaenger', 'T sieht in der Mensa ein unbeaufsichtigtes Smartphone auf dem Nachbartisch liegen. Die Eigentümerin O ist kurz zur Essensausgabe gegangen. T steckt das Handy ein, um es zu behalten, und verlässt die Mensa.', 'Strafbarkeit des T nach § 242 I StGB?', array['fremdheit','wegnahme','gewahrsam','zueignungsabsicht']::text[]) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-diebstahl-handy', to_jsonb('§ 242 I StGB
I. Tatbestand
1. Objektiv: fremde bewegliche Sache (+). Wegnahme = Bruch fremden und Begründung neuen, nicht notwendig tätereigenen Gewahrsams.
 - Gewahrsam O: tatsächliche Sachherrschaft getragen von Herrschaftswillen nach Verkehrsauffassung; kurzzeitige Abwesenheit, räumliche Nähe → gelockerter Gewahrsam (+).
 - Bruch: ohne Willen der O (+). Neuer Gewahrsam: Einstecken (Gewahrsamsenklave) (+).
2. Subjektiv: Vorsatz (+); Zueignungsabsicht: Aneignungsabsicht (dolus directus 1. Grades) + Enteignungsvorsatz (dauerhaft) (+); Rechtswidrigkeit der erstrebten Zueignung und Vorsatz diesbzgl. (+).
II. Rechtswidrigkeit, III. Schuld (+).
Ergebnis: Strafbar gem. § 242 I StGB. (§ 246 subsidiär.)
Typische Fehler: Fundsache/§ 246 vorschnell, Gewahrsamslockerung nicht erörtert, Gewahrsamsenklave nicht erwähnt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-versammlung', 'Die spontane Demo', 'oeffentlich', 'Öffentliches Recht – Grundrechte', 'fortgeschritten', 'Studierende versammeln sich spontan vor dem Rathaus, um gegen eine kurzfristig beschlossene Gebührenerhöhung zu protestieren. Eine Anmeldung erfolgte nicht. Die Polizei löst die friedliche Versammlung allein wegen der fehlenden Anmeldung auf.', 'Ist die Versammlungsfreiheit (Art. 8 I GG) der Studierenden verletzt?', array['versammlung_schutzbereich','grundrechtseingriff','verhaeltnismaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-versammlung', to_jsonb('Art. 8 I GG
1. Schutzbereich: Versammlung = Zusammenkunft mehrerer Personen zur gemeinsamen, auf öffentliche Meinungsbildung gerichteten Erörterung/Kundgebung; friedlich, ohne Waffen (+). Persönlich: Deutsche (+).
2. Eingriff: Auflösung = klassischer Eingriff (+).
3. Rechtfertigung: Art. 8 II GG Gesetzesvorbehalt für Versammlungen unter freiem Himmel; VersG/Landesversammlungsgesetz – Auflösung bei fehlender Anmeldung.
 - Verfassungskonforme Auslegung: Spontanversammlungen von Anmeldepflicht befreit (BVerfGE 69, 315 – Brokdorf); bloßes Fehlen der Anmeldung rechtfertigt Auflösung nicht.
 - Verhältnismäßigkeit (-).
Ergebnis: Verletzung (+).
Typische Fehler: Brokdorf/Spontanversammlung übersehen, Verhältnismäßigkeit nur behauptet, Schutzbereich ohne Definition.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-minderjaehriger-handy', 'Der Taschengeld-Kauf', 'zivil', 'Zivilrecht – BGB AT', 'fortgeschritten', 'Der 16-jährige M kauft ohne Wissen seiner Eltern im Elektronikmarkt des V ein Smartphone für 600 € und bezahlt es mit Geld, das er über ein Jahr aus seinem Taschengeld angespart hat. Als die Eltern davon erfahren, sind sie empört und verlangen von V die Rückzahlung des Kaufpreises.', 'Ist zwischen M und V ein wirksamer Kaufvertrag zustande gekommen?', array['beschraenkte_geschaeftsfaehigkeit','taschengeldparagraph','angebot_annahme']::text[]) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-minderjaehriger-handy', to_jsonb('Wirksamer Kaufvertrag § 433 BGB?
1. Einigung: Angebot/Annahme (+).
2. Wirksamkeit: M beschränkt geschäftsfähig, §§ 2, 106 BGB.
 a) Lediglich rechtlich vorteilhaft, § 107 BGB (-): Kaufpreispflicht.
 b) Einwilligung der Eltern ausdrücklich (-).
 c) § 110 BGB „Taschengeldparagraph“: Leistung mit Mitteln, die zu diesem Zweck oder zur freien Verfügung überlassen wurden; Vertrag erst mit vollständiger Bewirkung wirksam. Taschengeld = zur freien Verfügung; auch angespartes Taschengeld grds. erfasst. Aber: Auslegung des Überlassungszwecks – bei ungewöhnlich hohen Anschaffungen fraglich, ob die Eltern dies gedeckt hätten (vertretbar beide Ergebnisse, Argumentation entscheidend).
 d) Genehmigung § 108 I BGB: Eltern verweigern → endgültig unwirksam, sofern nicht § 110.
Ergebnis: je nach Argumentation zu § 110 BGB vertretbar.
Typische Fehler: § 110 als Einwilligungsfall nicht verstanden, § 107 übersprungen, Abstraktionsprinzip (Übereignung des Geldes) vermischt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-deliktsrecht-fussball', 'Der Fußball und die Scheibe', 'zivil', 'Zivilrecht – Deliktsrecht', 'anfaenger', 'Der 25-jährige S kickt auf einer Wiese direkt neben dem Wohnhaus der E einen Fußball mit voller Wucht in Richtung eines improvisierten Tores. Er verfehlt das Tor deutlich, der Ball zertrümmert die Fensterscheibe der E. Die Reparatur kostet 450 €.', 'Hat E gegen S einen Anspruch auf Zahlung von 450 € aus § 823 I BGB?', array['rechtsgutsverletzung','haftungsbegruendende_kausalitaet','fahrlaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-deliktsrecht-fussball', to_jsonb('§ 823 I BGB
1. Rechtsgutsverletzung: Eigentum der E (Substanzverletzung Scheibe) (+).
2. Handlung: Schuss = menschliches, willensgesteuertes Verhalten (+).
3. Haftungsbegründende Kausalität: Äquivalenz (conditio sine qua non) + Adäquanz (+); ggf. Schutzzweck.
4. Rechtswidrigkeit: indiziert durch Rechtsgutsverletzung (Lehre vom Erfolgsunrecht) (+).
5. Verschulden: § 276 II BGB Fahrlässigkeit = Außerachtlassen der im Verkehr erforderlichen Sorgfalt; scharfer Schuss nahe Wohnhaus vorhersehbar und vermeidbar (+). Deliktsfähigkeit § 828 (+).
6. Schaden: § 249 II 1 BGB Geldbetrag statt Herstellung (450 €); haftungsausfüllende Kausalität (+).
Ergebnis: Anspruch (+).
Typische Fehler: Prüfungsreihenfolge, Fahrlässigkeit nur behauptet, § 249 II nicht genannt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-koerperverletzung-notwehr', 'Die Ohrfeige im Club', 'straf', 'Strafrecht – AT', 'fortgeschritten', 'Im Club wird A von dem deutlich kräftigeren B ohne Grund am Kragen gepackt und gegen die Wand gedrückt. B holt erkennbar zum Faustschlag aus. A stößt B mit beiden Händen kräftig weg, B stürzt und erleidet eine Platzwunde am Hinterkopf.', 'Hat sich A nach § 223 I StGB strafbar gemacht?', array['koerperliche_misshandlung','notwehr']::text[]) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-koerperverletzung-notwehr', to_jsonb('§ 223 I StGB
I. Tatbestand: körperliche Misshandlung (üble, unangemessene Behandlung, die Wohlbefinden/körperliche Unversehrtheit nicht nur unerheblich beeinträchtigt) (+); Gesundheitsschädigung (Hervorrufen/Steigern eines pathologischen Zustands) Platzwunde (+). Kausalität, objektive Zurechnung (+). Vorsatz: dolus eventualis bzgl. Sturz/Verletzung (+).
II. Rechtswidrigkeit: Notwehr § 32 StGB
 1. Notwehrlage: gegenwärtiger rechtswidriger Angriff auf Körper/Freiheit des A (+).
 2. Notwehrhandlung: erforderlich = geeignet + relativ mildestes Mittel; Wegstoßen gegen kräftigeren Angreifer (+); Gebotenheit: keine Einschränkungen (keine Provokation, kein krasses Missverhältnis) (+).
 3. Verteidigungswille (+).
Ergebnis: gerechtfertigt, nicht strafbar.
Typische Fehler: Notwehr im Tatbestand, Erforderlichkeit mit Verhältnismäßigkeit verwechselt, Vorsatz bzgl. Verletzung übersehen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-verwaltungsakt-gaststaette', 'Die Sperrstunde', 'oeffentlich', 'Öffentliches Recht – Verwaltungsrecht AT', 'anfaenger', 'Die zuständige Behörde ordnet gegenüber Wirt W per Bescheid an, dass seine Gaststätte wegen wiederholter Lärmbeschwerden ab sofort um 23 Uhr schließen muss. W möchte wissen, wie er sich wehren kann und ob er überhaupt durch einen Verwaltungsakt betroffen ist.', 'Handelt es sich bei der Anordnung um einen Verwaltungsakt im Sinne von § 35 S. 1 VwVfG?', array['verwaltungsakt']::text[]) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-verwaltungsakt-gaststaette', to_jsonb('§ 35 S. 1 VwVfG – Merkmale:
1. Hoheitliche Maßnahme: einseitig, öffentlich-rechtlich (Gaststätten-/Immissionsschutzrecht) (+).
2. Behörde i.S.d. § 1 IV VwVfG (+).
3. Auf dem Gebiet des öffentlichen Rechts (+).
4. Regelung: auf Setzung einer Rechtsfolge gerichtet (Gebot zur Schließung um 23 Uhr) (+).
5. Einzelfall: konkret-individuell (W, seine Gaststätte) (+).
6. Außenwirkung: Rechtsfolge gegenüber W als außerhalb der Verwaltung stehendem Bürger (+).
Ergebnis: VA (+) → Rechtsschutz: Widerspruch/Anfechtungsklage (§ 42 I Alt. 1 VwGO), ggf. Eilrechtsschutz § 80 V VwGO.
Typische Fehler: Merkmale nur aufgezählt ohne Definition, Regelung vs. bloßer Hinweis nicht abgegrenzt, Allgemeinverfügung (§ 35 S. 2) unnötig breit.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;

-- ===== supabase/migrations/0004_rechte.sql =====
-- Rechte für die Data API (neue Supabase-Projekte geben Tabellen nicht mehr automatisch frei).
-- Der Server nutzt service_role; Browser-Rollen sehen nur, was die RLS-Policies erlauben.
grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- Öffentlich lesbar (Policies schränken weiter ein): Bibliotheksfälle, Konzepte, Normen.
grant select on cases, concepts, norms to anon, authenticated;
-- Eigene Daten für angemeldete Nutzer:innen (Policies: user_id = auth.uid()).
grant select on submissions, learner_concepts, learner_patterns, usage_counters to authenticated;

-- ===== supabase/migrations/0005_repetitor.sql =====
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

