/**
 * Umgebungsvariablen mit Ausweichnamen, damit auch automatisch gesetzte Variablen
 * (Supabase-Vercel-Integration, neue Supabase-Schlüsselnamen) funktionieren.
 * Die Varianten mit Unterstrich (z. B. SUPABASE_URL_) haben Vorrang: Damit lässt sich die
 * Integration übersteuern, deren Variablen in Vercel nicht bearbeitet werden können.
 */
const erste = (...namen: string[]) => namen.map((n) => process.env[n]).find((v) => v && v.trim()) || undefined;

export const env = {
  supabaseUrl: () => erste("SUPABASE_URL__", "SUPABASE_URL_", "_SUPABASE_URL", "SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnon: () => erste("SUPABASE_ANON_KEY_", "_SUPABASE_ANON_KEY", "SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseService: () => erste("SUPABASE_SERVICE_ROLE_KEY_", "_SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY"),
};

/** Welche Variable den Wert liefert (nur Namen, nie Werte) – für die Diagnose. */
export const quelle = (...namen: string[]) => namen.find((n) => process.env[n]?.trim()) ?? null;
export const NAMEN = {
  url: ["SUPABASE_URL__", "SUPABASE_URL_", "_SUPABASE_URL", "SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"],
  service: ["SUPABASE_SERVICE_ROLE_KEY_", "_SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY"],
};
