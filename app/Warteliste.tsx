"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { START_LANG, WARTELISTE_TEXT } from "@/lib/start";
import { usePhase, useTageBisStart } from "./StartPhase";

/** Eintragen in die Warteliste: ein Feld, ein Knopf, danach die Bestätigung per Mail. */
export default function Warteliste({ login = true }: { login?: boolean }) {
  const id = useId();
  const frueh = usePhase() === "frueh";
  const tage = useTageBisStart();
  const [email, setEmail] = useState("");
  const [laedt, setLaedt] = useState(false);
  const [fertig, setFertig] = useState<false | "mail" | "spaeter">(false);
  const [fehler, setFehler] = useState<string | null>(null);

  async function eintragen(e: React.FormEvent) {
    e.preventDefault();
    setLaedt(true);
    setFehler(null);
    try {
      const r = await fetch("/api/warteliste", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const d = await r.json().catch(() => null);
      if (r.ok) setFertig(d?.mail === false ? "spaeter" : "mail");
      else setFehler(d?.fehler ?? "Das hat nicht geklappt. Bitte versuche es erneut.");
    } catch {
      setFehler("Keine Verbindung. Bitte versuche es erneut.");
    } finally {
      setLaedt(false);
    }
  }

  if (fertig === "spaeter")
    return (
      <div className="warteliste" role="status">
        <p className="warteliste-start">Du bist vorgemerkt</p>
        <p>
          In den nächsten Tagen bekommst du eine Mail an <b>{email}</b>. Tippe dort auf „Platz bestätigen“, dann ist dein früher Zugang sicher.
        </p>
        <button type="button" className="textlink" onClick={() => setFertig(false)}>
          Adresse ändern
        </button>
      </div>
    );

  if (fertig)
    return (
      <div className="warteliste" role="status">
        <p className="warteliste-start">Fast geschafft</p>
        <p>
          Wir haben dir eine Mail an <b>{email}</b> geschickt. Tippe dort auf „Platz bestätigen“, dann stehst du auf der Liste. Nichts da? Sieh im Spam-Ordner nach.
        </p>
        <button type="button" className="textlink" onClick={() => setFertig(false)}>
          Adresse ändern oder neu senden
        </button>
      </div>
    );

  return (
    <div className="warteliste">
      <p className="warteliste-start">
        Start am {START_LANG}
        {tage !== null && tage > 1 && <span>noch {tage} Tage</span>}
      </p>
      <form onSubmit={eintragen}>
        <label htmlFor={id}>E-Mail-Adresse</label>
        <div className="warteliste-zeile">
          <input id={id} type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="du@uni-beispiel.de" />
          <button className="primaer" disabled={laedt}>
            {laedt ? "Bitte warten …" : "Auf die Warteliste"}
          </button>
        </div>
      </form>
      {fehler && <p className="fehler" role="alert">{fehler}</p>}
      <p className="warteliste-vorteil haken">Einen Tag früher rein, kostenloser Einstieg</p>
      <p className="hint">
        {WARTELISTE_TEXT} Mehr im <Link href="/datenschutz" className="textlink">Datenschutz</Link>.
      </p>
      {(login || frueh) && (
        <p className="konto-cta-login">
          {frueh && (
            <>
              Schon auf der Liste? <Link href="/registrieren" className="textlink">Konto erstellen</Link>{" "}
            </>
          )}
          {login && (
            <>
              Schon ein Konto? <Link href="/anmelden" className="textlink">Anmelden</Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}
