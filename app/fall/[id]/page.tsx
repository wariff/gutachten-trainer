import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { oeffentlicheFaelle, type OeffentlicherFall } from "@/lib/faelle";
import { fallZugriff } from "@/lib/campus";
import { store } from "@/lib/db";
import { aktuelleNutzerId } from "@/lib/sitzung";
import Training from "./Training";

// Dynamisch: Kursfälle hängen von der Sitzung ab.
export const dynamic = "force-dynamic";

/** Kursfälle (Campus) kommen aus der Datenbank – nur für Mitglieder. */
async function kursFall(id: string): Promise<OeffentlicherFall | null> {
  const uid = await aktuelleNutzerId();
  const f = uid ? await store().fall(id) : null;
  if (!f || !f.orgId || !(await fallZugriff(uid!, f))) return null;
  return { id: f.id, titel: f.titel, rechtsgebiet: f.rechtsgebietDetail, sachverhalt: f.sachverhalt, fallfrage: f.fallfrage };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const fall = oeffentlicheFaelle().find((f) => f.id === id);
  return { title: `${fall ? fall.titel : "Eigener Sachverhalt"} · Gutachten-Trainer` };
}

export default async function FallSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const faelle = oeffentlicheFaelle();
  const i = faelle.findIndex((f) => f.id === id);
  if (i < 0 && id !== "eigen") {
    const kurs = await kursFall(id);
    if (!kurs) notFound();
    return <Training key={id} fall={kurs} vorher={null} nachher={null} />;
  }
  return (
    <Training
      key={id}
      fall={i >= 0 ? faelle[i] : null}
      vorher={i > 0 ? faelle[i - 1] : null}
      nachher={i >= 0 && i < faelle.length - 1 ? faelle[i + 1] : null}
    />
  );
}
