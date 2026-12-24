import { ImageResponse } from "next/og";
import { artikel, artikelListe } from "@/lib/blog";
import { Karte } from "../../opengraph-image";

export const alt = "Blogbeitrag im Gutachten-Trainer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return artikelListe().map((a) => ({ slug: a.slug }));
}

export default async function Bild({ params }: { params: Promise<{ slug: string }> }) {
  const a = artikel((await params).slug);
  return new ImageResponse(
    <Karte eyebrow={a ? `${a.rechtsgebiet} · Blog` : "Blog"} titel={a?.titel ?? "Gutachten-Trainer Blog"} unten="gutachten-trainer.de/blog · Schemata, Definitionen, Klausurtipps" />,
    size,
  );
}
