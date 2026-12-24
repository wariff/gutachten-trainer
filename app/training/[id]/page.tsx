import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { oeffentlicheFaelle, type OeffentlicherFall } from "@/lib/faelle";
import { vorschau } from "@/lib/vorschau-faelle";
import { fallZugriff } from "@/lib/campus";
import { store } from "@/lib/db";
import { aktuelleNutzerId, hatKonto } from "@/lib/sitzung";
import FallGesperrt from "../../KontoSperre";
import SchrittTraining from "./SchrittTraining";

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
  return { title: `Training: ${fall ? fall.titel : "Eigener Sachverhalt"} · Gutachten-Trainer` };
}

export default async function TrainingSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const alle = oeffentlicheFaelle();
  const treffer = alle.find((f) => f.id === id);
  if (treffer && !vorschau(alle).includes(treffer) && !(await hatKonto())) return <FallGesperrt fall={treffer} weiter={`/training/${id}`} />;
  const fall = treffer ?? (id === "eigen" ? null : await kursFall(id));
  if (!fall && id !== "eigen") notFound();
  return (
    <Suspense>
      <SchrittTraining key={id} fall={fall} />
    </Suspense>
  );
}
