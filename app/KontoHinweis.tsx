"use client";

import Link from "next/link";
import { START_TEXT } from "@/lib/start";
import { usePhase } from "./StartPhase";
import Warteliste from "./Warteliste";

/** Kasten „mit Konto geht es weiter“ für Gäste. `weiter` ist das Ziel nach dem Login. */
export function KontoHinweis({ titel, text, weiter }: { titel: string; text: string; weiter: string }) {
  const offen = usePhase() === "offen";
  const ziel = encodeURIComponent(weiter);
  if (!offen)
    return (
      <section className="konto-sperre">
        <h2>Alle Fälle gibt es ab dem {START_TEXT}</h2>
        <p>Trag dich ein, dann übst du schon einen Tag früher. Die Fälle der Vorschau kannst du jetzt lesen.</p>
        <Warteliste />
      </section>
    );
  return (
    <section className="konto-sperre">
      <h2>{titel}</h2>
      <p>{text}</p>
      <Link href={`/registrieren?weiter=${ziel}`} className="primaer">
        Kostenlos Konto erstellen
      </Link>
      <p className="konto-cta-login">
        Schon ein Konto?{" "}
        <Link href={`/anmelden?weiter=${ziel}`} className="textlink">
          Anmelden
        </Link>
      </p>
    </section>
  );
}
