/**
 * Erzeugt SQL, das die redaktionellen Musterlösungen in model_solutions einträgt (ohne KI-Aufruf).
 * Mit Fall-ids werden nur diese Fälle geschrieben. Vorhandene Lösungen dieser Fälle werden ersetzt.
 *   npx tsx scripts/musterloesungen-sql.mts [fall-id …] > musterloesungen.sql
 */
import { readdirSync, readFileSync } from "node:fs";
import { musterloesungenLesen } from "../lib/musterloesungen";

const ordner = new URL("../inhalte/musterloesungen/", import.meta.url);
const quelle = readdirSync(ordner).filter((d) => d.endsWith(".txt")).map((d) => readFileSync(new URL(d, ordner), "utf8")).join("\n");
const q = (t: string) => `'${t.replaceAll("'", "''")}'`;
const nur = process.argv.slice(2);
const werte = [...musterloesungenLesen(quelle)].filter(([id]) => !nur.length || nur.includes(id)).map(([id, m]) => `(${q(id)}, ${q(JSON.stringify(m))}::jsonb, true, 0, '[]'::jsonb, 1, 'Redaktion')`);
console.log(`insert into model_solutions (case_id, inhalt, kritiker_freigabe, kritiker_runden, kritiker_maengel, version, modell) values\n${werte.join(",\n")}\non conflict (case_id, version) do update set inhalt = excluded.inhalt, kritiker_freigabe = excluded.kritiker_freigabe, kritiker_runden = excluded.kritiker_runden, kritiker_maengel = excluded.kritiker_maengel, modell = excluded.modell;`);
