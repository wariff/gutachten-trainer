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
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gutachtenstil', 'methodik', 'Gutachtenstil', 'Prüfung in der Reihenfolge Obersatz, Definition, Subsumtion, Ergebnis; das Ergebnis steht am Ende.', 'Problem = Gutachten, Selbstverständliches = ein Satz.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('willenserklaerung', 'zivil', 'Willenserklärung', 'Äußerung eines auf die Herbeiführung einer Rechtsfolge gerichteten Willens.', 'Außen: Verhalten, das auf einen Rechtsbindungswillen schließen lässt. Innen: Handlungswille, Erklärungsbewusstsein, Geschäftswille.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('rechtsbindungswille', 'zivil', 'Rechtsbindungswille', 'Wille, sich rechtlich zu binden; maßgeblich ist die Auslegung aus Sicht eines objektiven Empfängers (§§ 133, 157 BGB).', 'Gefälligkeit oder Vertrag? Frag: Wie durfte der Empfänger das verstehen?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('angebot_annahme', 'zivil', 'Angebot und Annahme', 'Vertrag durch zwei übereinstimmende, mit Bezug aufeinander abgegebene Willenserklärungen (§§ 145 ff. BGB).', 'Das Angebot muss so bestimmt sein, dass ein bloßes „Ja“ genügt.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('beschraenkte_geschaeftsfaehigkeit', 'zivil', 'Beschränkte Geschäftsfähigkeit', 'Minderjährige ab 7 Jahren (§ 106 BGB) brauchen für nicht lediglich rechtlich vorteilhafte Geschäfte die Einwilligung des gesetzlichen Vertreters (§ 107 BGB).', 'Rechtlich vorteilhaft schaut nur auf Rechtsfolgen, nie auf den wirtschaftlichen Vorteil.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('taschengeldparagraph', 'zivil', 'Taschengeldparagraph (§ 110 BGB)', 'Vertrag des Minderjährigen gilt als von Anfang an wirksam, wenn er die Leistung mit Mitteln bewirkt, die ihm zu diesem Zweck oder zur freien Verfügung überlassen wurden.', '§ 110 BGB wirkt erst, wenn alles bezahlt ist. Ratenkauf fällt raus.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('anfechtung', 'zivil', 'Anfechtung (§§ 119 ff. BGB)', 'Rückwirkende Beseitigung einer Willenserklärung wegen Irrtums, Täuschung oder Drohung durch Erklärung gegenüber dem Anfechtungsgegner (§§ 142 I, 143 BGB).', 'Erst auslegen, dann anfechten: Grund, Erklärung, Frist.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('vertrauensschaden', 'zivil', 'Vertrauensschaden (§ 122 BGB)', 'Nachteil, der dadurch entsteht, dass jemand auf die Gültigkeit der Erklärung vertraut hat (negatives Interesse), begrenzt durch das Erfüllungsinteresse.', 'Stell den Geschädigten so, als hätte er vom Geschäft nie gehört.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('stellvertretung', 'zivil', 'Stellvertretung (§§ 164 ff. BGB)', 'Eigene Willenserklärung in fremdem Namen mit Vertretungsmacht; die Folgen treffen unmittelbar den Vertretenen.', 'Eigene Erklärung, fremder Name, Vertretungsmacht. Der Bote überbringt nur.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('vertreter_ohne_vertretungsmacht', 'zivil', 'Vertreter ohne Vertretungsmacht (§§ 177, 179 BGB)', 'Fehlt die Vertretungsmacht, ist der Vertrag schwebend unwirksam; verweigert der Vertretene die Genehmigung, haftet der Vertreter nach § 179 BGB.', 'Kannte der Vertreter den Mangel, schuldet er Erfüllung oder Schadensersatz, sonst nur den Vertrauensschaden.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('unmoeglichkeit', 'zivil', 'Unmöglichkeit (§ 275 BGB)', 'Der Schuldner oder jedermann kann die Leistung nicht erbringen; die Leistungspflicht entfällt kraft Gesetzes (§ 275 I BGB).', 'Drei Fragen: Leistung weg? Gegenleistung weg? Schadensersatz?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('schadensersatz_statt_leistung', 'zivil', 'Schadensersatz statt der Leistung', 'Ersatz des Schadens, der durch das endgültige Ausbleiben der Leistung entsteht (§§ 280 I, III, 281 bis 283 BGB); der Gläubiger steht so, als wäre ordentlich erfüllt worden.', '§ 280 I, III BGB braucht immer eine Zusatznorm: § 281, § 282 oder § 283 BGB.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('vorvertragliches_schuldverhaeltnis', 'zivil', 'Vorvertragliches Schuldverhältnis (§ 311 II BGB)', 'Schuldverhältnis mit Rücksichtspflichten nach § 241 II BGB, das schon durch Vertragsverhandlungen, Anbahnung oder ähnliche geschäftliche Kontakte entsteht.', 'Schon wer als möglicher Kunde den Laden betritt, ist geschützt.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('erfuellungsgehilfe', 'zivil', 'Erfüllungsgehilfe (§ 278 BGB)', 'Wer mit Wissen und Wollen des Schuldners in dessen Pflichtenkreis tätig wird.', '§ 278 BGB rechnet fremdes Verschulden zu, bei § 831 BGB geht es um eigenes Auswahl- und Überwachungsverschulden.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('verbraucherwiderruf', 'zivil', 'Widerrufsrecht (§§ 312g, 355 BGB)', 'Recht des Verbrauchers, sich bei Fernabsatz- und Außergeschäftsraumverträgen innerhalb von 14 Tagen ohne Begründung vom Vertrag zu lösen.', 'Beim Kauf läuft die Frist erst, wenn die Ware da ist und die Belehrung stimmt.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('sachmangel', 'zivil', 'Sachmangel (§ 434 BGB)', 'Die Sache entspricht bei Gefahrübergang nicht den subjektiven Anforderungen, den objektiven Anforderungen oder den Montageanforderungen.', 'Mangel und Zeitpunkt getrennt prüfen. Beim Verbrauchsgüterkauf hilft § 477 BGB ein Jahr lang.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('ruecktritt_vertrag', 'zivil', 'Rücktritt vom Vertrag (§§ 323, 346 BGB)', 'Gestaltungsrecht, das den Vertrag in ein Rückgewährschuldverhältnis umwandelt; bei nicht vertragsgemäßer Leistung grundsätzlich erst nach erfolgloser Frist.', 'Erklärung, Grund, Frist, kein Ausschluss. Dann alles zurück, Zug um Zug.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('rechtsgutsverletzung', 'zivil', 'Rechtsgutsverletzung (§ 823 I BGB)', 'Verletzung eines der in § 823 I BGB genannten Rechtsgüter oder eines sonstigen absoluten Rechts.', 'Erst das Rechtsgut, dann die Handlung, dann die Kausalität.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('haftungsbegruendende_kausalitaet', 'zivil', 'Haftungsbegründende Kausalität', 'Ursächlicher Zusammenhang zwischen Verletzungshandlung und Rechtsgutsverletzung (Äquivalenz, Adäquanz, Schutzzweck).', 'Von der Handlung zur Verletzung: haftungsbegründend. Von der Verletzung zum Schaden: haftungsausfüllend.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('fahrlaessigkeit', 'zivil', 'Fahrlässigkeit (§ 276 II BGB)', 'Außerachtlassen der im Verkehr erforderlichen Sorgfalt.', 'Objektiver Maßstab: Was hätte ein sorgfältiger Mensch in dieser Lage getan?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gefaehrdungshaftung', 'zivil', 'Gefährdungshaftung', 'Haftung ohne Verschulden, weil sich eine besondere, erlaubte Gefahr verwirklicht, etwa die Tiergefahr nach § 833 S. 1 BGB.', 'Kein Verschulden prüfen, dafür genau fragen: Hat sich die typische Gefahr verwirklicht?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('leistungskondiktion', 'zivil', 'Leistungskondiktion (§ 812 I 1 Alt. 1 BGB)', 'Herausgabe dessen, was durch bewusste und zweckgerichtete Mehrung fremden Vermögens ohne rechtlichen Grund erlangt wurde.', 'Etwas erlangt, durch Leistung, ohne Rechtsgrund. Danach erst der Umfang nach § 818 BGB.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('entreicherung', 'zivil', 'Entreicherung (§ 818 III BGB)', 'Der gutgläubige Empfänger haftet nur, soweit das Erlangte oder sein Wert noch in seinem Vermögen vorhanden ist.', 'Luxusausgabe entreichert, ersparte Ausgabe nicht.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('goa', 'zivil', 'Geschäftsführung ohne Auftrag (§§ 677 ff. BGB)', 'Jemand besorgt ein Geschäft für einen anderen, ohne von ihm beauftragt oder ihm gegenüber sonst dazu berechtigt zu sein.', 'Ersatz gibt es, wenn Interesse und wirklicher oder mutmaßlicher Wille passen (§ 683 S. 1 BGB).') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('herausgabeanspruch', 'zivil', 'Herausgabeanspruch (§ 985 BGB)', 'Anspruch des Eigentümers gegen den Besitzer auf Herausgabe der Sache, wenn dieser kein Recht zum Besitz hat (§ 986 BGB).', 'Eigentum, Besitz, kein Recht zum Besitz. Das Eigentum der Reihe nach durch die Zeit prüfen.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gutglaeubiger_erwerb', 'zivil', 'Gutgläubiger Erwerb (§§ 932 ff. BGB)', 'Eigentumserwerb vom Nichtberechtigten, wenn der Erwerber ohne grobe Fahrlässigkeit an dessen Eigentum glaubt und die Sache nicht abhandengekommen ist (§ 935 BGB).', 'Verliehen: Erwerb möglich. Gestohlen: Erwerb gesperrt.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('verwendungsersatz', 'zivil', 'Verwendungsersatz (§§ 994 ff. BGB)', 'Ersatz von Vermögensaufwendungen des unrechtmäßigen Besitzers, die der Sache zugutekommen sollen.', 'Notwendig: Ersatz. Nützlich: nur, soweit der Wert noch erhöht ist. Luxus: nichts.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('fremdheit', 'straf', 'Fremdheit', 'Eine Sache ist fremd, wenn sie zumindest auch im Eigentum eines anderen steht und nicht herrenlos ist.', 'Fremd richtet sich allein nach dem Zivilrecht.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('wegnahme', 'straf', 'Wegnahme', 'Bruch fremden und Begründung neuen, nicht notwendig tätereigenen Gewahrsams.', 'Erst Gewahrsam prüfen, dann Bruch, dann neuer Gewahrsam.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gewahrsam', 'straf', 'Gewahrsam', 'Tatsächliche Sachherrschaft, getragen von einem Herrschaftswillen, nach der Verkehrsauffassung.', 'Kurz weg heißt nicht Gewahrsam weg: Gelockerter Gewahrsam reicht.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('zueignungsabsicht', 'straf', 'Zueignungsabsicht', 'Absicht zumindest vorübergehender Aneignung und Vorsatz dauerhafter Enteignung.', 'Aneignung: Absicht. Enteignung: Vorsatz genügt.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('raubgewalt', 'straf', 'Gewalt beim Raub (§ 249 StGB)', 'Körperlich wirkender Zwang gegen eine Person, der geleisteten oder erwarteten Widerstand überwinden soll und der Wegnahme dient.', 'Kraft gegen die Person oder nur Tempo und Überraschung?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('betrug', 'straf', 'Betrug (§ 263 StGB)', 'Täuschung über Tatsachen, die einen Irrtum erregt, der zu einer Vermögensverfügung und dadurch zu einem Vermögensschaden führt, in Bereicherungsabsicht.', 'Täuschung, Irrtum, Verfügung, Schaden. Jedes Glied führt zum nächsten.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('urkunde', 'straf', 'Urkunde (§ 267 StGB)', 'Verkörperte menschliche Gedankenerklärung, die zum Beweis im Rechtsverkehr geeignet und bestimmt ist und ihren Aussteller erkennen lässt.', 'Unecht heißt: Sie stammt nicht von dem, der als Aussteller darauf steht.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('sachbeschaedigung', 'straf', 'Sachbeschädigung (§ 303 StGB)', 'Beschädigen oder Zerstören einer fremden Sache (Absatz 1) oder unbefugte, nicht nur unerhebliche und nicht nur vorübergehende Veränderung ihres Erscheinungsbilds (Absatz 2).', 'Erst Substanz und Brauchbarkeit (Absatz 1), dann das Aussehen (Absatz 2).') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('koerperliche_misshandlung', 'straf', 'Körperliche Misshandlung', 'Üble, unangemessene Behandlung, die das körperliche Wohlbefinden oder die körperliche Unversehrtheit nicht nur unerheblich beeinträchtigt.', 'Misshandlung und Gesundheitsschädigung sind zwei Varianten. Beide getrennt prüfen.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('notwehr', 'straf', 'Notwehr (§ 32 StGB)', 'Verteidigung, die erforderlich ist, um einen gegenwärtigen rechtswidrigen Angriff von sich oder einem anderen abzuwenden.', 'Notwehrlage, Notwehrhandlung (erforderlich, geboten), Verteidigungswille. Keine Güterabwägung.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('erlaubnistatbestandsirrtum', 'straf', 'Erlaubnistatbestandsirrtum', 'Der Täter stellt sich irrig Umstände vor, bei deren Vorliegen er gerechtfertigt wäre.', 'Prüfe die vorgestellte Rechtfertigung ganz durch. Erst dann kommt der Theorienstreit.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('versuch', 'straf', 'Versuch (§§ 22, 23 StGB)', 'Unmittelbares Ansetzen zur Tat nach der Vorstellung des Täters, ohne dass der Tatbestand vollendet wird.', 'Vorprüfung, Tatentschluss, unmittelbares Ansetzen. Der Rücktritt kommt nach der Schuld.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('ruecktritt_versuch', 'straf', 'Rücktritt vom Versuch (§ 24 StGB)', 'Persönlicher Strafaufhebungsgrund: freiwilliges Aufgeben der Tat oder Verhindern der Vollendung, sofern der Versuch nicht fehlgeschlagen ist.', 'Fehlgeschlagen? Unbeendet oder beendet? Freiwillig?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('mittaeterschaft', 'straf', 'Mittäterschaft (§ 25 II StGB)', 'Gemeinschaftliche Begehung durch bewusstes und gewolltes Zusammenwirken; Tatbeiträge werden wechselseitig zugerechnet.', 'Zugerechnet werden Handlungen, nie Absichten.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('anstiftung', 'straf', 'Anstiftung (§ 26 StGB)', 'Vorsätzliches Bestimmen eines anderen zu dessen vorsätzlicher rechtswidriger Tat; Bestimmen ist das Hervorrufen des Tatentschlusses.', 'Zuerst der Haupttäter, dann der doppelte Anstiftervorsatz.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('identitaetsirrtum', 'straf', 'Irrtum über das Tatobjekt', 'Error in persona vel objecto: Der Täter trifft das anvisierte Objekt, irrt aber über dessen Identität; bei Gleichwertigkeit unbeachtlich.', 'Ziel getroffen, nur verwechselt: error in persona. Ziel verfehlt: aberratio ictus.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('unterlassungsdelikt', 'straf', 'Unechtes Unterlassungsdelikt (§ 13 StGB)', 'Nichtabwenden eines tatbestandlichen Erfolgs trotz Garantenstellung, obwohl die gebotene Handlung möglich war.', 'Kausalität hypothetisch prüfen: Wäre der Erfolg bei gebotenem Handeln so gut wie sicher ausgeblieben?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('garantenstellung', 'straf', 'Garantenstellung', 'Rechtliche Pflicht, einen Erfolg abzuwenden, als Beschützer eines Rechtsguts oder als Überwacher einer Gefahrenquelle.', 'Schützen oder überwachen. Die allgemeine Hilfspflicht aus § 323c StGB reicht nicht.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('fahrlaessigkeitsdelikt', 'straf', 'Fahrlässigkeitsdelikt', 'Verursachung eines tatbestandlichen Erfolgs durch Verletzung einer objektiven Sorgfaltspflicht bei objektiver Vorhersehbarkeit.', 'Sorgfaltspflicht, Vorhersehbarkeit, Pflichtwidrigkeitszusammenhang. Persönliche Fähigkeiten gehören in die Schuld.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('objektive_zurechnung', 'straf', 'Objektive Zurechnung', 'Der Täter hat eine rechtlich missbilligte Gefahr geschaffen, die sich im tatbestandlichen Erfolg verwirklicht.', 'Hat sich genau das Risiko verwirklicht, das die verletzte Norm verhindern soll?') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('versammlung_schutzbereich', 'oeffentlich', 'Schutzbereich Versammlungsfreiheit', 'Örtliche Zusammenkunft mehrerer Personen zur gemeinschaftlichen, auf die Teilhabe an der öffentlichen Meinungsbildung gerichteten Erörterung oder Kundgebung.', 'Friedlich und ohne Waffen, sonst kein Schutz durch Art. 8 GG.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('grundrechtseingriff', 'oeffentlich', 'Grundrechtseingriff', 'Jedes staatliche Handeln, das dem Einzelnen ein grundrechtlich geschütztes Verhalten ganz oder teilweise unmöglich macht (moderner Eingriffsbegriff).', 'Klassisch: final, unmittelbar, rechtsförmig, mit Befehl. Modern: jede Beeinträchtigung.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('verhaeltnismaessigkeit', 'oeffentlich', 'Verhältnismäßigkeit', 'Legitimer Zweck, Geeignetheit, Erforderlichkeit und Angemessenheit der Maßnahme.', 'Nie nur behaupten: Jede Stufe braucht eine Stelle aus dem Sachverhalt.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('handlungsfreiheit', 'oeffentlich', 'Allgemeine Handlungsfreiheit (Art. 2 I GG)', 'Auffanggrundrecht, das jedes menschliche Tun und Unterlassen schützt, soweit kein spezielleres Freiheitsrecht greift.', 'Erst die speziellen Grundrechte, dann Art. 2 I GG.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('meinungsfreiheit', 'oeffentlich', 'Meinungsfreiheit (Art. 5 I 1 GG)', 'Schutz von Äußerungen, die durch Elemente der Stellungnahme und des Dafürhaltens geprägt sind, auch wenn sie scharf oder überspitzt formuliert sind.', 'Schmähkritik nur, wenn es allein um die Herabsetzung geht. Sonst wird abgewogen.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('kunstfreiheit', 'oeffentlich', 'Kunstfreiheit (Art. 5 III 1 GG)', 'Vorbehaltlos gewährleisteter Schutz des künstlerischen Schaffens (Werkbereich) und seiner Verbreitung (Wirkbereich).', 'Ohne Gesetzesvorbehalt gelten nur Grenzen aus der Verfassung selbst.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('berufsfreiheit', 'oeffentlich', 'Berufsfreiheit (Art. 12 I GG)', 'Schutz jeder auf Dauer angelegten Tätigkeit, die der Schaffung und Erhaltung einer Lebensgrundlage dient, von der Wahl bis zur Ausübung.', 'Je höher die Stufe des Eingriffs, desto gewichtiger muss der Zweck sein.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gesetzgebungskompetenz', 'oeffentlich', 'Gesetzgebungskompetenz (Art. 70 ff. GG)', 'Zuständigkeit von Bund oder Ländern für ein Gesetz; ohne Titel des Bundes sind die Länder zuständig.', 'Im Zweifel die Länder. Jeden Kompetenztitel bis zum letzten Wort lesen.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('gesetzgebungsverfahren', 'oeffentlich', 'Gesetzgebungsverfahren (Art. 76 ff. GG)', 'Weg vom Entwurf über den Beschluss des Bundestages und die Beteiligung des Bundesrates bis zu Ausfertigung und Verkündung.', 'Zustimmung des Bundesrates nur dort, wo das Grundgesetz sie verlangt.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('verwaltungsakt', 'oeffentlich', 'Verwaltungsakt (§ 35 S. 1 VwVfG)', 'Hoheitliche Maßnahme einer Behörde zur Regelung eines Einzelfalls auf dem Gebiet des öffentlichen Rechts mit unmittelbarer Rechtswirkung nach außen.', 'Regelung, Einzelfall und Außenwirkung sind die Knackpunkte.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('ermessen', 'oeffentlich', 'Ermessen (§ 40 VwVfG)', 'Entscheidungsspielraum der Behörde auf der Rechtsfolgenseite, begrenzt durch den Zweck der Ermächtigung und die gesetzlichen Grenzen.', 'Ausfall, Fehlgebrauch, Überschreitung. Das Gericht prüft Fehler, nicht Zweckmäßigkeit.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('ruecknahme_va', 'oeffentlich', 'Rücknahme eines Verwaltungsakts (§ 48 VwVfG)', 'Aufhebung eines rechtswidrigen Verwaltungsakts durch die Behörde; bei bewilligten Geldleistungen schützt § 48 II VwVfG das Vertrauen.', 'Rechtswidrig: Rücknahme nach § 48 VwVfG. Rechtmäßig: Widerruf nach § 49 VwVfG.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into concepts (id, rechtsgebiet, name, definition, merksatz) values ('anfechtungsklage', 'oeffentlich', 'Anfechtungsklage (§ 42 I Alt. 1 VwGO)', 'Klage auf Aufhebung eines Verwaltungsakts; begründet, soweit er rechtswidrig ist und den Kläger in seinen Rechten verletzt (§ 113 I 1 VwGO).', 'Zulässigkeit knapp, Begründetheit gründlich.') on conflict (id) do update set rechtsgebiet = excluded.rechtsgebiet, name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-kaufvertrag-fahrrad', 'Das Fahrrad', 'zivil', 'Zivilrecht – BGB AT', 'anfaenger', 'A bietet B per WhatsApp sein gebrauchtes Fahrrad für 300 € an. B antwortet: „Abgemacht, ich hole es morgen.“
Am nächsten Tag will A das Rad nicht mehr hergeben, weil C ihm 400 € geboten hat.', 'Kann B von A die Übereignung und Übergabe des Fahrrads verlangen?', array['willenserklaerung','rechtsbindungswille','angebot_annahme','gutachtenstil']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-kaufvertrag-fahrrad', to_jsonb('Anspruch B gegen A aus § 433 I 1 BGB.
I. Anspruch entstanden: wirksamer Kaufvertrag = zwei übereinstimmende, mit Bezug aufeinander abgegebene Willenserklärungen, Angebot und Annahme (§§ 145 ff. BGB).
1. Angebot des A: WhatsApp-Nachricht; Rechtsbindungswille nach objektivem Empfängerhorizont, §§ 133, 157 BGB (+); essentialia negotii (Kaufsache, Preis, Parteien) bestimmt (+). Zugang unter Abwesenden, § 130 I 1 BGB (+). Folge: A ist an den Antrag gebunden, § 145 BGB.
2. Annahme des B: „Abgemacht“ = vorbehaltlose Zustimmung (+); Zugang und Rechtzeitigkeit, § 147 II BGB (+).
3. Keine Wirksamkeitshindernisse, insbesondere kein Formzwang.
II. Anspruch nicht untergegangen: Der Sinneswandel des A ist kein Widerruf nach § 130 I 2 BGB, weil dieser vorher oder gleichzeitig zugehen müsste. Das bessere Angebot des C ist ein unbeachtliches Motiv, kein Anfechtungsgrund. Keine Unmöglichkeit, § 275 I BGB: A hat das Rad noch.
III. Anspruch durchsetzbar (+), aber nur Zug um Zug gegen Zahlung der 300 €, §§ 320, 322 BGB.
Schwerpunkt: Angebot und Annahme sauber definieren und subsumieren; II. und III. knapp.
Ergebnis: Anspruch (+).
Typische Fehler: Urteilsstil, Prüfung ohne Anspruchsgrundlage, fehlende Definition der Willenserklärung, Bindung an den Antrag (§ 145 BGB) übersehen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-minderjaehriger-handy', 'Der Taschengeld-Kauf', 'zivil', 'Zivilrecht – BGB AT', 'fortgeschritten', 'Der 16-jährige M kauft ohne Wissen seiner Eltern im Elektronikmarkt des V ein Smartphone für 600 € und bezahlt es mit Geld, das er über ein Jahr aus seinem Taschengeld angespart hat.
Als die Eltern davon erfahren, sind sie empört und verlangen von V die Rückzahlung des Kaufpreises.', 'Ist zwischen M und V ein wirksamer Kaufvertrag zustande gekommen?', array['beschraenkte_geschaeftsfaehigkeit','taschengeldparagraph','angebot_annahme']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-minderjaehriger-handy', to_jsonb('Wirksamer Kaufvertrag, § 433 BGB?
I. Einigung: Angebot und Annahme (+).
II. Wirksamkeit: M ist 16 und damit beschränkt geschäftsfähig, §§ 2, 106 BGB.
1. Lediglich rechtlich vorteilhaft, § 107 BGB (-): Der Vertrag verpflichtet M zur Zahlung (§ 433 II BGB). Auf den wirtschaftlichen Vorteil kommt es nicht an.
2. Ausdrückliche Einwilligung der Eltern, § 183 S. 1 BGB (-).
3. Einwilligung durch Überlassung von Mitteln, § 110 BGB (nach h.M. Sonderfall der konkludenten Einwilligung):
 a) vertragsmäßige Leistung vollständig bewirkt: 600 € bar gezahlt, kein Ratenkauf (+).
 b) mit Mitteln, die zur freien Verfügung überlassen wurden: Taschengeld, auch angespartes, grundsätzlich (+).
 c) Grenze durch Auslegung des Überlassungszwecks: Deckt die freie Verfügung auch eine einmalige Anschaffung für 600 €? Dafür: selbst gespart, für einen 16-Jährigen übliche Sache, kein gefährlicher Gegenstand. Dagegen: ungewöhnlich hoher Betrag, die Eltern missbilligen den Kauf. Beide Ergebnisse vertretbar, die Argumentation entscheidet.
4. Nur wenn § 110 BGB verneint wird: schwebend unwirksam, § 108 I BGB; das Rückzahlungsverlangen enthält die Verweigerung der Genehmigung, der Vertrag ist endgültig unwirksam.
Schwerpunkt: § 110 BGB und die Auslegung des Überlassungszwecks.
Ergebnis: je nach Argumentation zu § 110 BGB vertretbar.
Typische Fehler: § 110 BGB nicht als Fall der Einwilligung verstanden, § 107 BGB übersprungen, wirtschaftlichen statt rechtlichen Vorteil geprüft, Kaufvertrag und Übereignung des Geldes vermischt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-anfechtung-zahlendreher', 'Der Zahlendreher', 'zivil', 'Zivilrecht – BGB AT', 'anfaenger', 'Antiquitätenhändlerin V bietet K per E-Mail eine Biedermeier-Kommode für 1.200 € an. Eigentlich wollte sie 2.100 € verlangen, was auch dem Wert der Kommode entspricht; beim Tippen hat sie zwei Ziffern vertauscht.
K hält den Preis für günstig, aber nicht für ungewöhnlich. Er antwortet: „Ich nehme das Angebot an“ und mietet für die Abholung einen Transporter für 60 €.
Am nächsten Morgen bemerkt V den Fehler und schreibt K sofort, sie habe sich vertippt und fühle sich an das Geschäft nicht gebunden. Den Transporter kann K nicht mehr stornieren.', 'Kann K die Kommode für 1.200 € verlangen? Falls nicht: Muss V ihm die 60 € ersetzen?', array['willenserklaerung','angebot_annahme','anfechtung','vertrauensschaden']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-anfechtung-zahlendreher', to_jsonb('Frage 1: Anspruch K gegen V aus § 433 I 1 BGB.
I. Entstanden: Kaufvertrag.
1. Angebot der V per E-Mail. Auslegung nach objektivem Empfängerhorizont, §§ 133, 157 BGB: K durfte 1.200 € als gewollten Preis verstehen, der Fehler war nicht erkennbar. Kein versteckter Dissens.
2. Annahme des K (+). Vertrag über 1.200 € (+).
II. Rückwirkend entfallen durch Anfechtung, § 142 I BGB?
1. Anfechtungserklärung gegenüber K, § 143 I, II BGB: Das Wort „Anfechtung“ ist nicht nötig; „vertippt“ und „nicht gebunden“ genügen (+).
2. Anfechtungsgrund: Erklärungsirrtum, § 119 I Alt. 2 BGB. V wollte eine Erklärung dieses Inhalts nicht abgeben, sie hat sich vertippt. Abgrenzung zum Inhaltsirrtum (Alt. 1): Dort weiß der Erklärende, was er sagt, irrt aber über die Bedeutung. Kausalität: Bei Kenntnis und verständiger Würdigung hätte V nicht 900 € unter Wert angeboten (+).
3. Frist, § 121 I BGB: unverzüglich, also ohne schuldhaftes Zögern; sofort nach Entdeckung (+).
Ergebnis Frage 1: Vertrag von Anfang an nichtig, Anspruch (-).
Frage 2: Anspruch K gegen V aus § 122 I BGB.
1. Nach § 119 BGB angefochtene, empfangsbedürftige Willenserklärung (+).
2. Schaden im Vertrauen auf die Gültigkeit (negatives Interesse): K ist so zu stellen, als hätte er von dem Geschäft nie gehört. Dann hätte er den Transporter nicht gemietet: 60 € (+).
3. Obergrenze Erfüllungsinteresse: 2.100 € Wert minus 1.200 € Preis = 900 €, nicht erreicht.
4. Kein Ausschluss, § 122 II BGB: K kannte den Irrtum nicht und musste ihn nicht kennen (+).
Ergebnis Frage 2: 60 € (+).
Schwerpunkt: Anfechtungsgrund und Umfang des Vertrauensschadens.
Ergebnis: keine Lieferung der Kommode, aber Ersatz von 60 €.
Typische Fehler: Anfechtung vor der Auslegung geprüft, Erklärungs- und Inhaltsirrtum verwechselt, § 122 BGB auf das Erfüllungsinteresse (entgangene Kommode) erstreckt, Anfechtungsfrist übergangen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-stellvertretung-siebtraeger', 'Die teure Espressomaschine', 'zivil', 'Zivilrecht – BGB AT', 'fortgeschritten', 'E möchte eine Siebträgermaschine kaufen, kennt sich damit aber nicht aus. Sie bittet ihre Freundin F, bei Händler H in ihrem Namen eine passende Maschine auszusuchen und zu kaufen. Mehr als 1.000 € soll F nicht ausgeben.
F entscheidet sich für ein Modell zu 1.400 € und sagt zu H: „Die nehme ich, und zwar für meine Freundin E.“ Die Preisgrenze erwähnt sie nicht.
Als H von E das Geld verlangt, lehnt E den Kauf ab. So viel habe sie nie ausgeben wollen.', 'Kann H von E oder von F die Zahlung der 1.400 € verlangen?', array['willenserklaerung','stellvertretung','vertreter_ohne_vertretungsmacht']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-stellvertretung-siebtraeger', to_jsonb('A. Anspruch H gegen E aus § 433 II BGB.
I. Eigene Willenserklärung der E (-). Zurechnung der Erklärung der F nach § 164 I 1 BGB:
1. Stellvertretung zulässig (+), kein höchstpersönliches Geschäft (ein Satz).
2. Eigene Willenserklärung der F: Sie wählt das Modell selbst aus, also Vertreterin und nicht Botin (+).
3. In fremdem Namen: „für meine Freundin E“, § 164 I 2 BGB (+).
4. Mit Vertretungsmacht: Innenvollmacht, § 167 I Alt. 1 BGB, aber auf 1.000 € beschränkt; 1.400 € liegen außerhalb (-).
5. Rechtsschein: §§ 170 bis 172 BGB sowie Duldungs- und Anscheinsvollmacht (-). E hat gegenüber H keinen Rechtsschein gesetzt; die bloße Behauptung der F genügt nicht.
II. Vertrag daher schwebend unwirksam, § 177 I BGB. E verweigert die Genehmigung gegenüber H: endgültig unwirksam.
Ergebnis A: (-).
B. Anspruch H gegen F aus § 179 I BGB.
1. Vertragsschluss als Vertreterin ohne Vertretungsmacht (+), Genehmigung verweigert (+).
2. Umfang: F kannte die Preisgrenze und damit den Mangel der Vertretungsmacht. § 179 II BGB (nur Vertrauensschaden) greift deshalb nicht; H kann nach seiner Wahl Erfüllung oder Schadensersatz verlangen.
3. Kein Ausschluss nach § 179 III BGB: H kannte den Mangel nicht und musste ihn nicht kennen; ohne konkrete Anhaltspunkte keine Pflicht zur Nachforschung. F ist nicht beschränkt geschäftsfähig (+).
4. Rechtsfolge: Wählt H Erfüllung, muss F 1.400 € zahlen, aber Zug um Zug gegen Übergabe und Übereignung der Maschine, §§ 320, 322 BGB.
Ergebnis B: (+).
Schwerpunkt: Überschreitung der Innenvollmacht und Haftung nach § 179 I BGB.
Ergebnis: kein Anspruch gegen E, aber gegen F auf Zahlung von 1.400 € Zug um Zug gegen die Maschine.
Typische Fehler: Bitte der E (Innenverhältnis) und Vollmacht nicht getrennt, Rechtsscheinsvollmacht ohne Anknüpfungspunkt bejaht, § 179 I und II BGB nicht unterschieden, Genehmigung übersehen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-unmoeglichkeit-gemaelde', 'Das verbrannte Gemälde', 'zivil', 'Zivilrecht – Schuldrecht AT', 'fortgeschritten', 'K kauft bei Galeristin V ein Ölgemälde, ein Einzelstück, für 4.000 €. Er soll es in der nächsten Woche abholen und dann bezahlen.
Am Abend vor der Abholung lässt V in der Galerie eine Kerze unbeaufsichtigt brennen. Ein Vorhang fängt Feuer, das Gemälde verbrennt vollständig.
K hatte das Bild bereits für 4.800 € an einen Sammler weiterverkauft und verlangt von V die 800 €, die ihm nun entgehen. V will wenigstens den Kaufpreis haben.', '1. Kann K noch die Lieferung des Gemäldes verlangen? 2. Muss K den Kaufpreis zahlen? 3. Kann K von V 800 € Schadensersatz verlangen?', array['unmoeglichkeit','schadensersatz_statt_leistung','fahrlaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-unmoeglichkeit-gemaelde', to_jsonb('Frage 1: Anspruch K gegen V aus § 433 I 1 BGB.
1. Entstanden durch wirksamen Kaufvertrag (+).
2. Ausgeschlossen nach § 275 I BGB: Stückschuld, das Gemälde ist zerstört, niemand kann mehr leisten (objektive Unmöglichkeit) (+). Ob V das zu vertreten hat, spielt hier keine Rolle.
Ergebnis: (-).
Frage 2: Anspruch V gegen K aus § 433 II BGB.
1. Entstanden (+).
2. Entfallen nach § 326 I 1 Hs. 1 BGB: gegenseitiger Vertrag, V braucht nach § 275 I BGB nicht zu leisten (+).
3. Keine Ausnahme: K ist nicht verantwortlich und nicht im Annahmeverzug (Abholung erst am nächsten Tag), § 326 II 1 BGB (-). Gefahr nicht übergegangen, § 446 S. 1 BGB (-), keine Übergabe.
Ergebnis: K muss nicht zahlen.
Frage 3: Anspruch K gegen V aus §§ 280 I, III, 283 S. 1 BGB.
1. Schuldverhältnis: Kaufvertrag (+).
2. Nachträglicher Ausschluss der Leistungspflicht nach § 275 I BGB (+). Abgrenzung: § 311a II BGB nur bei anfänglicher Unmöglichkeit.
3. Vertretenmüssen wird vermutet, § 280 I 2 BGB; unbeaufsichtigte Kerze ist zudem fahrlässig, § 276 I 1, II BGB (+).
4. Schaden: K ist so zu stellen, als hätte V ordentlich erfüllt (positives Interesse). Entgangener Gewinn, § 252 BGB: 4.800 € minus 4.000 € = 800 €. Der Kaufpreis wird nicht zusätzlich ersetzt, K spart ihn ja.
Ergebnis: 800 € (+).
Schwerpunkt: Zusammenspiel von §§ 275, 326 und 283 BGB, Berechnung des Schadens.
Ergebnis: keine Lieferung, kein Kaufpreis, aber 800 € Schadensersatz.
Typische Fehler: Verschulden schon bei § 275 BGB geprüft, Schicksal der Gegenleistung vergessen, § 311a II statt § 283 BGB, Kaufpreis als Schaden mitgerechnet.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-cic-supermarkt', 'Ausgerutscht im Supermarkt', 'zivil', 'Zivilrecht – Schuldrecht AT', 'fortgeschritten', 'K will im Supermarkt des S einkaufen. Vor dem Kühlregal rutscht sie in einer Wasserlache aus und bricht sich das Handgelenk.
Der Angestellte A hatte die Lache schon eine Stunde vorher gesehen, wollte aber erst die Getränke einräumen. S hat A sorgfältig ausgesucht und regelmäßig kontrolliert, Beanstandungen gab es nie.
K hatte noch nichts in den Einkaufswagen gelegt. Für die Behandlung musste sie 300 € selbst zahlen. Diesen Betrag und ein angemessenes Schmerzensgeld verlangt sie von S.', 'Hat K gegen S Anspruch auf Ersatz der Behandlungskosten und auf Schmerzensgeld?', array['vorvertragliches_schuldverhaeltnis','erfuellungsgehilfe','fahrlaessigkeit','rechtsgutsverletzung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-cic-supermarkt', to_jsonb('A. Anspruch aus §§ 280 I, 311 II, 241 II BGB (culpa in contrahendo).
1. Schuldverhältnis: noch kein Kaufvertrag. Vorvertragliches Schuldverhältnis, § 311 II Nr. 2 BGB: K betritt den Markt als mögliche Kundin und gewährt S damit die Möglichkeit, auf ihre Rechtsgüter einzuwirken (+).
2. Pflichtverletzung: Schutzpflicht aus § 241 II BGB, Verkehrsflächen von Gefahren freizuhalten; Lache seit einer Stunde (+).
3. Vertretenmüssen, vermutet nach § 280 I 2 BGB: Zurechnung des Verschuldens des A nach § 278 S. 1 BGB. A ist mit Wissen und Wollen des S in dessen Pflichtenkreis tätig, also Erfüllungsgehilfe; er hat die Gefahr erkannt und liegen gelassen, fahrlässig, § 276 II BGB (+). Keine Entlastung wegen sorgfältiger Auswahl.
4. Schaden: 300 € Behandlungskosten, § 249 II 1 BGB; Schmerzensgeld, § 253 II BGB (Verletzung des Körpers) (+). Mitverschulden, § 254 I BGB: keine Anhaltspunkte (-).
Ergebnis A: (+).
B. Anspruch aus § 831 I 1 BGB.
1. A ist weisungsgebunden, also Verrichtungsgehilfe; widerrechtliche Körperverletzung in Ausführung der Verrichtung (+).
2. Entlastung nach § 831 I 2 BGB: S hat A sorgfältig ausgewählt und überwacht (+).
Ergebnis B: (-).
C. Anspruch aus § 823 I BGB: eigene Pflichtverletzung des S? Reinigung durfte übertragen werden, Überwachung ist erfolgt (-).
Schwerpunkt: Schuldverhältnis ohne Vertrag und Unterschied zwischen § 278 und § 831 BGB.
Ergebnis: Anspruch aus §§ 280 I, 311 II Nr. 2, 241 II BGB auf 300 € und Schmerzensgeld (+).
Typische Fehler: Vertragliche Haftung verneint, weil noch nichts gekauft wurde; § 278 BGB im Deliktsrecht angewendet; § 831 BGB als Zurechnungsnorm behandelt; § 253 II BGB nicht genannt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-widerruf-kopfhoerer', 'Die ausprobierten Kopfhörer', 'zivil', 'Zivilrecht – Verbraucherrecht', 'fortgeschritten', 'K bestellt für sich privat im Onlineshop der V-GmbH kabellose Kopfhörer für 180 €. In der Bestellbestätigung wird sie ordnungsgemäß über ihr Widerrufsrecht belehrt.
Am 3. Mai kommt das Paket an, die Kopfhörer liegen unversiegelt im Karton. K hört zwei Lieder zur Probe und findet den Klang zu dumpf.
Am 16. Mai schreibt sie der V-GmbH per E-Mail, sie widerrufe den Kauf, und gibt das Paket noch am selben Tag auf. Die V-GmbH will nur 140 € erstatten, weil die Kopfhörer ausgepackt und benutzt worden seien.', 'Kann K von der V-GmbH die vollen 180 € zurückverlangen?', array['verbraucherwiderruf']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-widerruf-kopfhoerer', to_jsonb('Anspruch K gegen V-GmbH aus §§ 355 III 1, 357 I BGB.
I. Widerrufsrecht, § 312g I BGB.
1. Verbrauchervertrag, §§ 310 III, 312 I BGB: K Verbraucherin (§ 13 BGB), V-GmbH Unternehmerin (§ 14 I BGB), Zahlung eines Preises (+).
2. Fernabsatzvertrag, § 312c I BGB: Vertragsschluss ausschließlich über Fernkommunikationsmittel in einem organisierten Vertriebssystem (Onlineshop) (+).
3. Kein Ausschluss nach § 312g II BGB, insbesondere nicht nach Nr. 3 (keine versiegelte Ware) (+).
II. Widerrufserklärung, § 355 I 2 bis 4 BGB: eindeutig, per E-Mail möglich, ohne Begründung (+).
III. Frist: 14 Tage, § 355 II 1 BGB. Beginn beim Verbrauchsgüterkauf erst mit Erhalt der Ware, § 356 II Nr. 1 Buchst. a BGB, und nicht vor ordnungsgemäßer Belehrung, § 356 III 1 BGB. Der 3. Mai zählt nicht mit (§ 187 I BGB), Fristende mit Ablauf des 17. Mai (§ 188 I BGB). Widerruf am 16. Mai rechtzeitig; schon die Absendung genügt, § 355 I 5 BGB (+).
IV. Rechtsfolge: Rückgewähr der 180 €, §§ 355 III 1, 357 I BGB. Zurückbehaltungsrecht nach § 357 IV 1 BGB nur, bis die Ware da oder die Absendung nachgewiesen ist.
V. Kürzung um 40 € als Wertersatz, § 357a I BGB? Nur bei einem Umgang, der zur Prüfung von Beschaffenheit, Eigenschaften und Funktionsweise nicht notwendig war. Auspacken und kurzes Probehören entspricht dem Test im Ladengeschäft (-). Weitere Ansprüche gegen K sind ausgeschlossen, § 361 I BGB.
Schwerpunkt: Fristberechnung und Wertersatz.
Ergebnis: 180 € (+).
Typische Fehler: Frist ab Vertragsschluss gerechnet, Tag der Lieferung mitgezählt, Widerruf mit Rücktritt oder Mängelrechten vermischt, Wertersatz ohne § 357a I Nr. 1 BGB bejaht.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-kaufmangel-laptop', 'Das flackernde Display', 'zivil', 'Zivilrecht – Kaufrecht', 'examen', 'Studentin K kauft im Geschäft des Elektronikhändlers V für private Zwecke einen neuen Laptop für 900 €. Nach vier Monaten fällt immer wieder das Display aus. Ob ein Produktionsfehler oder falsche Bedienung dahintersteckt, lässt sich nicht aufklären.
K bringt das Gerät zu V, schildert das Problem und bittet um Reparatur. Sechs Wochen lang geschieht trotz zweier Nachfragen nichts. Daraufhin schreibt K, sie trete vom Kauf zurück und wolle ihr Geld wiederhaben.
V entgegnet, K müsse erst beweisen, dass der Laptop schon bei der Übergabe defekt war. Außerdem habe sie ihm keine Frist gesetzt.', 'Kann K von V Rückzahlung der 900 € verlangen?', array['sachmangel','ruecktritt_vertrag']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-kaufmangel-laptop', to_jsonb('Anspruch K gegen V aus §§ 437 Nr. 2, 323 I, 346 I BGB.
I. Kaufvertrag (+). Verbrauchsgüterkauf, § 474 I 1 BGB: K Verbraucherin (§ 13 BGB), V Unternehmer (§ 14 I BGB), Laptop = Ware (+).
II. Rücktrittserklärung, § 349 BGB (+).
III. Rücktrittsgrund.
1. Sachmangel, § 434 BGB: Objektive Anforderungen verfehlt, § 434 III 1 Nr. 1 und 2 BGB; ein Laptop mit ausfallendem Display eignet sich nicht für die gewöhnliche Verwendung (+).
2. Bei Gefahrübergang, also bei Übergabe, § 446 S. 1 BGB: Ursache unklar. Grundsätzlich müsste K das beweisen (§ 363 BGB). Aber Vermutung des § 477 I 1 BGB: Der Mangel zeigt sich innerhalb eines Jahres (vier Monate). Es genügt, dass die Mangelerscheinung in dieser Zeit auftritt; V müsste beweisen, dass sie erst später verursacht wurde, etwa durch falsche Bedienung. Das gelingt ihm nicht (+).
3. Fristsetzung, § 323 I BGB: ausdrücklich nicht erfolgt. Entbehrlich nach § 475d I Nr. 1 BGB: Es genügt, dass K den Mangel mitteilt und eine angemessene Frist verstreicht. K hat V unterrichtet und das Gerät übergeben (§ 439 V BGB); nach sechs Wochen und zwei Nachfragen ist eine angemessene Frist abgelaufen (+). § 475d I BGB verdrängt § 323 II und § 440 BGB.
4. Kein Ausschluss: Mangel nicht unerheblich, § 323 V 2 BGB; Rücktritt nicht wegen Verjährung unwirksam, §§ 218 I, 438 I Nr. 3 BGB (zwei Jahre) (+).
IV. Rechtsfolge: Rückgewähr des Kaufpreises, § 346 I BGB, Zug um Zug gegen Rückübereignung des Laptops, § 348 BGB; das Gerät ist schon bei V. Nutzungsersatz (§ 346 I, II 1 Nr. 1 BGB) hat V nicht verlangt.
Schwerpunkt: Vermutung des § 477 BGB und entbehrliche Fristsetzung nach § 475d BGB.
Ergebnis: 900 € (+).
Typische Fehler: alte Frist von sechs Monaten bei § 477 BGB, Fristsetzung nur an § 323 II oder § 440 BGB gemessen, Mangel bei Gefahrübergang nicht geprüft, Zug-um-Zug-Leistung vergessen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-deliktsrecht-fussball', 'Der Fußball und die Scheibe', 'zivil', 'Zivilrecht – Deliktsrecht', 'anfaenger', 'Der 25-jährige S kickt auf einer Wiese direkt neben dem Wohnhaus der E einen Fußball mit voller Wucht in Richtung eines improvisierten Tores.
Er verfehlt das Tor deutlich, der Ball zertrümmert die Fensterscheibe der E. Die Reparatur kostet 450 €.', 'Hat E gegen S einen Anspruch auf Zahlung von 450 € aus § 823 I BGB?', array['rechtsgutsverletzung','haftungsbegruendende_kausalitaet','fahrlaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-deliktsrecht-fussball', to_jsonb('Anspruch E gegen S aus § 823 I BGB.
1. Rechtsgutsverletzung: Eigentum der E, Substanzverletzung der Scheibe (+).
2. Verletzungshandlung: Schuss = menschliches, vom Willen gesteuertes Verhalten (+).
3. Haftungsbegründende Kausalität: Äquivalenz (Schuss nicht hinwegdenkbar) und Adäquanz (nicht außerhalb aller Wahrscheinlichkeit) (+); Schutzzweck der Norm (+).
4. Rechtswidrigkeit: durch die Rechtsgutsverletzung indiziert, Rechtfertigungsgründe nicht ersichtlich (+).
5. Verschulden: Fahrlässigkeit = Außerachtlassen der im Verkehr erforderlichen Sorgfalt, § 276 II BGB. Scharfer Schuss direkt neben einem Wohnhaus: Schaden vorhersehbar und vermeidbar, etwa durch Abstand oder andere Schussrichtung (+). Der 25-jährige S ist verschuldensfähig, §§ 827, 828 BGB nicht einschlägig (höchstens ein Halbsatz).
6. Schaden: Geldbetrag statt Herstellung, § 249 II 1 BGB: 450 €; Umsatzsteuer nur, soweit sie angefallen ist, § 249 II 2 BGB. Haftungsausfüllende Kausalität (+).
Schwerpunkt: Fahrlässigkeit.
Ergebnis: Anspruch (+).
Typische Fehler: Prüfungsreihenfolge, Fahrlässigkeit nur behauptet statt am Sachverhalt begründet, haftungsbegründende und haftungsausfüllende Kausalität vermischt, § 249 II 1 BGB nicht genannt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-tierhalter-hund', 'Der Hund und die Joggerin', 'zivil', 'Zivilrecht – Deliktsrecht', 'anfaenger', 'H hält aus Freude an Hunden den Labrador Bruno. Beim Spaziergang führt sie ihn im Park an einer stabilen Leine.
Als ein Eichhörnchen über den Weg läuft, reißt sich Bruno mit einem plötzlichen Satz los und springt die Joggerin J an. J stürzt und verstaucht sich den Knöchel. Ihre Sportuhr im Wert von 200 € wird dabei zerstört.
H meint, sie habe alles richtig gemacht und müsse deshalb nicht zahlen.', 'Kann J von H Ersatz für die Uhr und ein Schmerzensgeld verlangen?', array['rechtsgutsverletzung','gefaehrdungshaftung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-tierhalter-hund', to_jsonb('A. Anspruch J gegen H aus § 833 S. 1 BGB (Gefährdungshaftung).
1. Rechtsgutsverletzung: Körper und Gesundheit (Knöchel), Sache (Uhr) (+).
2. Durch ein Tier: Es muss sich die spezifische Tiergefahr verwirklichen, also das unberechenbare, selbsttätige Verhalten des Tieres. Losreißen und Anspringen (+). Kausalität (+).
3. H ist Tierhalterin: Sie hat die Bestimmungsmacht über Bruno und hält ihn im eigenen Interesse (+).
4. Kein Entlastungsbeweis nach § 833 S. 2 BGB: Er gilt nur für Haustiere, die Beruf, Erwerbstätigkeit oder Unterhalt dienen. Bruno wird aus Freude gehalten (Luxustier). Dass H sorgfältig war, hilft ihr deshalb nicht.
5. Schaden: Uhr zerstört, Herstellung nicht möglich, Wertersatz 200 €, § 251 I BGB; Schmerzensgeld, § 253 II BGB (+). Mitverschulden, § 254 I BGB: keine Anhaltspunkte (-).
Ergebnis A: (+).
B. Anspruch aus § 823 I BGB: Verschulden der H? Stabile Leine, plötzlicher Satz, kein Sorgfaltsverstoß erkennbar (-).
Schwerpunkt: Tiergefahr und Unterschied zwischen Luxus- und Nutztier.
Ergebnis: Anspruch aus § 833 S. 1 BGB (+).
Typische Fehler: Verschulden der Halterin geprüft, obwohl § 833 S. 1 BGB keines verlangt; § 833 S. 2 BGB auf ein Luxustier angewendet; Tiergefahr nicht definiert.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-bereicherung-doppelzahlung', 'Doppelt überwiesen', 'zivil', 'Zivilrecht – Bereicherungsrecht', 'fortgeschritten', 'M schuldet dem Maler H 800 € und überweist den Betrag. Zwei Wochen später überweist er die 800 € noch einmal, weil er die erste Zahlung vergessen hat.
H merkt nicht, dass er das Geld doppelt bekommen hat, freut sich aber über den guten Kontostand. Er gönnt sich deshalb für 500 € eine Wochenendreise, die er sonst nicht gemacht hätte. Mit den übrigen 300 € bezahlt er seine fällige Stromrechnung.
Einen Monat später fällt M der Fehler auf.', 'Kann M von H die zweiten 800 € zurückverlangen?', array['leistungskondiktion','entreicherung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-bereicherung-doppelzahlung', to_jsonb('Anspruch M gegen H aus § 812 I 1 Alt. 1 BGB (Leistungskondiktion).
I. Voraussetzungen.
1. Etwas erlangt: Gutschrift über 800 € auf dem Konto (+).
2. Durch Leistung des M: bewusste und zweckgerichtete Mehrung fremden Vermögens; M wollte seine Schuld erfüllen (+).
3. Ohne rechtlichen Grund: Die Forderung war schon durch die erste Zahlung erloschen, § 362 I BGB (+).
4. Kein Ausschluss nach § 814 Alt. 1 BGB: verlangt positive Kenntnis der Nichtschuld im Zeitpunkt der Leistung. M hatte die Zahlung vergessen, das genügt nicht (-).
II. Umfang: Herausgabe der Gutschrift nicht möglich, Wertersatz 800 €, § 818 II BGB.
III. Entreicherung, § 818 III BGB.
1. Wochenendreise 500 €: Luxusausgabe, die H sonst nicht gemacht hätte; er hat keine eigenen Aufwendungen erspart. Entreichert (+).
2. Stromrechnung 300 €: H hätte sie ohnehin bezahlen müssen; er hat eigenes Geld gespart und ist noch bereichert (-).
3. Keine verschärfte Haftung, §§ 818 IV, 819 I BGB: verlangt positive Kenntnis vom fehlenden Rechtsgrund. H hat die Doppelzahlung nicht bemerkt; fahrlässige Unkenntnis reicht nicht (-).
Schwerpunkt: Entreicherung mit Unterscheidung von Luxusausgabe und ersparter Aufwendung.
Ergebnis: 300 € (+), 500 € (-).
Typische Fehler: § 814 BGB bei bloßem Vergessen bejaht, Entreicherung pauschal für alles Ausgegebene angenommen, § 819 I BGB schon bei Fahrlässigkeit, Leistungsbegriff nicht definiert.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-goa-wasserschaden', 'Wasser unter der Haustür', 'zivil', 'Zivilrecht – Gesetzliche Schuldverhältnisse', 'fortgeschritten', 'N ist für drei Wochen verreist und nicht zu erreichen. Sein Nachbar G bemerkt, dass unter der Haustür des N Wasser hervorläuft.
Er lässt die Tür von einem Schlüsseldienst öffnen, dreht den Haupthahn zu und beauftragt eine Firma, die das Wasser noch am selben Tag absaugt. Der Schlüsseldienst kostet 150 €, das Absaugen 400 €; G bezahlt beide Rechnungen. Ohne sein Eingreifen wäre der Holzboden im ganzen Erdgeschoss zerstört worden.
Als N zurückkommt, will er nichts erstatten. Er habe G um nichts gebeten.', 'Kann G von N Ersatz der 550 € verlangen?', array['goa']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-goa-wasserschaden', to_jsonb('Anspruch G gegen N aus §§ 677, 683 S. 1, 670 BGB (berechtigte Geschäftsführung ohne Auftrag).
1. Geschäftsbesorgung: jede Tätigkeit rechtlicher oder tatsächlicher Art; Öffnen, Abdrehen, Absaugen (+).
2. Fremdes Geschäft: Die Sicherung des Hauses gehört zum Pflichten- und Interessenkreis des N, objektiv fremd (+).
3. Fremdgeschäftsführungswille: bei objektiv fremdem Geschäft vermutet (+).
4. Ohne Auftrag oder sonstige Berechtigung (+).
5. Berechtigt, § 683 S. 1 BGB:
 a) Interesse: objektiv nützlich, weil ein größerer Schaden verhindert wird (+).
 b) Wille: Ein wirklicher Wille des N ist nicht bekannt. Der mutmaßliche Wille folgt mangels anderer Anhaltspunkte aus dem Interesse: Ein vernünftiger Hauseigentümer hätte zugestimmt (+). Maßgeblich ist der Zeitpunkt der Übernahme; dass N hinterher nicht zahlen will, ändert nichts.
6. Rechtsfolge: Ersatz der Aufwendungen wie ein Beauftragter, § 670 BGB. Aufwendungen = freiwillige Vermögensopfer, die G nach den Umständen für erforderlich halten durfte. Schlüsseldienst 150 € und Absaugen 400 € (+). Anzeigepflicht aus § 681 S. 1 BGB steht nicht entgegen, N war nicht erreichbar.
Schwerpunkt: Interesse und mutmaßlicher Wille.
Ergebnis: 550 € (+).
Typische Fehler: Spätere Ablehnung des N als entgegenstehenden Willen gewertet, § 670 BGB ohne § 683 BGB zitiert, Interesse und Wille nicht getrennt, daneben § 812 BGB geprüft, obwohl die berechtigte GoA einen Rechtsgrund gibt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-gutglaeubiger-erwerb-kamera', 'Die geliehene Kamera', 'zivil', 'Zivilrecht – Sachenrecht', 'fortgeschritten', 'E leiht seinem Bekannten L für zwei Wochen seine Systemkamera.
L braucht Geld und verkauft sie über eine Kleinanzeige an D. Mit 700 € zahlt D den üblichen Gebrauchtpreis. L gibt sich als Eigentümer aus, und D hat keinen Anlass, daran zu zweifeln. D nimmt die Kamera mit.
Als E davon erfährt, verlangt er sie von D heraus.', 'Kann E von D die Kamera nach § 985 BGB herausverlangen? Wie wäre es, wenn L sie dem E gestohlen hätte?', array['herausgabeanspruch','gutglaeubiger_erwerb']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-gutglaeubiger-erwerb-kamera', to_jsonb('Ausgangsfall: Anspruch E gegen D aus § 985 BGB.
1. D ist Besitzer, § 854 I BGB (+).
2. E ist Eigentümer?
 a) Ursprünglich (+). Die Leihe (§ 598 BGB) ändert daran nichts, der Kaufvertrag zwischen L und D ebenfalls nicht (Trennungsprinzip).
 b) Verlust durch Übereignung L an D, §§ 929 S. 1, 932 I 1 BGB:
 aa) Einigung über den Eigentumsübergang (+), Übergabe (+), Einigsein (+).
 bb) L nicht berechtigt: weder Eigentümer noch nach § 185 I BGB ermächtigt.
 cc) Überwindung durch guten Glauben: Rechtsgeschäft im Sinne eines Verkehrsgeschäfts (+). Rechtsschein: L verschafft D den Besitz (+). Guter Glaube, § 932 II BGB: weder Kenntnis noch grob fahrlässige Unkenntnis; üblicher Preis, keine Verdachtsmomente. Er wird vermutet (Wortlaut „es sei denn“) (+).
 dd) Kein Abhandenkommen, § 935 I 1 BGB = unfreiwilliger Verlust des unmittelbaren Besitzes. E hat die Kamera freiwillig aus der Hand gegeben (+).
 D ist Eigentümer geworden.
Ergebnis: § 985 BGB (-).
Abwandlung: Die Kamera ist gestohlen, also abhandengekommen, § 935 I 1 BGB. Kein gutgläubiger Erwerb, obwohl D gutgläubig ist; keine Ausnahme nach § 935 II BGB. E bleibt Eigentümer. D hat kein Recht zum Besitz, § 986 I 1 BGB: Der Kaufvertrag wirkt nur zwischen L und D.
Ergebnis: § 985 BGB (+).
Schwerpunkt: guter Glaube und Abhandenkommen.
Ergebnis: im Ausgangsfall kein Herausgabeanspruch, bei Diebstahl schon.
Typische Fehler: Kaufvertrag und Übereignung vermischt, § 935 BGB beim Verleihen bejaht, vom Erwerber den Beweis des guten Glaubens verlangt, in der Abwandlung das Recht zum Besitz nicht angesprochen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('bgb-ebv-ebike', 'Das gestohlene E-Bike', 'zivil', 'Zivilrecht – Sachenrecht', 'examen', 'E wird ihr E-Bike aus dem Fahrradkeller gestohlen. Der Dieb verkauft es für 1.500 € an D. Weil er einen gut gefälschten Kaufbeleg vorlegt, schöpft D keinen Verdacht.
Nach zwei Monaten fällt der Motor wegen eines Materialfehlers aus. D lässt für 400 € einen neuen einbauen, ohne den das Rad nicht zu gebrauchen wäre. Außerdem lässt er den Rahmen für 120 € neongelb lackieren; den Marktwert erhöht das nicht.
Kurz darauf entdeckt E ihr Rad und verlangt es zurück. D will es nur gegen Zahlung von 520 € herausgeben.', 'Kann E von D die Herausgabe des E-Bikes verlangen, und muss sie ihm dafür etwas zahlen?', array['herausgabeanspruch','gutglaeubiger_erwerb','verwendungsersatz']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('bgb-ebv-ebike', to_jsonb('A. Anspruch E gegen D aus § 985 BGB.
1. E Eigentümerin: ursprünglich (+). Kein Verlust an D: §§ 929 S. 1, 932 BGB scheitern an § 935 I 1 BGB, das Rad ist gestohlen. Die Gutgläubigkeit des D ändert daran nichts.
2. D Besitzer, § 854 I BGB (+).
3. Kein Recht zum Besitz, § 986 I 1 BGB: Der Kaufvertrag mit dem Dieb wirkt nicht gegenüber E. Das Zurückbehaltungsrecht aus § 1000 S. 1 BGB ist nach h.L. kein Recht zum Besitz, sondern eine Einrede (a.A. teilweise die Rechtsprechung). Der Streit wirkt sich nicht aus: In beiden Fällen wird Zug um Zug verurteilt.
Herausgabeanspruch (+).
B. Gegenrecht des D aus §§ 994 I 1, 1000 S. 1 BGB.
1. Eigentümer-Besitzer-Verhältnis im Zeitpunkt der Verwendungen (+). D war gutgläubig und nicht verklagt, § 994 II BGB greift nicht.
2. Verwendungen = Vermögensaufwendungen, die der Sache zugutekommen sollen.
 a) Neuer Motor, 400 €: notwendig, weil objektiv erforderlich, um die Sache in ihrem Bestand und ihrer Nutzbarkeit zu erhalten (+). Keine gewöhnlichen Erhaltungskosten nach § 994 I 2 BGB: Ausfall durch Materialfehler, keine regelmäßig wiederkehrende Ausgabe. Ersatz (+).
 b) Lackierung, 120 €: nicht notwendig. Ersatz nur bei noch vorhandener Werterhöhung, § 996 BGB; der Marktwert ist nicht gestiegen, Luxusverwendung (-). Wegnahme nach § 997 I BGB praktisch nicht möglich.
3. D kann die Herausgabe verweigern, bis er 400 € erhält; § 1000 S. 2 BGB (Erlangung durch vorsätzliche unerlaubte Handlung) greift nicht. Entsprechend § 274 I BGB Verurteilung Zug um Zug.
C. Nutzungen der zwei Monate muss D nicht ersetzen, § 993 I Hs. 2 BGB (nur ansprechen, wenn Zeit bleibt).
Schwerpunkt: Einordnung der Verwendungen und Wirkung des § 1000 BGB.
Ergebnis: Herausgabe (+), Zug um Zug gegen Zahlung von 400 €.
Typische Fehler: § 935 BGB wegen der Gutgläubigkeit übergangen, notwendige und nützliche Verwendungen nicht getrennt, § 1000 BGB ungeprüft als Recht zum Besitz behandelt, §§ 812 ff. BGB neben den §§ 994 ff. BGB angewendet.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-diebstahl-handy', 'Das Handy in der Mensa', 'straf', 'Strafrecht – Eigentumsdelikte', 'anfaenger', 'T sieht in der Mensa ein unbeaufsichtigtes Smartphone auf dem Nachbartisch liegen. Die Eigentümerin O ist kurz zur Essensausgabe gegangen.
T steckt das Handy ein, um es zu behalten, und verlässt die Mensa.', 'Strafbarkeit des T nach § 242 I StGB?', array['fremdheit','wegnahme','gewahrsam','zueignungsabsicht']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-diebstahl-handy', to_jsonb('§ 242 I StGB
I. Tatbestand
1. Objektiv
 a) Fremde bewegliche Sache: Das Handy gehört O (+), knapp.
 b) Wegnahme = Bruch fremden und Begründung neuen, nicht notwendig tätereigenen Gewahrsams.
 aa) Fremder Gewahrsam: tatsächliche Sachherrschaft, getragen von einem Herrschaftswillen, nach der Verkehrsauffassung. O ist nur kurz und in der Nähe; sie weiß, wo das Handy liegt, und kann jederzeit zurückkehren. Gelockerter Gewahrsam der O (+), das Handy ist weder verloren noch vergessen.
 bb) Bruch: Aufhebung gegen oder ohne den Willen der O (+).
 cc) Neuer Gewahrsam: Einstecken in die eigene Kleidung (Gewahrsamsenklave), die Wegnahme ist schon in der Mensa vollendet (+).
2. Subjektiv
 a) Vorsatz bezüglich aller objektiven Merkmale (+).
 b) Zueignungsabsicht: Absicht zumindest vorübergehender Aneignung und Vorsatz dauernder Enteignung; T will das Handy behalten (+).
 c) Rechtswidrigkeit der erstrebten Zueignung und Vorsatz diesbezüglich (+), kein Anspruch auf das Handy.
II. Rechtswidrigkeit und III. Schuld (+).
Die Unterschlagung nach § 246 I StGB tritt als subsidiär zurück.
Schwerpunkt: Gewahrsam trotz kurzer Abwesenheit, Vollendung der Wegnahme.
Ergebnis: strafbar nach § 242 I StGB.
Typische Fehler: Handy als Fundsache behandelt und vorschnell § 246 StGB geprüft, Gewahrsamslockerung nicht erörtert, Gewahrsamsenklave nicht erwähnt, Aneignung und Enteignung nicht getrennt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-koerperverletzung-notwehr', 'Gerangel im Club', 'straf', 'Strafrecht – Allgemeiner Teil', 'fortgeschritten', 'Im Club wird A von dem deutlich kräftigeren B ohne Grund am Kragen gepackt und gegen die Wand gedrückt. B holt erkennbar zum Faustschlag aus.
A stößt B mit beiden Händen kräftig weg, B stürzt und erleidet eine Platzwunde am Hinterkopf.', 'Hat sich A nach § 223 I StGB strafbar gemacht?', array['koerperliche_misshandlung','notwehr']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-koerperverletzung-notwehr', to_jsonb('§ 223 I StGB
I. Tatbestand
1. Körperliche Misshandlung = üble, unangemessene Behandlung, die das körperliche Wohlbefinden oder die körperliche Unversehrtheit nicht nur unerheblich beeinträchtigt: Stoß und Sturz (+). Gesundheitsschädigung = Hervorrufen oder Steigern eines krankhaften Zustands: Platzwunde (+).
2. Kausalität und objektive Zurechnung (+).
3. Vorsatz: A stößt kräftig und nimmt Sturz und Verletzung zumindest in Kauf (dolus eventualis) (+).
II. Rechtswidrigkeit: Notwehr, § 32 StGB
1. Notwehrlage: gegenwärtiger rechtswidriger Angriff auf Körper und Freiheit des A. B hält A fest und holt aus, der Angriff läuft bereits (+).
2. Notwehrhandlung gegen den Angreifer
 a) Erforderlich = geeignet und das mildeste unter den gleich wirksamen Mitteln. Gegen den kräftigeren B steht kein milderes, ebenso sicheres Mittel bereit; bloßes Zureden wäre unsicher (+). Keine Abwägung der Rechtsgüter.
 b) Geboten: keine Einschränkung, insbesondere keine Provokation durch A, kein krasses Missverhältnis (+).
3. Verteidigungswille (+).
Schwerpunkt: Erforderlichkeit.
Ergebnis: gerechtfertigt, A ist nicht strafbar.
Typische Fehler: Notwehr schon im Tatbestand geprüft, Erforderlichkeit mit Verhältnismäßigkeit verwechselt, Vorsatz bezüglich der Verletzung übersehen, Verteidigungswille vergessen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-ruecktritt-messer', 'Der zweite Stich', 'straf', 'Strafrecht – Allgemeiner Teil', 'fortgeschritten', 'T will O nach einem heftigen Streit töten und sticht ihm mit einem Küchenmesser in die Schulter. Er erkennt, dass die Wunde nicht lebensgefährlich ist und dass er ohne Weiteres noch einmal zustechen könnte.
Als O ihn anfleht aufzuhören, bekommt T Mitleid, wirft das Messer weg und geht. Die Wunde wird genäht und verheilt.', 'Hat sich T strafbar gemacht? Mordmerkmale sind nicht zu prüfen.', array['versuch','ruecktritt_versuch','koerperliche_misshandlung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-ruecktritt-messer', to_jsonb('A. §§ 212 I, 22, 23 I StGB (versuchter Totschlag)
Vorprüfung: O lebt, keine Vollendung (+). Versuch strafbar: Totschlag ist Verbrechen, §§ 23 I, 12 I StGB (+).
I. Tatentschluss: T will O töten, Absicht (+).
II. Unmittelbares Ansetzen, § 22 StGB: Mit dem Stich hat T die Ausführungshandlung schon vorgenommen (+).
III. Rechtswidrigkeit und Schuld (+).
IV. Rücktritt, § 24 I 1 Alt. 1 StGB (persönlicher Strafaufhebungsgrund)
1. Kein fehlgeschlagener Versuch. Fehlgeschlagen ist er, wenn der Täter glaubt, den Erfolg mit den vorhandenen Mitteln nicht mehr ohne zeitliche Zäsur herbeiführen zu können.
 Einzelaktstheorie: Der erste Stich ist für sich gescheitert, Rücktritt ausgeschlossen. Gesamtbetrachtungslehre (h.M.): Maßgeblich ist der Rücktrittshorizont nach der letzten Ausführungshandlung; T konnte sofort weiter zustechen, also nicht fehlgeschlagen. Für die h.M. sprechen der Opferschutz und der einheitliche Lebensvorgang.
2. Unbeendeter Versuch: T weiß, dass die Wunde nicht tödlich ist, er hat aus seiner Sicht noch nicht alles Nötige getan. Aufgeben genügt.
3. Aufgabe der weiteren Tat (+).
4. Freiwillig = aus autonomen Motiven; Mitleid, kein äußerer Zwang (+).
Ergebnis A: Wegen versuchten Totschlags nicht strafbar.
B. §§ 223 I, 224 I StGB (vollendete gefährliche Körperverletzung)
1. Körperliche Misshandlung und Gesundheitsschädigung: Stichwunde (+).
2. § 224 I Nr. 2 Alt. 2 StGB: Küchenmesser als gefährliches Werkzeug, nach Beschaffenheit und konkreter Verwendung geeignet, erhebliche Verletzungen zu verursachen (+).
3. § 224 I Nr. 5 StGB: das Leben gefährdende Behandlung; nach h.M. genügt die abstrakte Eignung. Stich in den Schulterbereich, gut vertretbar (+).
4. Vorsatz: Der Tötungsvorsatz schließt den Körperverletzungsvorsatz ein (+).
5. Rechtswidrigkeit, Schuld (+). Der Rücktritt vom Totschlagsversuch lässt die bereits vollendete Körperverletzung unberührt.
Ergebnis B: (+).
Schwerpunkt: Fehlschlag, unbeendeter Versuch, Freiwilligkeit.
Ergebnis: T ist strafbar nach §§ 223 I, 224 I Nr. 2 Alt. 2, Nr. 5 StGB.
Typische Fehler: Rücktritt vor der Schuld geprüft, fehlgeschlagener Versuch übersprungen, beendeten und unbeendeten Versuch verwechselt, vollendete Körperverletzung vergessen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-mittaeter-lagerraum', 'Schmiere stehen', 'straf', 'Strafrecht – Allgemeiner Teil', 'fortgeschritten', 'A und B wollen nachts aus dem Lagerraum eines Elektronikmarkts Fernseher stehlen. A entwickelt den Plan und besorgt den Transporter.
In der Tatnacht bricht B allein das Tor auf und trägt vier Fernseher hinaus. A wartet im Wagen an der Straßenecke und hält mit B Telefonkontakt, um ihn notfalls vor Wachleuten zu warnen.
Anschließend fährt er die Beute weg. Wie abgesprochen bekommt jeder zwei Geräte.', 'Hat sich A wegen Diebstahls strafbar gemacht?', array['mittaeterschaft','wegnahme','zueignungsabsicht']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-mittaeter-lagerraum', to_jsonb('Vorweg: B als Tatnächster hat §§ 242 I, 243 I 2 Nr. 1 StGB verwirklicht (kurz feststellen).
Strafbarkeit des A nach §§ 242 I, 243 I 2 Nr. 1, 25 II StGB
I. Objektiver Tatbestand
1. Fremde bewegliche Sachen: Fernseher (+).
2. Wegnahme: A selbst hat nichts weggenommen. Zurechnung der Handlungen des B nach § 25 II StGB:
 a) Gemeinsamer Tatplan (+).
 b) Gemeinschaftliche Ausführung, Abgrenzung zur Beihilfe (§ 27 StGB):
 Rechtsprechung: wertende Gesamtbetrachtung nach Interesse am Erfolg, Umfang der Beteiligung, Tatherrschaft oder Wille dazu. A erhält die halbe Beute, plant, sichert ab, fährt: Täter.
 Tatherrschaftslehre: funktionale Tatherrschaft, also ein Beitrag, mit dem die Tat steht und fällt. A leistet Planung, Absicherung und Abtransport; das gleicht aus, dass er nicht selbst im Lager ist: Täter. Selbst wer einen Beitrag im Ausführungsstadium verlangt, findet ihn im Telefonkontakt während der Tat.
 Alle Ansichten kommen zum gleichen Ergebnis, der Streit ist nicht zu entscheiden.
II. Subjektiver Tatbestand
1. Vorsatz bezüglich Wegnahme und gemeinsamer Begehung (+).
2. Zueignungsabsicht muss A in eigener Person haben, sie wird nicht zugerechnet: Zwei Geräte will er selbst behalten, die anderen B verschaffen (+).
III. Rechtswidrigkeit, Schuld (+).
IV. Besonders schwerer Fall, § 243 I 2 Nr. 1 StGB: Einbrechen in einen Geschäftsraum. Tatbezogenes Regelbeispiel, vom Plan und Vorsatz des A umfasst (+).
Schwerpunkt: Abgrenzung von Mittäterschaft und Beihilfe.
Ergebnis: A ist strafbar nach §§ 242 I, 243 I 2 Nr. 1, 25 II StGB.
Typische Fehler: Zueignungsabsicht über § 25 II StGB zugerechnet, Meinungsstreit trotz gleicher Ergebnisse entschieden, § 243 StGB als Tatbestand statt als Strafzumessungsregel geprüft, Tatnächsten nicht zuerst betrachtet.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-unterlassen-bergfuehrer', 'In der Gletscherspalte', 'straf', 'Strafrecht – Allgemeiner Teil', 'fortgeschritten', 'Bergführer F führt K gegen Bezahlung über einen Gletscher. K rutscht in eine Spalte, bricht sich das Bein und ruft um Hilfe.
F hat Seil und Funkgerät dabei, geht aber weiter, weil er die letzte Seilbahn erreichen will. Ihm ist klar, dass K in der Nacht erfrieren kann, und er findet sich damit ab.
Eine Stunde später hört Wanderer W die Rufe. Er hat ein Handy mit Empfang, ruft aber niemanden an, weil er keinen Ärger haben will.
K stirbt in der Nacht an Unterkühlung. Hätte F sofort Hilfe geholt, wäre K mit an Sicherheit grenzender Wahrscheinlichkeit gerettet worden.', 'Wie haben sich F und W strafbar gemacht? Mordmerkmale und § 221 StGB sind nicht zu prüfen.', array['unterlassungsdelikt','garantenstellung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-unterlassen-bergfuehrer', to_jsonb('A. Strafbarkeit des F nach §§ 212 I, 13 I StGB (Totschlag durch Unterlassen)
I. Tatbestand
1. Erfolg: K ist tot (+).
2. Unterlassen: Der Schwerpunkt der Vorwerfbarkeit liegt darin, dass F nicht hilft. Gebotene Handlung: Bergung mit Seil oder Notruf per Funk; F war dazu fähig (+).
3. Hypothetische Kausalität: Könnte die gebotene Handlung nicht hinzugedacht werden, ohne dass der Erfolg mit an Sicherheit grenzender Wahrscheinlichkeit entfiele? Laut Sachverhalt (+).
4. Garantenstellung, § 13 I StGB: Beschützergarant durch tatsächliche Übernahme der Führung; K hat sich im Vertrauen darauf auf den Gletscher begeben (+).
5. Entsprechungsklausel: bei reinen Erfolgsdelikten unproblematisch (+). Objektive Zurechnung (+).
6. Vorsatz: F kennt Lage, Handlungsmöglichkeit und die Umstände seiner Garantenstellung und findet sich mit dem Tod ab, dolus eventualis (+).
II. Rechtswidrigkeit (+).
III. Schuld: Normgemäßes Verhalten war zumutbar; die verpasste Seilbahn wiegt gegen ein Leben nichts (+).
Ergebnis F: §§ 212 I, 13 I StGB (+). § 323c I StGB tritt zurück.
B. Strafbarkeit des W
1. §§ 212 I, 13 I StGB (-): W hat keine Garantenstellung. Die allgemeine Pflicht, in Notlagen zu helfen, genügt nicht.
2. § 323c I StGB: Unglücksfall = plötzliches Ereignis, das erhebliche Gefahr für Personen oder Sachen bringt (+). Hilfe erforderlich und möglich, Notruf genügt (+). Zumutbar: ohne eigene Gefahr, der Wunsch nach Ruhe zählt nicht (+). Vorsatz, Rechtswidrigkeit, Schuld (+).
Ergebnis W: § 323c I StGB (+).
Schwerpunkt: Garantenstellung und hypothetische Kausalität.
Ergebnis: F ist strafbar nach §§ 212 I, 13 I StGB, W nach § 323c I StGB.
Typische Fehler: Hilfspflicht aus § 323c StGB als Garantenstellung behandelt, Garantenstellung behauptet statt hergeleitet, hypothetische Kausalität mit der normalen Kausalitätsformel geprüft, F und W gemeinsam geprüft.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-anstiftung-verwechslung', 'Der falsche Mann im Park', 'straf', 'Strafrecht – Allgemeiner Teil', 'examen', 'X will sich an O rächen. Sie zeigt T ein Foto von O, beschreibt ihm dessen täglichen Heimweg durch den Park und verspricht 500 €, wenn T den O dort mit den Fäusten verprügelt.
T wartet in der Dämmerung am Weg. Zufällig kommt D vorbei, der O ähnlich sieht.
T hält D für O und schlägt ihm zweimal ins Gesicht. D erleidet einen Nasenbeinbruch.', 'Haben sich T und X wegen Körperverletzung strafbar gemacht? § 224 StGB ist nicht zu prüfen.', array['koerperliche_misshandlung','identitaetsirrtum','anstiftung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-anstiftung-verwechslung', to_jsonb('A. Strafbarkeit des T nach § 223 I StGB (Haupttäter zuerst)
1. Körperliche Misshandlung und Gesundheitsschädigung des D: Schläge, Nasenbeinbruch (+).
2. Vorsatz: T wollte O treffen, traf D. Error in persona: Sein Vorsatz hatte sich auf den Menschen vor ihm konkretisiert, und genau diesen hat er getroffen. Über die Identität irrte er nur im Motiv; bei gleichwertigen Tatobjekten (Mensch und Mensch) unbeachtlich, § 16 I 1 StGB greift nicht (+). Keine aberratio ictus, denn der Schlag ging nicht fehl.
3. Rechtswidrigkeit, Schuld (+). Strafantrag, § 230 I StGB.
Ergebnis T: (+).
B. Strafbarkeit der X nach §§ 223 I, 26 StGB
I. Objektiv
1. Vorsätzliche rechtswidrige Haupttat des T (+).
2. Bestimmen = Hervorrufen des Tatentschlusses: Foto, Wegbeschreibung und 500 € (+).
II. Subjektiv: doppelter Anstiftervorsatz (Haupttat und Bestimmen)
Problem: Wie wirkt die Verwechslung des Haupttäters auf X?
1. Rechtsprechung und Teile der Literatur: Auch für X grundsätzlich unbeachtlich, solange die Verwechslung im Rahmen des nach der Lebenserfahrung Vorhersehbaren bleibt. Dämmerung, Ähnlichkeit und gleicher Weg sprechen dafür: Vorsatz (+).
2. Gegenansicht: Für X sei die Tat fehlgegangen wie bei der aberratio ictus. Es bliebe nur versuchte Anstiftung; § 30 I StGB erfasst aber nur Verbrechen, § 223 StGB ist Vergehen (§ 12 II StGB). X wäre insoweit straflos, es bliebe § 229 StGB.
3. Entscheidung nötig, die Ergebnisse unterscheiden sich. Für 1.: X überlässt T die Auswahl des Opfers vor Ort und trägt damit das Risiko einer Verwechslung; das angegriffene Rechtsgut ist dasselbe. Für 2.: X hatte allein O im Sinn, sonst müsste ihr auch jede weitere Verwechslung zugerechnet werden. Beides vertretbar.
III. Rechtswidrigkeit, Schuld (+).
Schwerpunkt: Wirkung des error in persona auf die Anstifterin.
Ergebnis: T nach § 223 I StGB; X nach §§ 223 I, 26 StGB (a.A. vertretbar).
Typische Fehler: error in persona und aberratio ictus verwechselt, Anstifterin vor dem Haupttäter geprüft, § 30 I StGB auf ein Vergehen angewendet, Streit ohne Bezug zum Sachverhalt dargestellt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-irrtum-pfefferspray', 'Der vermeintliche Überfall', 'straf', 'Strafrecht – Allgemeiner Teil', 'examen', 'A geht nachts allein nach Hause. Hinter ihr nähern sich schnelle Schritte. Als sie sich umdreht, greift ein Mann gerade in seine Jacke. A glaubt, er wolle ein Messer ziehen und sie überfallen, und sprüht ihm Pfefferspray ins Gesicht.
Tatsächlich wollte O ihr das Portemonnaie zurückgeben, das sie kurz zuvor verloren hatte. Er hatte ihr mehrmals laut „Sie haben etwas verloren!“ nachgerufen. Das hätte A hören können, wenn sie genauer hingehört hätte.
O hat mehrere Stunden lang starke Augenschmerzen und stellt Strafantrag.', 'Hat sich A wegen Körperverletzung strafbar gemacht? § 224 StGB ist nicht zu prüfen.', array['koerperliche_misshandlung','notwehr','erlaubnistatbestandsirrtum','fahrlaessigkeitsdelikt']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-irrtum-pfefferspray', to_jsonb('A. § 223 I StGB
I. Tatbestand: körperliche Misshandlung und Gesundheitsschädigung durch das Spray (+), Vorsatz (+).
II. Rechtswidrigkeit: Notwehr, § 32 StGB? O greift nicht an, objektiv keine Notwehrlage (-). Die Tat ist rechtswidrig.
III. Erlaubnistatbestandsirrtum (Standort je nach Ansicht, üblich vor oder in der Schuld)
1. Liegt er vor? A stellt sich einen Sachverhalt vor, der sie rechtfertigen würde, wenn er vorläge. Hypothetische Notwehr vollständig prüfen:
 a) Vorgestellter gegenwärtiger rechtswidriger Angriff: Überfall mit Messer steht unmittelbar bevor (+).
 b) Erforderlich: Pfefferspray geeignet und gegenüber einem Messerangriff ein mildes Mittel (+). Geboten (+).
 c) Verteidigungswille (+).
2. Rechtsfolge, umstritten:
 a) Strenge Schuldtheorie: jeder Irrtum über die Rechtswidrigkeit ist Verbotsirrtum, § 17 StGB. Hier vermeidbar, A wäre aus Vorsatzdelikt strafbar.
 b) Lehre von den negativen Tatbestandsmerkmalen: § 16 I 1 StGB direkt, kein Vorsatz.
 c) Eingeschränkte Schuldtheorie: § 16 I 1 StGB analog, das Vorsatzunrecht entfällt.
 d) Rechtsfolgenverweisende eingeschränkte Schuldtheorie: Vorsatz bleibt, die Vorsatzschuld entfällt, Rechtsfolge wie § 16 I 1 StGB.
3. Entscheidung nur gegen a) nötig, b) bis d) führen zum gleichen Ergebnis. Gegen a): A will sich rechtstreu verhalten und irrt über Tatsachen, nicht über Recht und Unrecht; das entspricht dem Tatumstandsirrtum.
Ergebnis A: § 223 I StGB (-).
B. § 229 StGB (§ 16 I 2 StGB)
1. Erfolg und Kausalität (+).
2. Objektive Sorgfaltspflichtverletzung und Vorhersehbarkeit: O hat mehrmals laut gerufen, bei sorgfältigem Hinhören wäre der Irrtum vermeidbar gewesen (+). Zurechnung (+).
3. Rechtswidrigkeit (+), Schuld mit subjektiver Sorgfaltspflichtverletzung (+). Strafantrag, § 230 I StGB (+).
Ergebnis B: (+).
Schwerpunkt: hypothetische Notwehrprüfung und Rechtsfolge des Irrtums.
Ergebnis: A ist nur nach § 229 StGB strafbar.
Typische Fehler: Notwehr wegen der Vorstellung der A bejaht, hypothetische Rechtfertigung nicht vollständig geprüft, mit dem Erlaubnisirrtum (§ 17 StGB) verwechselt, § 229 StGB vergessen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-fahrlaessigkeit-radfahrerin', 'Zu dicht überholt', 'straf', 'Strafrecht – Allgemeiner Teil', 'examen', 'Lkw-Fahrer L überholt innerorts die Radfahrerin O. Er hält nur 75 cm Abstand, vorgeschrieben sind 1,50 m.
O ist stark betrunken. Sie erschrickt, reißt den Lenker herum und gerät mit den Beinen unter ein Hinterrad. Beide Beine sind gebrochen.
Ein Gutachten ergibt: Wegen ihrer Trunkenheit hätte O möglicherweise genauso reagiert, wenn L den vorgeschriebenen Abstand eingehalten hätte.', 'Hat sich L nach § 229 StGB strafbar gemacht?', array['fahrlaessigkeitsdelikt','objektive_zurechnung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-fahrlaessigkeit-radfahrerin', to_jsonb('§ 229 StGB
I. Tatbestand
1. Erfolg: Körperverletzung der O, beide Beine gebrochen (+).
2. Handlung und Kausalität: Ohne das Überholen wäre der Unfall in seiner konkreten Gestalt entfallen (+). Dass es bei korrektem Abstand vielleicht auch so gekommen wäre, ist ein hypothetischer Verlauf und ändert an der Kausalität nichts.
3. Objektive Sorgfaltspflichtverletzung: Mindestabstand von 1,50 m innerorts nach § 5 IV 3 StVO unterschritten (+). Objektive Vorhersehbarkeit: Schreckreaktionen von Radfahrenden sind bei dichtem Überholen naheliegend (+).
4. Objektive Zurechnung: Pflichtwidrigkeitszusammenhang. Hat sich gerade die Pflichtverletzung im Erfolg verwirklicht?
 a) Vermeidbarkeitstheorie (Rechtsprechung, h.L.): Zurechnung nur, wenn der Erfolg bei pflichtgemäßem Verhalten mit an Sicherheit grenzender Wahrscheinlichkeit ausgeblieben wäre. Laut Gutachten offen; Zweifel wirken für den Angeklagten, in dubio pro reo: (-).
 b) Risikoerhöhungslehre: Es genügt, dass L das Risiko gegenüber dem erlaubten Maß deutlich erhöht hat. Halber Abstand: (+).
 c) Entscheidung: Gegen b) spricht, dass ein Verletzungsdelikt so zum Gefährdungsdelikt wird und der Zweifelssatz leerläuft. Für b) spricht, dass der Verkehrsschutz sonst gerade gegenüber geschwächten Personen versagt. Mit guter Begründung beides vertretbar, naheliegend a).
