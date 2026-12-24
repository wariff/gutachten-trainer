"use client";

import { useEffect, useRef, useState } from "react";
import { ABO_ZUSTIMMUNG } from "@/lib/zustimmung";
import Kaufhinweis from "./Kaufhinweis";
import { euro, PLAENE, type PreisKey } from "@/lib/plaene";

type Abo = { plan: string; limits: Record<string, number>; nutzung: Record<string, number> };

const JA = <span className="haken" role="img" aria-label="enthalten" />;
const NEIN = <span className="hint">nein</span>;
const ersparnis = (monat: number, jahr: number) => Math.round((1 - jahr / (monat * 12)) * 100);

/**
 * Upgrade-Angebot nach jedem Login im Free-Plan.
 * Aufbau: Aufmerksamkeit → echter Engpass (eigene Nutzung) → Nutzen/Vergleich → Preisanker (Jahr) → Risiko senken → Handlung.
 * Bewusst ohne erfundene Bewertungen, Nutzerzahlen oder künstliche Countdowns (UWG).
 */
export default function UpsellFenster({ onSchliessen }: { onSchliessen: () => void }) {
  const [jaehrlich, setJaehrlich] = useState(true);
  const [abo, setAbo] = useState<Abo | null>(null);
  const [zustimmung, setZustimmung] = useState(false);
  const [fehlt, setFehlt] = useState(false);
  const feld = useRef<HTMLInputElement>(null);
  const [laedt, setLaedt] = useState<PreisKey | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const kaufRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/abo").then((r) => r.json()).then(setAbo).catch(() => {});
    const vorher = document.activeElement as HTMLElement | null;
    kaufRef.current?.focus({ preventScroll: true });
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onSchliessen();
      if (e.key !== "Tab") return;
      // Tastaturfokus im Fenster halten.
      const knoepfe = [...(dialogRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input, a[href]") ?? [])];
      if (!knoepfe.length) return;
      const erster = knoepfe[0], letzter = knoepfe[knoepfe.length - 1];
      const aktiv = document.activeElement;
      const draussen = !dialogRef.current?.contains(aktiv);
      if (e.shiftKey && (aktiv === erster || draussen)) {
        e.preventDefault();
        letzter.focus();
      } else if (!e.shiftKey && (aktiv === letzter || draussen)) {
        e.preventDefault();
        erster.focus();
      }
    };
    window.addEventListener("keydown", taste);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", taste);
      document.body.style.overflow = "";
      vorher?.focus?.({ preventScroll: true });
    };
  }, [onSchliessen]);

  async function buchen(preis: PreisKey) {
    if (!zustimmung) {
      setFehlt(true);
      return feld.current?.focus();
    }
    setLaedt(preis);
    setFehler(null);
    try {
      const r = await fetch("/api/stripe/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preis, zustimmung }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.fehler);
      window.location.href = d.url;
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Das hat nicht geklappt. Bitte versuche es erneut.");
      setLaedt(null);
    }
  }

  const free = PLAENE.free.limits;
  const genutzt = abo?.nutzung?.auswertung ?? 0;
  const zeile = (label: string, f: React.ReactNode, p: React.ReactNode, e: React.ReactNode) => (
    <tr>
      <th scope="row">{label}</th>
      <td>{f}</td>
      <td>{p}</td>
      <td className="hervor">{e}</td>
    </tr>
  );

  const karte = (plan: "plus" | "examen") => {
    const P = PLAENE[plan];
    const key = `${plan}_${jaehrlich ? "jahr" : "monat"}` as PreisKey;
    const proMonat = jaehrlich ? P.preisJahr! / 12 : P.preisMonat!;
    const empfohlen = plan === "examen";
    return (
      <div className={`upsell-plan ${empfohlen ? "empfohlen" : ""}`}>
        {empfohlen && <span className="upsell-band">Empfohlen fürs Examen</span>}
        <strong>{P.name}</strong>
        <div className="upsell-preis">
          {euro(Math.round(proMonat * 100) / 100)}
          <span> im Monat</span>
        </div>
        <p className="upsell-klein">
          {jaehrlich ? (
            <>
              {euro(P.preisJahr!)} jährlich, <b>{ersparnis(P.preisMonat!, P.preisJahr!)} % gespart</b>
            </>
          ) : (
            "monatlich kündbar"
          )}
        </p>
        <button ref={empfohlen ? kaufRef : undefined} className={empfohlen ? "primaer" : "sekundaer"} disabled={laedt !== null} onClick={() => buchen(key)}>
          {laedt === key ? "Weiter zur Zahlung …" : `${P.name} freischalten`}
        </button>
      </div>
    );
  };

  return (
    <div className="upsell-schleier" onClick={onSchliessen}>
      <div ref={dialogRef} className="upsell" role="dialog" aria-modal="true" aria-labelledby="upsell-titel" onClick={(e) => e.stopPropagation()}>
        <button className="upsell-zu" aria-label="Schließen" onClick={onSchliessen}>
          ×
        </button>

        <h2 id="upsell-titel">Mehr Klausuren schreiben, mehr Feedback bekommen</h2>
        <p className="upsell-lead">
          Im Free-Plan siehst du nur die drei wichtigsten Anmerkungen zu deiner Lösung. Der Rest der Korrektur, die Musterlösung und der Tutor bleiben
          gesperrt. Mit Plus oder Examen bekommst du zu deutlich mehr Bearbeitungen vollständiges Feedback.
        </p>

        {abo && abo.plan === "free" && (
          <div className="upsell-nutzung">
            <span>Diesen Monat genutzt</span>
            <span className="balken">
              <span style={{ width: `${Math.min(100, (genutzt / free.auswertung) * 100)}%` }} />
            </span>
            <b>
              {genutzt} von {free.auswertung} Kurzkorrekturen
            </b>
          </div>
        )}

        <table className="upsell-vergleich">
          <thead>
            <tr>
              <th />
              <th>Free</th>
              <th>Plus</th>
              <th className="hervor">Examen</th>
            </tr>
          </thead>
          <tbody>
            {zeile("Korrekturen im Monat", free.auswertung, PLAENE.plus.limits.auswertung, PLAENE.examen.limits.auswertung)}
            {zeile("Vollständige Randkorrektur", "Top 3", JA, JA)}
            {zeile("Musterlösung und Rückfragen an den Tutor", NEIN, JA, JA)}
            {zeile("Rep-Fallbesprechungen", free.rep, PLAENE.plus.limits.rep, PLAENE.examen.limits.rep)}
            {zeile("Geführte Trainings", free.training, PLAENE.plus.limits.training, PLAENE.examen.limits.training)}
            {zeile("Upload als PDF oder Word", NEIN, JA, JA)}
            {zeile("Handschrift-Erkennung", NEIN, NEIN, `${PLAENE.examen.limits.ocr_seiten} Seiten im Monat`)}
          </tbody>
        </table>

        <div className="upsell-umschalter" role="group" aria-label="Abrechnung">
          <button className={jaehrlich ? "an" : ""} onClick={() => setJaehrlich(true)}>
            Jährlich <span className="upsell-spar">bis −{Math.max(ersparnis(PLAENE.plus.preisMonat!, PLAENE.plus.preisJahr!), ersparnis(PLAENE.examen.preisMonat!, PLAENE.examen.preisJahr!))} %</span>
          </button>
          <button className={!jaehrlich ? "an" : ""} onClick={() => setJaehrlich(false)}>
            Monatlich
          </button>
        </div>

        <div className="upsell-plaene">
          {karte("plus")}
          {karte("examen")}
        </div>
        <Kaufhinweis text={ABO_ZUSTIMMUNG} an={zustimmung} setAn={setZustimmung} feld={feld} fehlt={fehlt && !zustimmung} />
        {fehler && <p className="fehler">{fehler}</p>}

        <ul className="upsell-vertrauen">
          <li>Sichere Zahlung über Stripe; die verfügbaren Zahlungsarten siehst du dort vor dem Kauf</li>
          <li>Endpreise. Monatsabos jederzeit zum Ende des Abrechnungsmonats kündbar, Jahresabos zum Ende des ersten Jahres, danach mit einem Monat Frist</li>
          <li>Dein Lernstand bleibt in jedem Plan erhalten</li>
        </ul>

        <button className="textlink upsell-spaeter" onClick={onSchliessen}>
          Weiter mit Free
        </button>
      </div>
    </div>
  );
}
