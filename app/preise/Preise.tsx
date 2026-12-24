"use client";

import { useEffect, useState } from "react";
import { euro, PLAENE, type Plan, type PreisKey } from "@/lib/plaene";

const ZWECK: Partial<Record<Plan, string>> = { free: "Zum Ausprobieren", plus: "Für Übungen und Semesterklausuren", examen: "Für die Examensvorbereitung" };

export default function Preise() {
  const [jaehrlich, setJaehrlich] = useState(false);
  const [aktuell, setAktuell] = useState<Plan | null>(null);
  const [laedt, setLaedt] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const abgebrochen = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("abo") === "abgebrochen";

  useEffect(() => {
    fetch("/api/abo").then((r) => r.json()).then((d) => setAktuell(d.plan)).catch(() => {});
  }, []);

  async function buchen(preis: PreisKey) {
    setLaedt(preis);
    setFehler(null);
    try {
      const r = await fetch("/api/stripe/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preis }) });
      const d = await r.json();
      if (r.status === 401 && d.login) {
        window.location.href = `/anmelden?weiter=${encodeURIComponent("/preise")}`;
        return;
      }
      if (!r.ok) throw new Error(d.fehler);
      window.location.href = d.url;
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
      setLaedt(null);
    }
  }

  async function verwalten() {
    const r = await fetch("/api/stripe/portal", { method: "POST" });
    const d = await r.json();
    if (r.ok) window.location.href = d.url;
    else setFehler(d.fehler);
  }

  const spar = (p: "plus" | "examen") => Math.round((1 - PLAENE[p].preisJahr! / (PLAENE[p].preisMonat! * 12)) * 100);
  const maxSpar = Math.max(spar("plus"), spar("examen"));
  const aufpreis = (jaehrlich ? (PLAENE.examen.preisJahr! - PLAENE.plus.preisJahr!) / 12 : PLAENE.examen.preisMonat! - PLAENE.plus.preisMonat!);

  return (
    <>
      <header className="seitenkopf">
        <h1>Weniger als eine korrigierte Übungsklausur im Rep</h1>
        <p className="lead">Feedback in Minuten, statt wochenlang auf eine Korrektur zu warten. Der Einstieg ist kostenlos, Monatsabos sind jederzeit zum Monatsende kündbar.</p>
        {abgebrochen && <p className="hinweis abstand-oben">Bezahlung abgebrochen, es wurde nichts berechnet.</p>}
      </header>

      <div className="intervall" role="tablist" aria-label="Abrechnung">
        <button role="tab" aria-selected={!jaehrlich} className={`chip ${!jaehrlich ? "an" : ""}`} onClick={() => setJaehrlich(false)}>
          Monatlich
        </button>
        <button role="tab" aria-selected={jaehrlich} className={`chip ${jaehrlich ? "an" : ""}`} onClick={() => setJaehrlich(true)}>
          Jährlich <span className="spar">bis −{maxSpar} %</span>
        </button>
      </div>

      <div className="preise">
        {(["free", "plus", "examen"] as Plan[]).map((p) => {
          const plan = PLAENE[p];
          const preis = jaehrlich ? plan.preisJahr : plan.preisMonat;
          const key = `${p}_${jaehrlich ? "jahr" : "monat"}` as PreisKey;
          const istAktuell = aktuell === p;
          return (
            <section key={p} className={`preiskarte ${p === "examen" ? "hervor" : ""}`}>
              <div className="preis-kopf">
                <h2>{plan.name}</h2>
                <p className="preis-zweck">{ZWECK[p]}</p>
              </div>
              <div className="preis">
                <strong>{preis === null ? "0 €" : euro(preis)}</strong>
                <span>{preis === null ? "für immer" : jaehrlich ? `pro Jahr, das sind ${euro(Math.round((preis / 12) * 100) / 100)} im Monat` : "pro Monat"}</span>
              </div>
              <ul>
                {plan.vorteile.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
              {p === "examen" && <p className="aufpreis">Nur {euro(Math.round(aufpreis * 100) / 100)} im Monat mehr als Plus, dafür das Dreifache an Korrekturen und Handschrift-Erkennung.</p>}
              {istAktuell ? (
                p === "free" ? <span className="hint">Dein aktueller Plan</span> : <button className="sekundaer voll" onClick={verwalten}>Abo verwalten</button>
              ) : p === "free" ? (
                <span className="hint">{aktuell && aktuell !== "free" ? "Downgrade über „Abo verwalten“" : ""}</span>
              ) : aktuell && aktuell !== "free" ? (
                <button className="sekundaer voll" onClick={verwalten}>Wechseln</button>
              ) : (
                <button className={`${p === "examen" ? "primaer" : "sekundaer"} voll`} onClick={() => buchen(key)} disabled={!!laedt}>
                  {laedt === key ? "Weiterleitung …" : `${plan.name} wählen`}
                </button>
              )}
            </section>
          );
        })}
      </div>
      {fehler && <p className="fehler">{fehler}</p>}
      <p className="hint abstand-oben">
        Sichere Bezahlung über Stripe (Karte, SEPA, Apple Pay, Google Pay je nach Freischaltung). Kündigung jederzeit zum Ende des Abrechnungszeitraums. Alle Preise sind Endpreise.
      </p>
    </>
  );
}