Ergebnis nach a): Der Erfolg ist L nicht zuzurechnen.
Schwerpunkt: rechtmäßiges Alternativverhalten.
Ergebnis: nach h.M. nicht strafbar nach § 229 StGB (a.A. vertretbar).
Typische Fehler: Kausalität statt Zurechnung verneint, Mitverschulden der O verrechnet (im Strafrecht gibt es keine Verschuldenskompensation), Zweifelssatz nicht angewendet, Sorgfaltspflichtverletzung ohne Norm behauptet.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-sachbeschaedigung-garagentor', 'Das bemalte Garagentor', 'straf', 'Strafrecht – Eigentumsdelikte', 'anfaenger', 'T ärgert sich über das kahle weiße Garagentor seiner Nachbarin N. In der Nacht besprüht er es ohne ihr Wissen mit einem großen bunten Schriftzug.
Das Tor funktioniert weiterhin einwandfrei. Die Farbe lässt sich nur mit einem Spezialreiniger entfernen, bleibende Schäden entstehen dabei nicht. Eine Fachfirma verlangt dafür 350 €.
T wusste, dass N die Bemalung nicht wollte, hält sie aber für eine Verschönerung. N stellt Strafantrag.', 'Hat sich T nach § 303 StGB strafbar gemacht?', array['fremdheit','sachbeschaedigung']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-sachbeschaedigung-garagentor', to_jsonb('A. § 303 I StGB
1. Fremde Sache: Garagentor der N, auch unbewegliche Sachen sind erfasst (+).
2. Beschädigen = nicht ganz unerhebliche Verletzung der Substanz oder Beeinträchtigung der bestimmungsgemäßen Brauchbarkeit. Die Farbe lässt sich ohne bleibende Schäden entfernen, Substanz (-). Das Tor funktioniert, Brauchbarkeit (-). Eine bloße Veränderung des Aussehens genügt für Absatz 1 nach h.M. nicht; dafür gibt es Absatz 2.
Ergebnis A: (-).
B. § 303 II StGB
I. Objektiver Tatbestand
1. Fremde Sache (+).
2. Veränderung des Erscheinungsbilds: großer bunter Schriftzug auf weißem Tor (+).
3. Nicht nur unerheblich: auffällig und großflächig (+).
4. Nicht nur vorübergehend: Die Farbe verschwindet nicht von selbst und lässt sich nur mit Spezialreiniger und einigem Aufwand beseitigen (+). Abgrenzung: Kreide oder ein leicht ablösbarer Zettel.
5. Unbefugt: ohne Einverständnis der N und ohne sonstige Erlaubnis (+).
II. Subjektiv: Vorsatz bezüglich aller Merkmale. T weiß, dass N das nicht will; dass er es schön findet, ist ein unbeachtliches Motiv (+).
III. Rechtswidrigkeit: Kunstfreiheit gibt kein Recht, fremdes Eigentum zu benutzen (+). Schuld (+).
IV. Strafantrag, § 303c StGB (+).
Schwerpunkt: Beschädigen in Absatz 1 und Dauerhaftigkeit in Absatz 2.
Ergebnis: strafbar nach § 303 II StGB.
Typische Fehler: Absatz 1 und 2 nicht getrennt geprüft, Beschädigen ohne Definition bejaht, das Merkmal „unbefugt“ übergangen, Motiv und Vorsatz vermischt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-raub-handtasche', 'Die entrissene Handtasche', 'straf', 'Strafrecht – Eigentumsdelikte', 'fortgeschritten', 'T fährt mit dem Fahrrad von hinten auf die Fußgängerin O zu. Ihre Handtasche hängt lose über der Schulter. T reißt sie im Vorbeifahren so schnell an sich, dass O erst reagiert, als er schon mehrere Meter weiter ist. Er will Tasche und Inhalt behalten.
Abwandlung: O bemerkt T rechtzeitig und hält die Tasche mit beiden Händen fest. T zerrt daran, bis O stürzt und loslassen muss, und fährt mit der Tasche davon.', 'Wie hat sich T im Ausgangsfall und in der Abwandlung nach den §§ 242, 249 StGB strafbar gemacht?', array['wegnahme','zueignungsabsicht','raubgewalt']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-raub-handtasche', to_jsonb('Ausgangsfall
A. § 249 I StGB
1. Wegnahme einer fremden beweglichen Sache (+).
2. Raubmittel: Gewalt gegen eine Person = körperlich wirkender Zwang, der geleisteten oder erwarteten Widerstand überwinden soll. T nutzt Überraschung und Schnelligkeit; O kommt gar nicht dazu, Widerstand zu leisten. List und Tempo prägen die Tat, nicht Kraft gegen die Person (-). Eine Drohung liegt nicht vor.
Ergebnis: (-).
B. § 242 I StGB
1. Fremde bewegliche Sache (+). Wegnahme: Gewahrsam der O an der am Körper getragenen Tasche, Bruch ohne ihren Willen, neuer Gewahrsam des T mit dem Wegfahren (+).
2. Vorsatz und Zueignungsabsicht bezüglich Tasche und Inhalt (+). Rechtswidrigkeit, Schuld (+).
Ergebnis: § 242 I StGB (+).
Abwandlung: § 249 I StGB
1. Gewalt gegen eine Person: O hält fest, leistet also Widerstand. Das Zerren bis zum Sturz wirkt körperlich auf sie ein und überwindet diesen Widerstand (+).
2. Wegnahme: nach dem äußeren Erscheinungsbild nimmt T, O gibt nicht (Rechtsprechung). Auch nach der Literatur, die für §§ 253, 255 StGB eine Vermögensverfügung verlangt, liegt keine Weggabe vor. Wegnahme (+), kein Streitentscheid nötig.
3. Verknüpfung: T setzt die Gewalt ein, um wegnehmen zu können (Finalzusammenhang) (+).
4. Vorsatz, Zueignungsabsicht (+). Rechtswidrigkeit, Schuld (+).
Ergebnis: § 249 I StGB (+); §§ 242 und 240 StGB treten zurück.
Schwerpunkt: Gewaltbegriff und Finalzusammenhang.
Ergebnis: Ausgangsfall § 242 I StGB, Abwandlung § 249 I StGB.
Typische Fehler: Jedes schnelle Entreißen als Gewalt gewertet, Finalzusammenhang nicht geprüft, Abgrenzung zur räuberischen Erpressung übersehen, § 242 StGB im Ausgangsfall vergessen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-betrug-konzertkarten', 'Karten, die es nicht gibt', 'straf', 'Strafrecht – Vermögensdelikte', 'fortgeschritten', 'T bietet online zwei Karten für ein ausverkauftes Konzert zum Preis von 240 € an. Er besitzt keine Karten und will auch keine besorgen.
Auf Nachfrage schickt er O ein Foto von Karten, das er im Internet gefunden hat, und verspricht den Versand, sobald das Geld da ist.
O ist etwas misstrauisch, hält das Angebot am Ende aber für echt genug und überweist. T meldet sich nicht mehr und behält das Geld.', 'Hat sich T nach § 263 I StGB strafbar gemacht?', array['betrug']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-betrug-konzertkarten', to_jsonb('§ 263 I StGB
I. Objektiver Tatbestand
1. Täuschung über Tatsachen: Tatsachen sind dem Beweis zugängliche Zustände oder Vorgänge der Gegenwart oder Vergangenheit, auch innere. T täuscht ausdrücklich über den Besitz der Karten (äußere Tatsache) und über seinen Willen zu liefern (innere Tatsache) (+).
2. Irrtum = Fehlvorstellung über Tatsachen. O hatte Zweifel. Nach h.M. genügt es, dass er die behauptete Tatsache für möglicherweise wahr hält und deshalb verfügt; das Strafrecht schützt auch Leichtgläubige. Gegenansicht: Wer konkrete Zweifel hat und sich nicht absichert, sei nicht schutzwürdig. Dagegen sprechen Wortlaut und Zweck. Irrtum (+).
3. Vermögensverfügung = jedes Handeln, Dulden oder Unterlassen, das sich unmittelbar vermögensmindernd auswirkt: Überweisung (+), durch den Irrtum verursacht (+).
4. Vermögensschaden: Gesamtsaldierung vor und nach der Verfügung. 240 € sind weg, der Anspruch gegen T, der weder liefern noch zurückzahlen will, ist wertlos. Schaden 240 € (+).
II. Subjektiver Tatbestand
1. Vorsatz (+).
2. Absicht rechtswidriger Bereicherung: T will das Geld behalten. Stoffgleich, denn sein Vorteil ist die Kehrseite des Schadens (+). Kein Anspruch auf das Geld, rechtswidrig und vom Vorsatz umfasst (+).
III. Rechtswidrigkeit, Schuld (+).
Schwerpunkt: Irrtum trotz Zweifeln, Schaden.
Ergebnis: strafbar nach § 263 I StGB.
Typische Fehler: Irrtum wegen des Misstrauens vorschnell verneint, Verfügung und Schaden zusammengezogen, innere Tatsache übersehen, Stoffgleichheit vergessen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('stgb-urkunde-attest', 'Aus der 3 wird eine 8', 'straf', 'Strafrecht – Urkundendelikte', 'fortgeschritten', 'S hat am 8. Juni eine Klausur versäumt. Von einer Erkältung in der Woche davor besitzt sie noch ein ärztliches Attest, das ihr Prüfungsunfähigkeit für den 3. Juni bescheinigt.
Mit einem schwarzen Stift macht sie aus der 3 eine 8 und gibt das Original im Prüfungsamt ab, damit ihr der Fehlversuch erspart bleibt. Dort fällt niemandem etwas auf.
Abwandlung: S lässt das Original unverändert, ändert das Datum nur auf einer Fotokopie und gibt diese ab. Dass es eine Kopie ist, sieht man sofort.', 'Hat sich S im Ausgangsfall und in der Abwandlung nach § 267 I StGB strafbar gemacht? §§ 277 bis 279 StGB sind nicht zu prüfen.', array['urkunde']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('stgb-urkunde-attest', to_jsonb('Ausgangsfall: § 267 I StGB
I. Objektiver Tatbestand
1. Urkunde = verkörperte menschliche Gedankenerklärung (Perpetuierungsfunktion), die zum Beweis im Rechtsverkehr geeignet und bestimmt ist (Beweisfunktion) und ihren Aussteller erkennen lässt (Garantiefunktion). Das Attest ist eine schriftliche Erklärung des Arztes, beweist die Prüfungsunfähigkeit und nennt ihn als Aussteller (+). Es ist echt, denn die Erklärung stammt vom Arzt.
2. Verfälschen einer echten Urkunde (Var. 2) = nachträgliche Veränderung der Beweisrichtung, sodass der Eindruck entsteht, der Aussteller habe die Erklärung so abgegeben. Aus dem 3. wird der 8. Juni, scheinbar vom Arzt bescheinigt (+).
3. Gebrauchen (Var. 3) = der Wahrnehmung des zu Täuschenden zugänglich machen: Abgabe im Prüfungsamt (+). Dass dort niemand etwas bemerkt, ist ohne Bedeutung.
II. Subjektiver Tatbestand: Vorsatz; zur Täuschung im Rechtsverkehr, das Prüfungsamt soll den Fehlversuch streichen (+).
III. Rechtswidrigkeit, Schuld (+).
Verfälschen und Gebrauchen nach einheitlichem Plan bilden eine Tat.
Ergebnis: (+).
Abwandlung: § 267 I StGB
1. Ist die Fotokopie eine Urkunde? Sie gibt nur wieder, was an anderer Stelle verkörpert ist, und lässt nicht erkennen, wer für die Richtigkeit der Wiedergabe einsteht. Als Kopie erkennbar, also nach h.M. keine Urkunde (-). Anders nur, wenn sie als angebliches Original auftreten soll.
2. Verfälschen einer echten Urkunde: Das Original blieb unverändert (-).
3. Gebrauchen einer verfälschten Urkunde durch Vorlage einer Kopie: setzt voraus, dass es ein unechtes oder verfälschtes Original gibt (-).
Ergebnis: (-).
Schwerpunkt: Urkundenbegriff und seine drei Funktionen.
Ergebnis: Ausgangsfall strafbar nach § 267 I Var. 2 und 3 StGB, Abwandlung nicht.
Typische Fehler: Urkundenbegriff nur genannt, nicht subsumiert; unechte Urkunde und inhaltlich falsche Erklärung (schriftliche Lüge) verwechselt; Fotokopie pauschal als Urkunde behandelt; Täuschungserfolg verlangt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-versammlung', 'Die spontane Demo', 'oeffentlich', 'Öffentliches Recht – Grundrechte', 'fortgeschritten', 'Studierende, alle deutsche Staatsangehörige, versammeln sich spontan vor dem Rathaus, um gegen eine kurzfristig beschlossene Gebührenerhöhung zu protestieren. Eine Anmeldung erfolgte nicht.
Die Polizei löst die friedliche Versammlung allein wegen der fehlenden Anmeldung auf.', 'Ist die Versammlungsfreiheit (Art. 8 I GG) der Studierenden verletzt?', array['versammlung_schutzbereich','grundrechtseingriff','verhaeltnismaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-versammlung', to_jsonb('Art. 8 I GG
1. Schutzbereich
 a) Persönlich: Deutsche (+).
 b) Sachlich: Versammlung = örtliche Zusammenkunft mehrerer Personen zur gemeinschaftlichen, auf die Teilhabe an der öffentlichen Meinungsbildung gerichteten Erörterung oder Kundgebung: Protest gegen Gebühren (+). Friedlich und ohne Waffen (+).
2. Eingriff: Auflösung = klassischer Eingriff (+).
3. Rechtfertigung
 a) Schranke: Gesetzesvorbehalt für Versammlungen unter freiem Himmel, Art. 8 II GG. Rechtsgrundlage: § 15 III VersG oder das Versammlungsgesetz des Landes; danach kann eine nicht angemeldete Versammlung aufgelöst werden. Anmeldepflicht: § 14 I VersG, 48 Stunden vor Bekanntgabe.
 b) Anwendung im Einzelfall, Auslegung im Licht des Art. 8 I GG (BVerfGE 69, 315, Brokdorf): Spontanversammlungen entstehen aus aktuellem Anlass ohne Veranstalter und Vorlauf; eine Anmeldung ist gar nicht möglich, die Pflicht entfällt. Das bloße Fehlen der Anmeldung rechtfertigt auch sonst keine schematische Auflösung.
 c) Verhältnismäßigkeit: Eine unmittelbare Gefahr für die öffentliche Sicherheit ist nicht ersichtlich, die Auflösung ist das schärfste Mittel; mildere wie Kontakt oder Auflagen kamen in Betracht (-).
