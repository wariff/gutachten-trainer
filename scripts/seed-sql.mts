// Erzeugt supabase/seed.sql aus der Fallbibliothek und den Konzepten im Code und
// übernimmt dieselben Startdaten in supabase/setup.sql.
// Aufruf: npm run seed:sql. Danach in Supabase ausführen (SQL-Editor oder `supabase db reset`).
import { readFileSync, writeFileSync } from "node:fs";
import { FAELLE, fallMeta } from "../lib/faelle.ts";
import { KONZEPTE } from "../lib/konzepte.ts";
import { rechtsgebietVon } from "../lib/wissen/bausteine.ts";

const q = (s: string | null | undefined) => (s == null ? "null" : `'${s.replace(/'/g, "''")}'`);
const arr = (a: string[]) => `array[${a.map(q).join(",")}]::text[]`;
const neu = (...spalten: string[]) => spalten.map((s) => `${s} = excluded.${s}`).join(", ");

const zeilen = [
  "-- Automatisch erzeugt mit npm run seed:sql – nicht von Hand bearbeiten.",
  ...KONZEPTE.map((k) => `insert into concepts (id, rechtsgebiet, name, definition, merksatz) values (${q(k.id)}, ${q(k.rechtsgebiet)}, ${q(k.name)}, ${q(k.definition)}, ${q(k.merksatz)}) on conflict (id) do update set ${neu("rechtsgebiet", "name", "definition", "merksatz")};`),
  ...FAELLE.flatMap((f) => {
    const m = fallMeta(f.id);
    return [
      `insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values (${q(f.id)}, ${q(f.titel)}, ${q(rechtsgebietVon(f.rechtsgebiet))}, ${q(f.rechtsgebiet)}, ${q(m.schwierigkeit)}, ${q(f.sachverhalt)}, ${q(f.fallfrage)}, ${arr(m.konzepte)}) on conflict (id) do update set ${neu("titel", "rechtsgebiet", "rechtsgebiet_detail", "schwierigkeit", "sachverhalt", "fallfrage", "konzepte")};`,
      `insert into solution_sketches (case_id, gliederung, geprueft_von) values (${q(f.id)}, to_jsonb(${q(f.loesungsskizze)}::text), ${q(m.geprueftVon)}) on conflict (case_id) do update set ${neu("gliederung")};`,
    ];
  }),
];
const seed = zeilen.join("\n") + "\n";
writeFileSync("supabase/seed.sql", seed);

// setup.sql enthält Migrationen und Startdaten in einer Datei: den Abschnitt der Startdaten austauschen.
const ANFANG = "-- ===== supabase/seed.sql =====\n";
const setup = readFileSync("supabase/setup.sql", "utf8");
const von = setup.indexOf(ANFANG) + ANFANG.length;
const bis = setup.indexOf("-- ===== supabase/migrations/", von);
if (von < ANFANG.length || bis < 0) throw new Error("supabase/setup.sql: Abschnitt der Startdaten nicht gefunden");
writeFileSync("supabase/setup.sql", `${setup.slice(0, von)}${seed}\n${setup.slice(bis)}`);

console.log(`supabase/seed.sql und setup.sql: ${KONZEPTE.length} Konzepte, ${FAELLE.length} Fälle`);
