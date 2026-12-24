import { istAdmin } from "@/lib/admin";
import { csvAntwort } from "@/lib/csv";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { SEITE_URL } from "@/lib/seite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Empfängerliste als CSV, mit persönlichem Abmeldelink für jede Mail. */
export async function GET() {
  if (!(await istAdmin())) return fehler("Kein Zugriff.", 403);
  return csvAntwort("newsletter.csv", ["email", "eingewilligt_am", "abmeldelink"], (await store().newsletterListe()).map((e) => [e.email, e.seit, `${SEITE_URL}/newsletter/abmelden?t=${e.token}`]));
}
