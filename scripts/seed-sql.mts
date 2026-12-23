// Erzeugt supabase/seed.sql aus der Fallbibliothek und den Konzepten im Code.
// Aufruf: npm run seed:sql – danach in Supabase (SQL-Editor oder `supabase db reset`) ausführen.
import { writeFileSync } from "node:fs";
import { FAELLE, FALL_META } from "../lib/faelle.ts";
import { KONZEPTE } from "../lib/konzepte.ts";

const q = (s: string | null | undefined) => (s == null ? "null" : `'${s.replace(/'/g, "''")}'`);
const arr = (a: string[]) => `array[${a.map(q).join(",")}]::text[]`;
const gebiet = (r: string) => (/straf/i.test(r) ? "straf" : /öffentlich|verwaltung|grundrecht/i.test(r) ? "oeffentlich" : "zivil");

const zeilen = [
  "-- Automatisch erzeugt mit npm run seed:sql – nicht von Hand bearbeiten.",
  ...KONZEPTE.map((k) => `insert into concepts (id, rechtsgebiet, name, definition, merksatz) values (${q(k.id)}, ${q(k.rechtsgebiet)}, ${q(k.name)}, ${q(k.definition)}, ${q(k.merksatz)}) on conflict (id) do update set name = excluded.name, definition = excluded.definition, merksatz = excluded.merksatz;`),
  ...FAELLE.flatMap((f) => {
    const m = FALL_META[f.id];
    return [
      `insert into cases (id, titel, rechtsgebiet, rechtsgebiet_detail, schwierigkeit, sachverhalt, fallfrage, konzepte) values (${q(f.id)}, ${q(f.titel)}, ${q(gebiet(f.rechtsgebiet))}, ${q(f.rechtsgebiet)}, ${q(m?.schwierigkeit ?? "fortgeschritten")}, ${q(f.sachverhalt)}, ${q(f.fallfrage)}, ${arr(m?.konzepte ?? [])}) on conflict (id) do update set titel = excluded.titel, sachverhalt = excluded.sachverhalt, fallfrage = excluded.fallfrage, konzepte = excluded.konzepte;`,
      `insert into solution_sketches (case_id, gliederung, geprueft_von) values (${q(f.id)}, to_jsonb(${q(f.loesungsskizze)}::text), ${q(m?.geprueftVon)}) on conflict (case_id) do update set gliederung = excluded.gliederung;`,
    ];
  }),
];
writeFileSync("supabase/seed.sql", zeilen.join("\n") + "\n");
console.log(`supabase/seed.sql: ${KONZEPTE.length} Konzepte, ${FAELLE.length} Fälle`);
