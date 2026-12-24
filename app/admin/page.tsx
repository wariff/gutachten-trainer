import type { Metadata } from "next";
import { istAdmin } from "@/lib/admin";
import { herkunft, tagIn, uebersicht } from "@/lib/besucher";
import { store } from "@/lib/db";
import { monat } from "@/lib/kontingent";
import { PLAENE } from "@/lib/plaene";
import AdminAnsicht from "./AdminAnsicht";
import AdminLogin from "./AdminLogin";

export const metadata: Metadata = { title: "Betreiber-Übersicht · Gutachten-Trainer", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await istAdmin())) return <AdminLogin />;
  const m = monat();
  const { konten, anonym } = await store().adminKonten(m);
  const besuche = await uebersicht().then((u) => u.tage.find((t) => t.tag === tagIn()) ?? null).catch(() => null);
  const quellen = await herkunft().catch(() => null);
  const newsletter = await store().newsletterListe().then((l) => l.length).catch(() => null);
  const limits = Object.fromEntries(Object.entries(PLAENE).map(([k, p]) => [k, p.limits]));
  return <AdminAnsicht konten={konten} anonym={anonym} monat={m} limits={limits} quellen={quellen} newsletter={newsletter} besucheHeute={besuche ? { besucher: besuche.besucher, aufrufe: besuche.aufrufe } : null} />;
}
