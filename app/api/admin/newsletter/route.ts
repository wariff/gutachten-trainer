import { istAdmin } from "@/lib/admin";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { SEITE_URL } from "@/lib/seite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Empfängerliste als CSV, mit persönlichem Abmeldelink für jede Mail. */
export async function GET() {
  if (!(await istAdmin())) return fehler("Kein Zugriff.", 403);
  const feld = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; // keine Formeln in Excel
  const zeilen = (await store().newsletterListe()).map((e) => [e.email, e.seit, `${SEITE_URL}/newsletter/abmelden?t=${e.token}`].map(feld).join(","));
  return new Response(["email,eingewilligt_am,abmeldelink", ...zeilen].join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="newsletter.csv"', "Cache-Control": "no-store" },
  });
}
