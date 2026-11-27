import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { oeffentlicheFaelle } from "@/lib/faelle";
import Training from "./Training";

export function generateStaticParams() {
  return [...oeffentlicheFaelle().map((f) => ({ id: f.id })), { id: "eigen" }];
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
  if (i < 0 && id !== "eigen") notFound();
  return (
    <Training
      key={id}
      fall={i >= 0 ? faelle[i] : null}
      vorher={i > 0 ? faelle[i - 1] : null}
      nachher={i >= 0 && i < faelle.length - 1 ? faelle[i + 1] : null}
    />
  );
}
