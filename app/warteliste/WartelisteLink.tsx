"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { START_LANG } from "@/lib/start";

const TEXT = {
  bestaetigen: { titel: "Platz bestätigen", ok: "Du stehst auf der Liste", okText: `Wir starten am ${START_LANG}. Du kommst einen Tag früher rein, am Sonntag. Wir schreiben dir, sobald es losgeht.` },
  abmelden: { titel: "Von der Warteliste abmelden", ok: "Du bist abgemeldet", okText: "Deine Adresse ist von der Warteliste gelöscht. Du bekommst keine Mails mehr." },
};

/** Ziel der Links in der Mail. Bestätigen läuft von selbst, Abmelden erst nach einem Klick (Mail-Scanner öffnen Links automatisch). */
export default function WartelisteLink({ token, art }: { token: string; art: "bestaetigen" | "abmelden" }) {
  const [status, setStatus] = useState<"bereit" | "laedt" | "ok">("bereit");
  const [fehler, setFehler] = useState<string | null>(null);
  const lief = useRef(false);

  const los = useCallback(async () => {
    setStatus("laedt");
    setFehler(null);
    const r = await fetch(`/api/warteliste?t=${encodeURIComponent(token)}`, { method: art === "abmelden" ? "DELETE" : "PUT" }).catch(() => null);
    if (r?.ok) return setStatus("ok");
    const d = await r?.json().catch(() => null);
    setFehler(d?.fehler ?? "Das hat nicht geklappt. Bitte versuche es erneut.");
    setStatus("bereit");
  }, [token, art]);

  useEffect(() => {
    if (art !== "bestaetigen" || lief.current) return;
    lief.current = true;
    void los();
  }, [art, los]);

  const t = TEXT[art];
  return (
    <div className="anmelde-seite">
      <header className="seitenkopf">
        <h1>{status === "ok" ? t.ok : t.titel}</h1>
        <p className="lead">{status === "ok" ? t.okText : art === "abmelden" ? "Danach löschen wir deine Adresse von der Liste." : "Einen Moment, wir bestätigen deine Adresse."}</p>
      </header>
      {status === "ok" ? (
        <Link className="sekundaer" href={art === "abmelden" ? "/" : "/faelle"}>{art === "abmelden" ? "Zur Startseite" : "Übungsfälle ansehen"}</Link>
      ) : (
        <button className="primaer" onClick={los} disabled={status === "laedt"}>{status === "laedt" ? "Bitte warten …" : art === "abmelden" ? "Abmelden" : "Platz bestätigen"}</button>
      )}
      {fehler && (
        <p className="fehler" role="alert">
          {fehler} <Link href="/warteliste" className="textlink">Zur Warteliste</Link>
        </p>
      )}
    </div>
  );
}