Schwerpunkt: Spontanversammlung und Anmeldepflicht.
Ergebnis: Verletzung (+).
Typische Fehler: Spontanversammlung übersehen, Verhältnismäßigkeit nur behauptet, Schutzbereich ohne Definition, Ermessen („kann“) im Versammlungsgesetz nicht beachtet.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-handlungsfreiheit-helm', 'Die Helmpflicht', 'oeffentlich', 'Öffentliches Recht – Grundrechte', 'anfaenger', 'Der Bundestag beschließt ein Gesetz, das formell ordnungsgemäß zustande kommt: Wer Pedelec fährt, muss einen Helm tragen, sonst droht ein Bußgeld von 25 €.
Begründet wird das mit der steigenden Zahl schwerer Kopfverletzungen und der Belastung von Rettungsdiensten und Krankenkassen.
A fährt jeden Tag mit dem Pedelec zur Arbeit. Er findet Helme lästig und meint, es gehe den Staat nichts an, wenn er nur sich selbst gefährde.', 'Verletzt die Helmpflicht A in einem Grundrecht?', array['handlungsfreiheit','grundrechtseingriff','verhaeltnismaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-handlungsfreiheit-helm', to_jsonb('I. Einschlägiges Grundrecht: Spezielle Freiheitsrechte sind nicht betroffen. Art. 12 I GG (-), der Arbeitsweg gehört nicht zur Berufstätigkeit und der Helm hat keinen Berufsbezug. Es bleibt die allgemeine Handlungsfreiheit, Art. 2 I GG, als Auffanggrundrecht.
II. Schutzbereich: Nach h.M. jedes menschliche Tun und Unterlassen, nicht nur der Kern der Persönlichkeit. Auch Fahren ohne Helm und Selbstgefährdung sind geschützt (+).
III. Eingriff: Gebot mit Bußgeld, klassischer Eingriff (+).
IV. Rechtfertigung
1. Schranke: verfassungsmäßige Ordnung = alle Rechtsnormen, die formell und materiell mit der Verfassung vereinbar sind.
2. Formelle Verfassungsmäßigkeit: laut Sachverhalt (+).
3. Materielle Verfassungsmäßigkeit: Verhältnismäßigkeit
 a) Legitimer Zweck: Schutz vor schweren Verletzungen. Reiner Schutz eines Menschen vor sich selbst wäre heikel; hier geht es auch um Rettungsdienste, die für andere fehlen, und um die Kosten der Solidargemeinschaft (+).
 b) Geeignet: Helme verringern die Zahl und Schwere von Kopfverletzungen (+).
 c) Erforderlich: Aufklärung und Werbung sind milder, aber nicht gleich wirksam (+).
 d) Angemessen: geringe Belastung (Tragekomfort, 25 €) gegen Leben und Gesundheit (Art. 2 II 1 GG) und eine funktionierende Rettung (+).
