import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fallZugriff } from "@/lib/campus";
import { store } from "@/lib/db";
import { oeffentlicheFaelle, type OeffentlicherFall } from "@/lib/faelle";
import { vorschau } from "@/lib/vorschau-faelle";
import { aktuelleNutzerId, hatKonto } from "@/lib/sitzung";
import { EXPERTEN, fachgebietVon } from "@/lib/agenten/experten";
import FallGesperrt from "../../KontoSperre";
import Rep from "./Rep";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const fall = oeffentlicheFaelle().find((f) => f.id === id);
  return { title: `Fallbesprechung${fall ? `: ${fall.titel}` : ""} · Gutachten-Trainer` };
}

export default async function RepSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const alle = oeffentlicheFaelle();
  let fall: OeffentlicherFall | null = alle.find((f) => f.id === id) ?? null;
  if (fall && !vorschau(alle).includes(fall) && !(await hatKonto())) return <FallGesperrt fall={fall} weiter={`/rep/${id}`} />;
  if (!fall) {
    const uid = await aktuelleNutzerId();
    const f = uid ? await store().fall(id) : null;
    if (f && f.orgId && (await fallZugriff(uid!, f))) fall = { id: f.id, titel: f.titel, rechtsgebiet: f.rechtsgebietDetail, sachverhalt: f.sachverhalt, fallfrage: f.fallfrage };
  }
  if (!fall) notFound();
  const db = await store().fall(fall.id);
  const experte = db ? EXPERTEN[fachgebietVon(db)].titel : "Fach-Expert:in";
  return <Rep key={id} fall={fall} experte={experte} />;
}
