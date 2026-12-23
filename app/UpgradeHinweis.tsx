"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Fehlertext mit passendem Link: zur Anmeldung (Login-Pflicht) oder zur Preisseite (Limit/Plan). */
export default function UpgradeHinweis({ text }: { text: string }) {
  const pfad = usePathname() || "/";
  const login = /melde dich an/i.test(text);
  const upgrade = !login && /Plan|Kontingent|Abo|ab dem Plan/i.test(text);
  return (
    <p className="fehler" role="alert">
      {text}
      {login && (
        <>
          {" "}
          <Link href={`/anmelden?weiter=${encodeURIComponent(pfad)}`} className="textlink">
            Jetzt anmelden →
          </Link>
        </>
      )}
      {upgrade && (
        <>
          {" "}
          <Link href="/preise" className="textlink">
            Pläne ansehen →
          </Link>
        </>
      )}
    </p>
  );
}