Schwerpunkt: Verhältnismäßigkeit, darin der legitime Zweck.
Ergebnis: Eingriff gerechtfertigt, keine Verletzung.
Typische Fehler: Art. 2 I GG vor spezielleren Grundrechten geprüft, „verfassungsmäßige Ordnung“ zu eng verstanden, Zweck und Angemessenheit nur behauptet, Argument der Selbstgefährdung nicht aufgegriffen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-meinungsfreiheit-freibad', 'Das geschlossene Freibad', 'oeffentlich', 'Öffentliches Recht – Grundrechte', 'fortgeschritten', 'Auf Vorschlag von Bürgermeister B schließt die Stadt ihr einziges Freibad.
A kommentiert den Zeitungsbericht darüber im Internet: „Wer so etwas vorschlägt, hat im Rathaus nichts verloren. B ist eine glatte Fehlbesetzung und hat von Jugendpolitik keinen blassen Schimmer.“
Das Strafgericht verurteilt A wegen Beleidigung (§ 185 StGB) zu einer Geldstrafe. In den Gründen heißt es dazu nur, die Äußerung verletze B in seiner Ehre und sei deshalb strafbar. Rechtsmittel bleiben erfolglos.', 'Verletzt die Verurteilung A in seinem Grundrecht aus Art. 5 I 1 GG?', array['meinungsfreiheit','grundrechtseingriff','verhaeltnismaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-meinungsfreiheit-freibad', to_jsonb('I. Schutzbereich: Meinung = Äußerung, die durch Elemente der Stellungnahme, des Dafürhaltens geprägt ist, unabhängig davon, ob sie begründet, scharf oder verletzend ist. „Fehlbesetzung“, „keinen blassen Schimmer“: Werturteile, kein beweisbarer Tatsachenkern (+). Meinungsfreiheit gilt für jeden, auch im Internet (+).
II. Eingriff: strafgerichtliche Verurteilung (+).
III. Rechtfertigung
1. Schranke: Art. 5 II GG, allgemeine Gesetze und Recht der persönlichen Ehre. § 185 StGB richtet sich nicht gegen eine bestimmte Meinung, sondern schützt die Ehre schlechthin (+). Verfassungsmäßigkeit des § 185 StGB (+), knapp.
2. Anwendung im Einzelfall. Prüfungsmaßstab: nur spezifisches Verfassungsrecht, das Bundesverfassungsgericht ist keine Superrevisionsinstanz. Wechselwirkungslehre: § 185 StGB ist selbst im Licht der Meinungsfreiheit auszulegen.
 a) Grundsatz: Abwägung zwischen Meinungsfreiheit und Ehre im konkreten Fall, im Strafrecht über § 193 StGB (Wahrnehmung berechtigter Interessen).
 b) Ausnahmsweise entbehrlich bei Angriff auf die Menschenwürde, Formalbeleidigung oder Schmähkritik. Schmähkritik liegt nur vor, wenn die Herabsetzung der Person jeden Sachbezug verdrängt. Hier geht es erkennbar um die Schließung des Freibads (-).
 c) Eine Abwägung war also nötig, das Gericht hat keine vorgenommen. Schon das ist ein Verfassungsverstoß.
 d) Ergebnis der Abwägung: Machtkritik an einem Amtsträger zu einem öffentlichen Thema, zugespitzt, aber ohne Angriff auf die Privatsphäre; B hat sich der öffentlichen Auseinandersetzung gestellt. Meinungsfreiheit überwiegt.
