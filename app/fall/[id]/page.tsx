import type { Metadata } from "next";
import { SEITE_URL, seiteMeta } from "@/lib/seite";
import { notFound } from "next/navigation";
import { oeffentlicheFaelle, type OeffentlicherFall } from "@/lib/faelle";
import { vorschau } from "@/lib/vorschau-faelle";
import { fallZugriff } from "@/lib/campus";
import { store } from "@/lib/db";
import { aktuelleNutzerId, hatKonto } from "@/lib/sitzung";
import FallGesperrt from "../../KontoSperre";
import JsonLd from "../../JsonLd";
import Training from "./Training";

// Dynamisch: Kursfälle hängen von der Sitzung ab.
export const dynamic = "force-dynamic";

/** Kursfälle (Campus) kommen aus der Datenbank – nur für Mitglieder. */
async function kursFall(id: string): Promise<OeffentlicherFall | null> {
  const uid = await aktuelleNutzerId();
  const f = uid ? await store().fall(id) : null;
  if (!f || !f.orgId || !(await fallZugriff(uid!, f))) return null;
  return {
    id: f.id,
    titel: f.titel,
    rechtsgebiet: f.rechtsgebietDetail,
    sachverhalt: f.sachverhalt,
    fallfrage: f.fallfrage,
  };
}

/** Auf höchstens n Zeichen kürzen, an einer Wortgrenze. */
const kuerze = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, t.lastIndexOf(" ", n - 1))} …`);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const fall = oeffentlicheFaelle().find((f) => f.id === id);
  if (!fall)
    return {
      title: "Eigener Sachverhalt · Gutachten-Trainer",
      robots: { index: false },
    };
  return seiteMeta(
    `Übungsfall „${fall.titel}“: ${fall.rechtsgebiet.split(" – ")[0]} im Gutachtenstil`,
    kuerze(`${fall.fallfrage} Löse den Fall im Gutachtenstil und erhalte eine zeilengenaue KI-Korrektur mit Punkteschätzung.`, 160),
    `/fall/${fall.id}`,
  );
}

export default async function FallSeite({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const alle = oeffentlicheFaelle();
  const gast = !(await hatKonto());
  const faelle = gast ? vorschau(alle) : alle; // auch „vorher/nachher“ nur aus dem sichtbaren Teil
  const gesperrt = gast ? alle.find((f) => f.id === id && !faelle.includes(f)) : null;
  if (gesperrt) return <FallGesperrt fall={gesperrt} weiter={`/fall/${id}`} />;
  const i = faelle.findIndex((f) => f.id === id);
  if (i < 0 && id !== "eigen") {
    const kurs = await kursFall(id);
    if (!kurs) notFound();
    return <Training key={id} fall={kurs} vorher={null} nachher={null} />;
  }
  const f = i >= 0 ? faelle[i] : null;
  return (
    <>
      {f && (
        <JsonLd
          daten={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Fallbibliothek",
                item: `${SEITE_URL}/faelle`,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: f.titel,
                item: `${SEITE_URL}/fall/${f.id}`,
              },
            ],
          }}
        />
      )}
      <Training
        key={id}
        fall={i >= 0 ? faelle[i] : null}
        vorher={i > 0 ? faelle[i - 1] : null}
        nachher={i >= 0 && i < faelle.length - 1 ? faelle[i + 1] : null}
      />
    </>
  );
}
