"use client";

import Link from "next/link";
import { useState } from "react";

/** Erst der Klick meldet ab: Mail-Scanner öffnen Links automatisch. */
export default function Abmelden({ token }: { token: string }) {
  const [status, setStatus] = useState<"bereit" | "laedt" | "ok">("bereit");
  const [fehler, setFehler] = useState<string | null>(null);

  async function abmelden() {
    setStatus("laedt");
    setFehler(null);
    const r = await fetch(`/api/newsletter/abmelden?t=${encodeURIComponent(token)}`, { method: "POST" }).catch(() => null);
    if (r?.ok) return setStatus("ok");
    const d = await r?.json().catch(() => null);
    setFehler(d?.fehler ?? "Das hat nicht geklappt. Bitte versuche es erneut.");
    setStatus("bereit");
  }

  return (
    <div className="anmelde-seite">
      <header className="seitenkopf">
        <h1>{status === "ok" ? "Du bist abgemeldet" : "Newsletter abmelden"}</h1>
        <p className="lead">{status === "ok" ? "Du bekommst keinen Newsletter mehr. Dein Konto bleibt bestehen." : "Danach bekommst du keinen Newsletter mehr. Dein Konto bleibt bestehen."}</p>
      </header>
      {status === "ok" ? (
        <Link className="sekundaer" href="/">Zur Startseite</Link>
      ) : (
        <button className="primaer" onClick={abmelden} disabled={status === "laedt"}>{status === "laedt" ? "Bitte warten …" : "Abmelden"}</button>
      )}
      {fehler && <p className="fehler">{fehler}</p>}
    </div>
  );
}