Schwerpunkt: Schmähkritik und Abwägung.
Ergebnis: Verletzung (+).
Typische Fehler: scharfe Kritik aus dem Schutzbereich ausgeschlossen, Schmähkritik zu weit verstanden, Wechselwirkungslehre genannt, aber nicht angewendet, fehlende Abwägung des Gerichts übersehen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-berufsfreiheit-fahrschule', 'Zu viele Fahrschulen', 'oeffentlich', 'Öffentliches Recht – Grundrechte', 'fortgeschritten', 'Ein neues Bundesgesetz bestimmt: Eine Fahrschule darf nur noch eröffnen, wer nachweist, dass dafür im Landkreis ein Bedarf besteht. So sollen die vorhandenen Betriebe vor Konkurrenz geschützt und damit die Qualität der Ausbildung gesichert werden.
F ist Deutsche und erfüllt alle fachlichen Voraussetzungen. Trotzdem darf sie nicht eröffnen, weil es im Landkreis schon genug Fahrschulen gibt.
Das Gesetz ist formell verfassungsgemäß.', 'Verletzt die Bedarfsregelung F in ihrem Grundrecht aus Art. 12 I GG?', array['berufsfreiheit','grundrechtseingriff','verhaeltnismaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-berufsfreiheit-fahrschule', to_jsonb('I. Schutzbereich
1. Persönlich: F ist Deutsche (+).
2. Sachlich: Beruf = auf Dauer angelegte Tätigkeit, die der Schaffung und Erhaltung einer Lebensgrundlage dient (+). Art. 12 I GG schützt Berufswahl und Berufsausübung als einheitliches Grundrecht.
II. Eingriff: Das Verbot, ohne Bedarfsnachweis zu eröffnen, regelt den Berufszugang gezielt und unmittelbar (+).
III. Rechtfertigung
1. Schranke: Der Regelungsvorbehalt des Art. 12 I 2 GG gilt wegen des einheitlichen Schutzbereichs auch für die Berufswahl.
2. Verhältnismäßigkeit, geordnet nach der Drei-Stufen-Lehre
 a) Einordnung: Stufe 1 regelt das Wie (Berufsausübung), Stufe 2 knüpft an persönliche Eigenschaften an, etwa Prüfungen (subjektive Zulassung), Stufe 3 an Umstände, die der Einzelne nicht beeinflussen kann (objektive Zulassung). Der Bedarf liegt außerhalb des Einflusses der F: Stufe 3. Zulässig nur zur Abwehr nachweisbarer oder höchstwahrscheinlicher schwerer Gefahren für ein überragend wichtiges Gemeinschaftsgut.
 b) Legitimer Zweck: Schutz vorhandener Betriebe vor Konkurrenz ist für sich kein legitimer Zweck. Gute Ausbildung und damit Verkehrssicherheit (+).
 c) Geeignet: zweifelhaft, ob weniger Wettbewerb die Ausbildung verbessert; mit dem Einschätzungsspielraum des Gesetzgebers noch vertretbar.
 d) Erforderlich: fachliche Anforderungen, Prüfungen und Kontrollen der Fahrschulen sind milder und mindestens gleich wirksam (-).
 e) Jedenfalls nicht angemessen: Schwere Gefahren durch zusätzliche Fahrschulen sind nicht nachgewiesen (-).
