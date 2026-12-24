import type { Metadata } from "next";
import { istAdmin } from "@/lib/admin";
import { herkunft, tagIn, uebersicht } from "@/lib/besucher";
import { store } from "@/lib/db";
import { monat } from "@/lib/kontingent";
import { BUDGET, kiStand } from "@/lib/llm/budget";
import { PLAENE } from "@/lib/plaene";
import AdminAnsicht from "./AdminAnsicht";
import AdminLogin from "./AdminLogin";

export const metadata: Metadata = { title: "Betreiber-Übersicht · Gutachten-Trainer", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await istAdmin())) return <AdminLogin />;
  const m = monat();
  const { konten, anonym } = await store().adminKonten();
  const besuche = await uebersicht().then((u) => u.tage.find((t) => t.tag === tagIn()) ?? null).catch(() => null);
  const quellen = await herkunft().catch(() => null);
  const newsletter = await store().newsletterListe().then((l) => l.length).catch(() => null);
  const warteliste = await store().wartelisteListe().then((l) => l.length).catch(() => null);
  const ausstehend = await store().wartelisteAusstehend().then((l) => l.length).catch(() => 0);
  const erklaerungen = await store().erklaerungen().catch(() => null);
  const ki = await Promise.all([kiStand(), store().kiKosten(`${tagIn().slice(0, 7)}-01T00:00:00Z`)])
    .then(([stand, aufgaben]) => ({ ...stand, aufgaben, tagMax: BUDGET.tag(), monatMax: BUDGET.monat() }))
    .catch(() => null);
  const limits = Object.fromEntries(Object.entries(PLAENE).map(([k, p]) => [k, p.limits]));
  const deckel = Object.fromEntries(Object.entries(PLAENE).map(([k, p]) => [k, p.deckelCent]));
  return <AdminAnsicht deckel={deckel} konten={konten} anonym={anonym} monat={m} limits={limits} ki={ki} quellen={quellen} newsletter={newsletter} warteliste={warteliste} ausstehend={ausstehend} erklaerungen={erklaerungen} besucheHeute={besuche ? { besucher: besuche.besucher, aufrufe: besuche.aufrufe } : null} />;
}
