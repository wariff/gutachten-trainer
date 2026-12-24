/**
 * Erzeugt SQL, das die redaktionellen Musterlösungen in model_solutions einträgt (ohne KI-Aufruf).
 * Vorhandene Lösungen bleiben unverändert.
 *   npx tsx scripts/musterloesungen-sql.mts > musterloesungen.sql
 */
import { readdirSync, readFileSync } from "node:fs";
import { musterloesungenLesen } from "../lib/musterloesungen";

const ordner = new URL("../inhalte/musterloesungen/", import.meta.url);
const quelle = readdirSync(ordner).filter((d) => d.endsWith(".txt")).map((d) => readFileSync(new URL(d, ordner), "utf8")).join("\n");
const q = (t: string) => `'${t.replaceAll("'", "''")}'`;
const werte = [...musterloesungenLesen(quelle)].map(([id, m]) => `(${q(id)}, ${q(JSON.stringify(m))}::jsonb, true, 0, '[]'::jsonb, 1, 'Redaktion')`);
console.log(`insert into model_solutions (case_id, inhalt, kritiker_freigabe, kritiker_runden, kritiker_maengel, version, modell) values\n${werte.join(",\n")}\non conflict (case_id, version) do nothing;`);
