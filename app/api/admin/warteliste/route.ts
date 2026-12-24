import { istAdmin } from "@/lib/admin";
import { csvAntwort } from "@/lib/csv";
import { store } from "@/lib/db";
import { fehler } from "@/lib/llm/route-helfer";
import { SEITE_URL } from "@/lib/seite";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bestätigte Adressen als CSV, mit persönlichem Abmeldelink für jede Mail. */
export async function GET() {
  if (!(await istAdmin())) return fehler("Kein Zugriff.", 403);
  return csvAntwort("warteliste.csv", ["email", "bestaetigt_am", "abmeldelink"], (await store().wartelisteListe()).map((e) => [e.email, e.seit, `${SEITE_URL}/warteliste/abmelden?t=${e.token}`]));
}
