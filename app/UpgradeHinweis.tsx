"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Fehlertext mit passendem Link: zur Anmeldung (Login-Pflicht) oder zur Preisseite (Limit/Plan). Ein erreichtes Limit ist kein Fehler und sieht auch nicht so aus. */
export default function UpgradeHinweis({ text }: { text: string }) {
  const pfad = usePathname() || "/";
  const login = /melde dich an/i.test(text);
  const limit = /aufgebraucht|erreicht|ausgeschöpft/i.test(text);
  const upgrade = !login && /Plan|Abo/.test(text);
  const punkte = limit && /mit Punkten/.test(text);
  const [, titel, rest] = (limit && text.match(/^(.+?[.!?])\s+(\D[\s\S]*)$/)) || [null, null, text];
  return (
    <div className={limit ? "limit-box" : "fehler"} role="alert">
      {titel && <strong>{titel}</strong>}
      <p>
        {rest}
        {login && (
          <>
            {" "}
            <Link href={`/anmelden?weiter=${encodeURIComponent(pfad)}`} className="textlink">
              Jetzt anmelden
            </Link>
          </>
        )}
        {upgrade && !limit && (
          <>
            {" "}
            <Link href="/preise" className="textlink">
              Pläne ansehen
            </Link>
          </>
        )}
      </p>
      {punkte && (
        <Link href="/einstellungen#punkte" className="sekundaer">
          Punkte kaufen
        </Link>
      )}
      {upgrade && limit && (
        <Link href="/preise" className="sekundaer">
          Pläne ansehen
        </Link>
      )}
    </div>
  );
}
