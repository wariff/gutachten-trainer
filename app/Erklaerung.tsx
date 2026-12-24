"use client";

import { useEffect, useState } from "react";
import { VERTRAEGE, type ErklaerungArt } from "@/lib/erklaerung";

/** Online-Widerruf und Online-Kündigung. Beschriftungen sind gesetzlich vorgegeben (§§ 356a, 312k BGB). */
export default function Erklaerung({ art }: { art: ErklaerungArt }) {
  const [f, setF] = useState({ name: "", email: "", vertrag: "", bestellt: "", kuendigungsart: "ordentlich", grund: "", zum: "" });
  const [fertig, setFertig] = useState<{ text: string; mail: boolean } | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const widerruf = art === "widerruf";
  useEffect(() => {
    fetch("/api/auth/ich").then((r) => r.json()).then((d) => d.email && setF((x) => ({ ...x, email: x.email || d.email }))).catch(() => {});
  }, []);
  const feld = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });

  async function senden(e: React.FormEvent) {
    e.preventDefault();
    setLaedt(true);
    setFehler(null);
    try {
      const r = await fetch("/api/erklaerung", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ art, ...f }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.fehler);
      setFertig(d);
    } catch (err) {
      setFehler(err instanceof Error ? err.message : "Das hat nicht geklappt. Bitte versuche es erneut.");
    } finally {
      setLaedt(false);
    }
  }

  function speichern() {
    const url = URL.createObjectURL(new Blob([fertig!.text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = widerruf ? "widerruf-bestaetigung.txt" : "kuendigung-bestaetigung.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (fertig)
    return (
      <div className="hinweis recht-fertig" role="status">
        <p><strong>{widerruf ? "Dein Widerruf ist eingegangen." : "Deine Kündigung ist eingegangen."}</strong> {fertig.mail ? `Die Bestätigung haben wir an ${f.email} geschickt.` : "Bitte speichere die Bestätigung, wir melden uns zusätzlich per E-Mail."}</p>
        <pre>{fertig.text}</pre>
        <button className="sekundaer" onClick={speichern}>Bestätigung speichern</button>
      </div>
    );
  return (
    <form className="anmelde-form recht-form" onSubmit={senden}>
      <p>{widerruf ? "Du kannst einen Vertrag innerhalb von 14 Tagen ohne Begründung widerrufen. Ein Konto oder eine Anmeldung ist dafür nicht nötig." : "Hier kündigst du dein Abo, auch ohne Anmeldung. Bis zum Vertragsende kannst du alles weiter nutzen."}</p>
      <label>Name<input required autoComplete="name" maxLength={120} {...feld("name")} /></label>
      <label>E-Mail-Adresse deines Kontos (dorthin geht die Bestätigung)<input required type="email" autoComplete="email" maxLength={200} {...feld("email")} /></label>
      <label>
        Vertrag
        <select required {...feld("vertrag")}>
          <option value="">Bitte wählen</option>
          {VERTRAEGE[art].map((v) => <option key={v}>{v}</option>)}
        </select>
      </label>
      {widerruf ? (
        <label>Bestellt am (freiwillig)<input type="date" {...feld("bestellt")} /></label>
      ) : (
        <>
          <label>
            Art der Kündigung
            <select {...feld("kuendigungsart")}>
              <option value="ordentlich">Ordentliche Kündigung</option>
              <option value="ausserordentlich">Außerordentliche Kündigung aus wichtigem Grund</option>
            </select>
          </label>
          {f.kuendigungsart === "ausserordentlich" && <label>Grund<textarea required rows={3} maxLength={500} {...feld("grund")} /></label>}
          <label>Kündigen zum (leer lassen für den frühestmöglichen Zeitpunkt)<input type="date" {...feld("zum")} /></label>
        </>
      )}
      {fehler && <p className="fehler" role="alert">{fehler}</p>}
      <button className="primaer" disabled={laedt}>{laedt ? "Wird gesendet …" : widerruf ? "Widerruf bestätigen" : "Jetzt kündigen"}</button>
    </form>
  );
}
