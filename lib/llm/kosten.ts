/** Kostenerfassung pro Aufruf und einfaches Monatsbudget pro Schlüssel (IP bzw. später user_id). */

type Preis = { input: number; output: number; cacheRead: number; cacheWrite: number }; // $ pro 1M Token

const STANDARD: Record<string, Preis> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

function preise(): Record<string, Preis> {
  try {
    return { ...STANDARD, ...(process.env.LLM_PREISE ? JSON.parse(process.env.LLM_PREISE) : {}) };
  } catch {
    return STANDARD;
  }
}

export type Nutzung = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

const USD_ZU_CENT = Number(process.env.USD_EUR_KURS || 0.92) * 100;

export function kostenCent(modell: string, u: Nutzung): number {
  const p = preise()[modell] ?? STANDARD["claude-opus-5-5"];
  const usd =
    (u.input_tokens * p.input +
      u.output_tokens * p.output +
      (u.cache_read_input_tokens ?? 0) * p.cacheRead +
      (u.cache_creation_input_tokens ?? 0) * p.cacheWrite) /
    1_000_000;
  return Math.round(usd * USD_ZU_CENT * 1000) / 1000;
}

const BUDGET_CENT = Number(process.env.BUDGET_CENT_PRO_MONAT || 300);
const verbrauch = new Map<string, { monat: string; cent: number }>();
const monat = () => new Date().toISOString().slice(0, 7);

export function budgetStatus(schluessel: string): "ok" | "sparen" | "gesperrt" {
  const v = verbrauch.get(schluessel);
  const cent = v && v.monat === monat() ? v.cent : 0;
  if (cent >= BUDGET_CENT) return "gesperrt";
  if (cent >= BUDGET_CENT * 0.8) return "sparen";
  return "ok";
}

export function protokolliere(schluessel: string, route: string, modell: string, u: Nutzung) {
  const cent = kostenCent(modell, u);
  const v = verbrauch.get(schluessel);
  verbrauch.set(schluessel, { monat: monat(), cent: (v && v.monat === monat() ? v.cent : 0) + cent });
  // Bis zur DB-Anbindung (llm_nutzung) als strukturierte Logzeile.
  console.info(JSON.stringify({ typ: "llm_nutzung", route, modell, ...u, kosten_cent: cent }));
  return cent;
}
