import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Anmelden from "./Anmelden";

export const metadata: Metadata = { title: "Anmelden · Gutachten-Trainer" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { modus, weiter } = await searchParams;
  // Frühere Adresse der Registrierung, z. B. aus Lesezeichen
  if (modus === "registrieren") redirect(`/registrieren${typeof weiter === "string" ? `?weiter=${encodeURIComponent(weiter)}` : ""}`);
  return (
    <div className="anmelde-seite">
      <Suspense>
        <Anmelden start="anmelden" />
      </Suspense>
    </div>
  );
}
