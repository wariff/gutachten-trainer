"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const ABSENDER = "login@gutachten-trainer.de";
const WARTEN = 60; // Sekunden bis zum erneuten Senden (Supabase-Mindestabstand)

export default function Anmelden() {
  const p = useSearchParams();
  const weiter = p.get("weiter") ?? "/einstellungen";
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"bereit" | "sendet" | "gesendet">("bereit");
  const [fehler, setFehler] = useState<string | null>(p.get("fehler") === "link" ? "Der Link ist ungültig oder abgelaufen. Fordere einfach einen neuen an." : null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [rest, setRest] = useState(0);
  const [erneut, setErneut] = useState(false);

  useEffect(() => {
    if (rest <= 0) return;
    const t = setTimeout(() => setRest((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [rest]);

  async function senden(e?: React.FormEvent) {
    e?.preventDefault();
    setErneut(status === "gesendet");
    setStatus("sendet");
    setFehler(null);
    const r = await fetch("/api/auth/link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, weiter }) });
    const d = await r.json();
    if (!r.ok) {
      setFehler(d.fehler);
      setStatus("bereit");
      return;
    }
    setDevLink(d.devLink ?? null);
    setStatus("gesendet");
    setRest(WARTEN);
  }

  return (
    <>
      <header className="seitenkopf">
        <div className="eyebrow">Konto</div>
        <h1>Anmelden</h1>
        <p className="lead">Ohne Passwort: Wir schicken dir einen Link per E-Mail. Dein bisheriger Lernstand auf diesem Gerät wird übernommen.</p>
      </header>
      {status === "gesendet" ? (
        <div className="leer-box">
          <p>
            {erneut ? "Neuer Link unterwegs" : "Wir haben dir einen Link"} an <b>{email}</b> geschickt. Er ist 15 Minuten gültig.
          </p>
          <div className="spam-hinweis" role="note">
            <b>Keine Mail im Posteingang?</b>
            <ul>
              <li>Sieh im Ordner <b>Spam</b>, <b>Junk</b> oder <b>Werbung</b> nach.</li>
              <li>Absender ist <b>Gutachten-Trainer &lt;{ABSENDER}&gt;</b>. Markiere die Mail als „Kein Spam“, dann kommen künftige Mails direkt an.</li>
              <li>Prüfe die Schreibweise deiner Adresse.</li>
            </ul>
            <button className="textlink" onClick={() => senden()} disabled={rest > 0 || status !== "gesendet"}>
              {rest > 0 ? `Erneut senden in ${rest} s` : "Link erneut senden"}
            </button>
          </div>
          {devLink && (
            <p className="hinweis">
              Entwicklungsmodus (kein E-Mail-Versand eingerichtet):{" "}
              <a className="textlink" href={devLink}>
                Jetzt anmelden
              </a>
            </p>
          )}
          <button className="textlink" onClick={() => { setStatus("bereit"); setRest(0); }}>
            Andere Adresse verwenden
          </button>
        </div>
      ) : (
        <form className="anmelde-form" onSubmit={senden}>
          <label>
            E-Mail-Adresse
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="du@uni-beispiel.de" />
          </label>
          <p className="hint">Mit deiner Hochschuladresse wirst du automatisch einer Campus-Lizenz deiner Hochschule zugeordnet, falls es eine gibt.</p>
          <button className="primaer" disabled={status === "sendet"}>
            {status === "sendet" ? "Sende …" : "Login-Link senden"}
          </button>
          {fehler && <p className="fehler">{fehler}</p>}
        </form>
      )}
    </>
  );
}
