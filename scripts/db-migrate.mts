// Spielt neue Migrationen aus supabase/migrations über die Supabase Management API ein.
// Nutzt dieselbe Buchführung wie Supabase-CLI und GitHub-Integration (supabase_migrations.schema_migrations),
// damit beide Wege dieselben Migrationen als erledigt kennen.
// Aufruf: SUPABASE_ACCESS_TOKEN=sbp_… SUPABASE_PROJECT_REF=… npm run db:migrate [-- --status]
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF || process.env.SUPABASE_URL?.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
if (!token || !ref) throw new Error("SUPABASE_ACCESS_TOKEN und SUPABASE_PROJECT_REF (oder SUPABASE_URL) setzen.");
const nurStatus = process.argv.includes("--status");

async function sql<T = Record<string, unknown>>(query: string): Promise<T[]> {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${text.slice(0, 500)}`);
  return text ? (JSON.parse(text) as T[]) : [];
}

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

await sql(`create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);`);

const erledigt = new Set((await sql<{ version: string }>("select version from supabase_migrations.schema_migrations")).map((r) => r.version));
const dir = path.join(process.cwd(), "supabase", "migrations");
const dateien = readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();

let neu = 0;
for (const f of dateien) {
  const [, version, name] = f.match(/^(\d+)_(.+)\.sql$/)!;
  if (erledigt.has(version)) {
    console.log(`  ${f} – bereits eingespielt`);
    continue;
  }
  if (nurStatus) {
    console.log(`○ ${f} – offen`);
    continue;
  }
  const inhalt = readFileSync(path.join(dir, f), "utf8");
  // Migration und Buchung in einer Transaktion: entweder beides oder nichts.
  await sql(`begin;\n${inhalt}\n;\ninsert into supabase_migrations.schema_migrations (version, name, statements) values (${q(version)}, ${q(name)}, array[${q(inhalt)}]);\ncommit;`);
  console.log(`✓ ${f} – eingespielt`);
  neu++;
}
console.log(nurStatus ? "Status geprüft." : neu ? `${neu} Migration(en) eingespielt.` : "Alles aktuell.");