Schwerpunkt: Einordnung in die Stufen und Erforderlichkeit.
Ergebnis: Verletzung (+).
Typische Fehler: Bedarfsprüfung als subjektive Zulassungsvoraussetzung eingeordnet, Konkurrenzschutz als legitimen Zweck hingenommen, Drei-Stufen-Lehre neben statt innerhalb der Verhältnismäßigkeit geprüft, Deutschengrundrecht nicht angesprochen.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-kunstfreiheit-roman', 'Der Ex-Freund im Roman', 'oeffentlich', 'Öffentliches Recht – Grundrechte', 'examen', 'Autorin S veröffentlicht einen Roman über das Ende einer Liebe.
Die Hauptfigur Jonas hat den seltenen Beruf, den Wohnort und die auffällige Narbe ihres früheren Partners P. Freunde und Kollegen erkennen P sofort. Das Buch schildert intime Einzelheiten der Beziehung und eine schwere Krankheit, über die P nie öffentlich gesprochen hat.
P klagt vor den Zivilgerichten und erreicht, dass der Roman nicht mehr verbreitet werden darf. S verweist auf das Vorwort, in dem steht, alles sei frei erfunden.', 'Verletzt das Verbot S in ihrer Kunstfreiheit (Art. 5 III 1 GG)?', array['kunstfreiheit','grundrechtseingriff','verhaeltnismaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-kunstfreiheit-roman', to_jsonb('I. Schutzbereich
1. Kunst: formaler Kunstbegriff (Werktyp Roman), materialer Kunstbegriff (freie schöpferische Gestaltung, in der Eindrücke und Erlebnisse zur Anschauung gebracht werden), offener Kunstbegriff (vielfältige Deutbarkeit). Nach allen (+), kein Streitentscheid.
2. Geschützt sind Werkbereich (Schreiben) und Wirkbereich (Verbreiten) (+).
II. Eingriff: gerichtliches Verbreitungsverbot; die Zivilgerichte sind nach Art. 1 III GG gebunden (+).
III. Rechtfertigung
1. Schranke: Art. 5 III GG hat keinen Gesetzesvorbehalt, Art. 5 II GG gilt nicht entsprechend. Nur verfassungsimmanente Schranken: allgemeines Persönlichkeitsrecht des P, Art. 2 I in Verbindung mit Art. 1 I GG, umgesetzt durch §§ 1004 I 2, 823 I BGB analog.
2. Praktische Konkordanz, kunstspezifische Betrachtung
 a) Vermutung für die Fiktionalität eines Romans; Leser dürfen nicht jede Schilderung für wahr halten.
 b) Je stärker Figur und reale Person übereinstimmen, desto schwerer wiegt die Beeinträchtigung. Und je mehr besonders geschützte Bereiche betroffen sind, desto stärker muss verfremdet werden.
 c) Hier: P ist für viele erkennbar (Beruf, Wohnort, Narbe). Betroffen sind Intimsphäre und Gesundheit. Das Vorwort ändert wenig, denn die Leser im Umfeld können Erfundenes und Erlebtes nicht trennen, und S verfremdet gerade nicht.
 d) Verhältnismäßigkeit des vollständigen Verbots: Schwärzung oder Änderung einzelner Stellen als milderes Mittel? Wenn die Passagen das Buch tragen, ist es nicht Aufgabe der Gerichte, einen neuen Text zu schreiben. Gegenargument: Ein Totalverbot trifft die Kunstfreiheit am härtesten und müsste letztes Mittel sein.
