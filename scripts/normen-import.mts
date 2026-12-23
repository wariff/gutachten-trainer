// Lädt Gesetze von gesetze-im-internet.de (amtliche XML-Fassung), schreibt data/normen/<gesetz>.json
// und – falls SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY gesetzt – in die Tabelle `norms`.
// Aufruf: npm run normen:import [-- bgb stgb gg]
// Offline: NORMEN_ZIPS=<ordner mit bgb.zip, stgb.zip …> npm run normen:import
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { parseGesetzXml } from "../lib/normen/parser.ts";

const STANDARD = ["bgb", "stgb", "gg", "vwgo", "vwvfg", "stpo", "zpo", "hgb"];
const gesetze = process.argv.slice(2).length ? process.argv.slice(2) : STANDARD;
const ziel = path.join(process.cwd(), "data", "normen");
mkdirSync(ziel, { recursive: true });

for (const g of gesetze) {
  const lokal = process.env.NORMEN_ZIPS ? path.join(process.env.NORMEN_ZIPS, `${g}.zip`) : null;
  let zip: Uint8Array;
  if (lokal && existsSync(lokal)) {
    zip = new Uint8Array(readFileSync(lokal));
  } else {
    const res = await fetch(`https://www.gesetze-im-internet.de/${g}/xml.zip`);
    if (!res.ok) {
      console.error(`✗ ${g}: HTTP ${res.status}`);
      continue;
    }
    zip = new Uint8Array(await res.arrayBuffer());
  }
  const dateien = unzipSync(zip);
  const xml = Object.entries(dateien).filter(([n]) => n.endsWith(".xml")).map(([, d]) => strFromU8(d)).join("\n");
  const normen = parseGesetzXml(xml);
  writeFileSync(path.join(ziel, `${g}.json`), JSON.stringify(normen));
  console.log(`✓ ${g}: ${normen.length} Normen`);

  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { createClient } = await import("@supabase/supabase-js");
    const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    for (let i = 0; i < normen.length; i += 500) {
      const { error } = await db.from("norms").upsert(normen.slice(i, i + 500));
      if (error) throw new Error(`Supabase ${g}: ${error.message}`);
    }
    console.log(`  → Supabase aktualisiert`);
  }
}
