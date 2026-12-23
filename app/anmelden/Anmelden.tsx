"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

export default function Anmelden() {
  const p = useSearchParams();
  const weiter = p.get("weiter") ?? "/einstellungen";
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"bereit" | "sendet" | "gesendet">("bereit");
  const [fehler, setFehler] = useState<string | null>(p.get("fehler") === "link" ? "Der Link ist ungültig oder abgelaufen. Fordere einfach einen neuen an." : null);
  const [devLink, setDevLink] = useState<string | null>(null);

  async function senden(e: React.FormEvent) {
    e.preventDefault();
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
            Wir haben dir einen Link an <b>{email}</b> geschickt. Er ist 15 Minuten gültig – schau auch im Spam-Ordner nach.
          </p>
          {devLink && (
            <p className="hinweis">
              Entwicklungsmodus (kein E-Mail-Versand eingerichtet):{" "}
              <a className="textlink" href={devLink}>
                Jetzt anmelden
              </a>
            </p>
          )}
          <button className="textlink" onClick={() => setStatus("bereit")}>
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
