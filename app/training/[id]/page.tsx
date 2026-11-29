import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { oeffentlicheFaelle } from "@/lib/faelle";
import SchrittTraining from "./SchrittTraining";

export function generateStaticParams() {
  return [...oeffentlicheFaelle().map((f) => ({ id: f.id })), { id: "eigen" }];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const fall = oeffentlicheFaelle().find((f) => f.id === id);
  return { title: `Training: ${fall ? fall.titel : "Eigener Sachverhalt"} · Gutachten-Trainer` };
}

export default async function TrainingSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fall = oeffentlicheFaelle().find((f) => f.id === id) ?? null;
  if (!fall && id !== "eigen") notFound();
  return (
    <Suspense>
      <SchrittTraining key={id} fall={fall} />
    </Suspense>
  );
}
