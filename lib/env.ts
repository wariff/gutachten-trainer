/**
 * Umgebungsvariablen mit Ausweichnamen, damit auch automatisch gesetzte Variablen
 * (Supabase-Vercel-Integration, neue Supabase-Schlüsselnamen) funktionieren.
 */
const erste = (...namen: string[]) => namen.map((n) => process.env[n]).find((v) => v && v.trim()) || undefined;

export const env = {
  supabaseUrl: () => erste("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnon: () => erste("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseService: () => erste("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY"),
};