Schwerpunkt: verfassungsimmanente Schranken und Abwägung nach der Je-desto-Formel.
Ergebnis: Persönlichkeitsrecht überwiegt, keine Verletzung (a.A. mit guter Begründung vertretbar, vor allem beim Totalverbot).
Typische Fehler: Schranke des Art. 5 II GG angewendet, Kunstbegriff nicht oder zu lang erörtert, Wirkbereich übersehen, Abwägung ohne die konkreten Merkmale des Falls.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-gesetzgebung-ladenschluss', 'Einkaufen bis Mitternacht', 'oeffentlich', 'Öffentliches Recht – Staatsorganisationsrecht', 'anfaenger', 'Der Bundestag beschließt mit großer Mehrheit ein Gesetz, nach dem Geschäfte in ganz Deutschland von Montag bis Samstag bis 24 Uhr öffnen dürfen.
In der Begründung heißt es, der Handel gehöre zum Recht der Wirtschaft, und unterschiedliche Öffnungszeiten in den Ländern verwirrten die Kundschaft.
Eingebracht hat den Entwurf die Bundesregierung, nachdem der Bundesrat dazu Stellung nehmen konnte. Nach dem Gesetzesbeschluss ruft der Bundesrat den Vermittlungsausschuss nicht an. Das Gesetz wird gegengezeichnet, vom Bundespräsidenten ausgefertigt und im Bundesgesetzblatt verkündet.', 'Ist das Gesetz formell verfassungsgemäß?', array['gesetzgebungskompetenz','gesetzgebungsverfahren']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-gesetzgebung-ladenschluss', to_jsonb('I. Gesetzgebungskompetenz
1. Grundsatz: Länder, Art. 30, 70 I GG. Der Bund braucht einen Kompetenztitel.
2. Ausschließliche Gesetzgebung, Art. 71, 73 I GG (-).
3. Konkurrierende Gesetzgebung, Art. 72, 74 I Nr. 11 GG: „Recht der Wirtschaft“ umfasst den Handel, aber ausdrücklich „ohne das Recht des Ladenschlusses“. Öffnungszeiten von Geschäften sind genau das. Der Titel trägt nicht (-). Auf die Erforderlichkeit nach Art. 72 II GG kommt es deshalb nicht mehr an.
4. Ungeschriebene Kompetenzen (Natur der Sache, Sachzusammenhang, Annex): Es genügt nicht, dass eine einheitliche Regelung praktisch wäre (-).
5. Art. 125a I GG lässt altes Bundesrecht zum Ladenschluss fortgelten, gibt dem Bund aber keine Befugnis für neue Regelungen in der Sache (nur für gute Bearbeitungen).
Der Bund ist nicht zuständig.
II. Verfahren (im Gutachten trotzdem kurz prüfen)
1. Einleitung: Vorlage der Bundesregierung, zuvor Zuleitung an den Bundesrat, Art. 76 I, II GG (+).
2. Beschluss des Bundestages, Art. 77 I 1 GG (+).
3. Bundesrat: Zustimmung nur, wo das Grundgesetz sie anordnet; hier nicht. Einspruchsgesetz. Der Bundesrat hat den Vermittlungsausschuss nicht angerufen, das Gesetz ist nach Art. 78 GG zustande gekommen (+).
III. Form: Gegenzeichnung, Ausfertigung, Verkündung, Art. 82 I 1 GG (+).
Schwerpunkt: Art. 74 I Nr. 11 GG vollständig lesen.
Ergebnis: formell verfassungswidrig, weil dem Bund die Gesetzgebungskompetenz fehlt.
Typische Fehler: Art. 74 I Nr. 11 GG nur bis „Handel“ gelesen, Zweckmäßigkeit mit Zuständigkeit verwechselt, Grundrechte (materielle Fragen) in die formelle Prüfung gezogen, Zustimmungs- und Einspruchsgesetz nicht unterschieden.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-verwaltungsakt-gaststaette', 'Die Sperrstunde', 'oeffentlich', 'Öffentliches Recht – Verwaltungsrecht', 'anfaenger', 'Die zuständige Behörde ordnet gegenüber Wirt W per Bescheid an, dass seine Gaststätte wegen wiederholter Lärmbeschwerden ab sofort um 23 Uhr schließen muss.
W möchte wissen, wie er sich wehren kann und ob er überhaupt durch einen Verwaltungsakt betroffen ist.', 'Handelt es sich bei der Anordnung um einen Verwaltungsakt im Sinne von § 35 S. 1 VwVfG?', array['verwaltungsakt']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-verwaltungsakt-gaststaette', to_jsonb('§ 35 S. 1 VwVfG, Merkmale einzeln:
1. Behörde = jede Stelle, die Aufgaben der öffentlichen Verwaltung wahrnimmt, § 1 IV VwVfG (+).
2. Hoheitliche Maßnahme = einseitiges Handeln mit Erklärungsgehalt, nicht im Wege eines Vertrags: Anordnung per Bescheid (+).
3. Auf dem Gebiet des öffentlichen Rechts: Grundlage sind Normen des Gaststätten- und Immissionsschutzrechts, die nur den Staat berechtigen (Sonderrechtslehre) (+).
4. Regelung = Maßnahme, die auf die Setzung einer Rechtsfolge gerichtet ist: W muss um 23 Uhr schließen; mehr als ein bloßer Hinweis oder eine Auskunft (+).
5. Einzelfall: konkret-individuell, denn W und seine Gaststätte sind betroffen; Abgrenzung zur Rechtsnorm (+).
6. Unmittelbare Rechtswirkung nach außen: Die Rechtsfolge trifft W, der außerhalb der Verwaltung steht (+).
Folge für den Rechtsschutz (nur ein Satz, nicht gefragt): Widerspruch, soweit im Land vorgesehen, und Anfechtungsklage, § 42 I Alt. 1 VwGO; bei Anordnung der sofortigen Vollziehung Eilantrag nach § 80 V VwGO.
Schwerpunkt: Regelung und Außenwirkung.
Ergebnis: Verwaltungsakt (+).
Typische Fehler: Merkmale nur aufgezählt und nicht definiert, Regelung vom bloßen Hinweis nicht abgegrenzt, Allgemeinverfügung (§ 35 S. 2 VwVfG) unnötig breit erörtert, Rechtmäßigkeit geprüft, obwohl nicht gefragt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-ermessen-infostand', 'Kein Platz für den Verein', 'oeffentlich', 'Öffentliches Recht – Verwaltungsrecht', 'fortgeschritten', 'Der Verein V möchte am Samstag auf dem Marktplatz der Stadt S einen Infostand zum Radverkehr aufbauen.
Nach dem Straßengesetz des Landes braucht er dafür eine Sondernutzungserlaubnis, über die die Stadt nach Ermessen entscheidet. Solche Stände lässt sie seit Jahren zu, solange die Rettungswege frei bleiben. Auch an diesem Samstag sind noch Plätze frei.
Den Antrag des V lehnt die Stadt trotzdem ab: Die verkehrspolitischen Ziele des Vereins seien überzogen und passten nicht zur Linie der Stadt.', 'Ist die Ablehnung rechtmäßig, und kann V die Erlaubnis verlangen?', array['verwaltungsakt','ermessen']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-ermessen-infostand', to_jsonb('A. Rechtmäßigkeit der Ablehnung
I. Rechtsgrundlage: Vorschrift des Landesstraßengesetzes über die Sondernutzung (Ermessen).
II. Formell: Zuständigkeit, Begründung nach § 39 I VwVfG (+). Eine Anhörung nach § 28 I VwVfG ist bei Ablehnung eines Antrags nach der Rechtsprechung nicht nötig, weil nicht in bestehende Rechte eingegriffen wird. (Es gilt jeweils das inhaltsgleiche Verfahrensgesetz des Landes.)
III. Materiell
1. Sondernutzung: Der Stand geht über den Gemeingebrauch hinaus (+), Erlaubnis nötig.
2. Ermessen, § 40 VwVfG; gerichtlich nur auf Fehler überprüfbar, § 114 S. 1 VwGO.
 a) Nichtgebrauch (-), die Stadt hat eine Entscheidung getroffen.
 b) Fehlgebrauch: Die Behörde muss sich am Zweck der Ermächtigung ausrichten. Bei der Sondernutzung sind das straßenbezogene Gründe: Sicherheit und Leichtigkeit des Verkehrs, Rettungswege, Ausgleich zwischen verschiedenen Nutzern. Die politischen Ziele des Vereins sind eine sachfremde Erwägung; zugleich verletzt die Stadt ihre Pflicht, Meinungen gleich zu behandeln, Art. 3 I und Art. 5 I 1 GG (+).
Ergebnis A: Ablehnung rechtswidrig.
B. Anspruch des V auf die Erlaubnis
1. Grundsätzlich nur Anspruch auf ermessensfehlerfreie Entscheidung.
2. Ermessensreduzierung auf null, wenn jede andere Entscheidung fehlerhaft wäre: Selbstbindung der Verwaltung durch ständige Praxis in Verbindung mit Art. 3 I GG. Stände werden zugelassen, wenn Rettungswege frei bleiben; ein sachlicher Grund für eine Abweichung fehlt, Plätze sind frei (+).
Ergebnis B: Anspruch (+). Klageart: Verpflichtungsklage, § 42 I Alt. 2 VwGO; ohne Reduzierung nur Bescheidungsurteil, § 113 V 2 VwGO.
Schwerpunkt: Ermessensfehlgebrauch und Selbstbindung.
Ergebnis: Ablehnung rechtswidrig, V kann die Erlaubnis verlangen.
Typische Fehler: eigenes Ermessen an die Stelle der Behörde gesetzt, Ermessensfehler nicht benannt, Anspruch auf Erlaubnis und Anspruch auf fehlerfreie Entscheidung nicht getrennt, Selbstbindung ohne Art. 3 I GG begründet.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-ruecknahme-zuschuss', 'Der Zuschuss für den Backofen', 'oeffentlich', 'Öffentliches Recht – Verwaltungsrecht', 'examen', 'Bäckerin B beantragt beim zuständigen Bundesamt einen Zuschuss von 8.000 € für einen sparsamen Backofen. Nach dem einschlägigen Bundesgesetz bekommen ihn nur Betriebe mit höchstens zehn Beschäftigten.
B gibt im Antrag richtig an, dass sie zwölf Personen beschäftigt. Der Sachbearbeiter übersieht das und bewilligt den Zuschuss.
B kauft den Ofen und gibt dafür das ganze Geld aus. Von der Grenze wusste sie nichts; weder das Antragsformular noch der Bescheid erwähnen sie.
Ein halbes Jahr nach der Auszahlung fällt der Fehler auf. Das Bundesamt hört B an und nimmt den Bescheid kurz darauf rückwirkend zurück.', 'Ist die Rücknahme des Bewilligungsbescheids rechtmäßig?', array['verwaltungsakt','ruecknahme_va','ermessen']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-ruecknahme-zuschuss', to_jsonb('I. Rechtsgrundlage: § 48 I VwVfG, denn der Bescheid könnte rechtswidrig sein. § 49 VwVfG gilt für rechtmäßige Verwaltungsakte. Bundesbehörde, also VwVfG des Bundes, § 1 I VwVfG.
II. Formelle Rechtmäßigkeit: Zuständigkeit (+), Anhörung, § 28 I VwVfG (+).
III. Materielle Rechtmäßigkeit
1. Rechtswidriger Verwaltungsakt: Bewilligung = Verwaltungsakt (+). Rechtswidrig, weil der Betrieb mit zwölf Beschäftigten die gesetzliche Grenze überschreitet (+).
2. Begünstigend, § 48 I 2 VwVfG: Rücknahme nur nach den Absätzen 2 bis 4. Einmalige Geldleistung: § 48 II VwVfG.
3. Vertrauensschutz, § 48 II 1 VwVfG
 a) Vertrauen auf den Bestand: B hat den Ofen gekauft (+).
 b) Ausschluss nach § 48 II 3 VwVfG? Nr. 1 keine Täuschung (-). Nr. 2 Angaben waren richtig und vollständig (-). Nr. 3 Kenntnis oder grob fahrlässige Unkenntnis der Rechtswidrigkeit: Formular und Bescheid nennen die Grenze nicht, B musste sie nicht kennen (-).
 c) Regelfall des § 48 II 2 VwVfG: Leistung verbraucht oder Vermögensdisposition getroffen, die nur unter unzumutbaren Nachteilen rückgängig zu machen ist: Kauf des Ofens (+).
 d) Abwägung mit dem öffentlichen Interesse an der Rücknahme (Gesetzmäßigkeit der Verwaltung, sparsamer Umgang mit Steuermitteln): Der Fehler liegt allein bei der Behörde, ein atypischer Fall ist nicht erkennbar. Vertrauen schutzwürdig (+).
 Der Bescheid darf nicht zurückgenommen werden.
4. Nur hilfsweise: Jahresfrist, § 48 IV 1 VwVfG, eingehalten; Ermessen, § 48 I 1 VwVfG.
Folge: Eine Erstattung nach § 49a I VwVfG scheidet aus.
Schwerpunkt: Vertrauensschutz nach § 48 II VwVfG, sauber in der Reihenfolge Vertrauen, Ausschluss, Regelfall, Abwägung.
Ergebnis: Rücknahme rechtswidrig.
Typische Fehler: Widerruf (§ 49 VwVfG) und Rücknahme verwechselt, § 48 II 3 VwVfG nach der Regelvermutung geprüft, Gesetzesverstoß genügen lassen, Jahresfrist als Schwerpunkt behandelt.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;
insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values ('oer-anfechtungsklage-gewerbe', 'Die Steuerschulden', 'oeffentlich', 'Öffentliches Recht – Verwaltungsrecht', 'examen', 'U betreibt einen Montagebetrieb. Seit über zwei Jahren gibt er keine Steuererklärungen ab und schuldet dem Finanzamt 60.000 €. Vereinbarte Raten zahlt er nicht, ein Konzept für die Sanierung hat er nicht.
Nach Anhörung untersagt ihm die zuständige Behörde die Ausübung seines Gewerbes. Der Widerspruch bleibt erfolglos. Zwei Wochen nach Zustellung des Widerspruchsbescheids erhebt U Klage beim zuständigen Verwaltungsgericht.
Kurz vor der mündlichen Verhandlung bezahlt er alle Schulden und meint, damit sei die Untersagung hinfällig.', 'Hat die Klage des U Erfolg?', array['verwaltungsakt','anfechtungsklage','verhaeltnismaessigkeit']::text[]) on conflict (id) do update set titel = excluded.titel, rechtsgebiet = excluded.rechtsgebiet, rechtsgebiet_detail = excluded.rechtsgebiet_detail, schwierigkeit = excluded.schwierigkeit, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;
insert into solution_sketches (case_id, gliederung, geprueft_von) values ('oer-anfechtungsklage-gewerbe', to_jsonb('Die Klage hat Erfolg, soweit sie zulässig und begründet ist.
A. Zulässigkeit
1. Verwaltungsrechtsweg, § 40 I 1 VwGO: Streitentscheidend ist § 35 GewO, öffentlich-rechtlich, nichtverfassungsrechtlich (+).
2. Statthafte Klageart: Anfechtungsklage, § 42 I Alt. 1 VwGO; die Untersagung ist ein belastender Verwaltungsakt, § 35 S. 1 VwVfG (+).
3. Klagebefugnis, § 42 II VwGO: Adressat eines belastenden Verwaltungsakts, mögliche Verletzung von Art. 12 I GG, jedenfalls Art. 2 I GG (+).
4. Vorverfahren, §§ 68 ff. VwGO (+).
5. Klagefrist, § 74 I 1 VwGO: ein Monat nach Zustellung des Widerspruchsbescheids, zwei Wochen (+).
6. Übrige Voraussetzungen (§§ 61, 62, 78 VwGO) (+), knapp.
B. Begründetheit, § 113 I 1 VwGO: soweit der Verwaltungsakt rechtswidrig und U dadurch in seinen Rechten verletzt ist.
I. Rechtsgrundlage: § 35 I 1 GewO, gebundene Entscheidung („ist zu untersagen“).
II. Formell: Zuständigkeit, Anhörung, § 28 I VwVfG (+).
III. Materiell
1. Gewerbe = erlaubte, selbständige, auf Dauer und Gewinn angelegte Tätigkeit, die weder Urproduktion noch freier Beruf ist (+).
2. Unzuverlässig ist, wer nach dem Gesamteindruck seines Verhaltens nicht die Gewähr dafür bietet, sein Gewerbe künftig ordnungsgemäß zu betreiben. Hohe Steuerschulden, zwei Jahre keine Erklärungen, geplatzte Raten, kein Sanierungskonzept (+). Auf ein Verschulden kommt es nicht an.
3. Erforderlich zum Schutz der Allgemeinheit: Wer Abgaben dauerhaft schuldig bleibt, schadet ihr und verzerrt den Wettbewerb. Mildere Mittel (Ratenzahlung) sind gescheitert, verhältnismäßig (+).
4. Ändert die spätere Zahlung etwas? Maßgeblicher Zeitpunkt: Bei Verwaltungsakten mit Dauerwirkung sonst die letzte mündliche Verhandlung. Bei der Gewerbeuntersagung dagegen die letzte Behördenentscheidung, also der Widerspruchsbescheid, weil § 35 VI GewO für die Zeit danach ein eigenes Verfahren zur Wiedergestattung vorsieht. Die Zahlung bleibt außer Betracht.
Schwerpunkt: Unzuverlässigkeit und maßgeblicher Zeitpunkt.
Ergebnis: Klage zulässig, aber unbegründet. U muss die Wiedergestattung nach § 35 VI GewO beantragen.
Typische Fehler: maßgeblichen Zeitpunkt nicht erörtert, Ermessen geprüft, obwohl die Entscheidung gebunden ist, Zulässigkeit zu breit, Unzuverlässigkeit als Vorwurf statt als Prognose verstanden.'::text), null) on conflict (case_id) do update set gliederung = excluded.gliederung;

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

