"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ABO_ZUSTIMMUNG } from "@/lib/zustimmung";
import { START_TEXT } from "@/lib/start";
import Kaufhinweis from "../Kaufhinweis";
import { usePhase } from "../StartPhase";
import Warteliste from "../Warteliste";
import { euro, PLAENE, PUNKTE_PAKETE, PUNKTE_PREIS, REP_ANTWORTEN, TUTOR_FRAGEN_JE_KORREKTUR, type Plan, type PreisKey } from "@/lib/plaene";

const ZWECK: Partial<Record<Plan, string>> = { free: "Zum Ausprobieren", plus: "Für Übungen und Semesterklausuren", examen: "Für die Examensvorbereitung" };

export default function Preise({ punkte }: { punkte: boolean }) {
  const zu = usePhase() === "warteliste";
  const [jaehrlich, setJaehrlich] = useState(false);
  const [aktuell, setAktuell] = useState<Plan | null>(null);
  const [zustimmung, setZustimmung] = useState(false);
  const [fehlt, setFehlt] = useState(false);
  const feld = useRef<HTMLInputElement>(null);
  const [laedt, setLaedt] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const abgebrochen = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("abo") === "abgebrochen";

  useEffect(() => {
    fetch("/api/abo").then((r) => r.json()).then((d) => setAktuell(d.plan)).catch(() => {});
  }, []);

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
        <h1>Feedback auf deine Gutachten, wann immer du übst</h1>
        <p className="lead">Feedback in Minuten, statt wochenlang auf eine Korrektur zu warten. Der Einstieg ist kostenlos, Monatsabos sind jederzeit zum Ende des Abrechnungsmonats kündbar.</p>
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
              {p === "examen" && <p className="aufpreis">{euro(Math.round(aufpreis * 100) / 100)} im Monat mehr als Plus, dafür doppelt so viele Korrekturen und Besprechungen und die Handschrift-Erkennung.</p>}
              {istAktuell ? (
                p === "free" ? <span className="hint">Dein aktueller Plan</span> : <button className="sekundaer voll" onClick={verwalten}>Abo verwalten</button>
              ) : p === "free" ? (
                <span className="hint">{aktuell && aktuell !== "free" ? "Downgrade über „Abo verwalten“" : ""}</span>
              ) : aktuell && aktuell !== "free" ? (
                <button className="sekundaer voll" onClick={verwalten}>Wechseln</button>
              ) : zu ? null : (
                <button className={`${p === "examen" ? "primaer" : "sekundaer"} voll`} onClick={() => buchen(key)} disabled={!!laedt}>
                  {laedt === key ? "Weiterleitung …" : `${plan.name} wählen`}
                </button>
              )}
            </section>
          );
        })}
      </div>
      {zu && (!aktuell || aktuell === "free") && (
        <section className="block">
          <h2 className="label">Abos gibt es ab dem {START_TEXT}</h2>
          <Warteliste login={false} />
        </section>
      )}
      {!zu && (!aktuell || aktuell === "free" || aktuell === "campus") && <Kaufhinweis text={ABO_ZUSTIMMUNG} an={zustimmung} setAn={setZustimmung} feld={feld} fehlt={fehlt && !zustimmung} />}
      {fehler && <p className="fehler">{fehler}</p>}
      <section className="block" id="nutzungsgrenze">
        <h2 className="label">Was im Umfang steckt</h2>
        <dl className="angaben">
          <div>
            <dt>Neuer Monat</dt>
            <dd>Alle Kontingente starten jeden Monat an dem Tag neu, an dem dein Abo begonnen hat, auch beim Jahresabo. In Free zählt der Tag deiner Registrierung. Nicht Genutztes verfällt.</dd>
          </div>
          <div>
            <dt>Je Vorgang</dt>
            <dd>Eine Rep-Fallbesprechung umfasst bis zu {REP_ANTWORTEN} Antworten von dir. In Plus und Examen kannst du dem Tutor zu jeder Korrektur {TUTOR_FRAGEN_JE_KORREKTUR} Rückfragen stellen. Eine überarbeitete Lösung zählt als neue Korrektur.</dd>
          </div>
          <div>
            <dt>Nutzungsgrenze</dt>
            <dd>
              Jede KI-Antwort verursacht Rechenkosten. Pro Konto und Monat sind sie begrenzt: {euro(PLAENE.free.deckelCent / 100)} in Free, {euro(PLAENE.plus.deckelCent / 100)} in Plus und {euro(PLAENE.examen.deckelCent / 100)} in Examen. Nach unserer Schätzung reicht das bei Texten üblicher Länge für alle Kontingente. Bei vielen sehr langen Texten kann die Grenze früher erreicht sein, dann pausieren die KI-Funktionen, bis dein nächster Monat beginnt. Deinen Stand siehst du in den Einstellungen.
            </dd>
          </div>
          {punkte && (
            <div>
              <dt>Punkte</dt>
              <dd>
                Kontingent aufgebraucht? In Plus, Examen und Campus kannst du Punkte nachkaufen: {Object.values(PUNKTE_PAKETE).map((x) => `${x.punkte} für ${euro(x.betrag / 100)}`).join(" oder ")}. Ein Training kostet {PUNKTE_PREIS.training} Punkt, eine Korrektur {PUNKTE_PREIS.auswertung}, eine Korrektur zu einem eigenen Sachverhalt {PUNKTE_PREIS.auswertung! + PUNKTE_PREIS.eigen!} und eine Rep-Fallbesprechung {PUNKTE_PREIS.rep}. Punkte laufen nicht ab.
              </dd>
            </div>
          )}
        </dl>
      </section>
      <p className="hint abstand-oben">
        Sichere Bezahlung über Stripe (Karte, SEPA, Apple Pay, Google Pay je nach Freischaltung). Alle Preise sind Endpreise. Monatsabos kannst du jederzeit zum Ende des Abrechnungsmonats kündigen, Jahresabos zum Ende des ersten Jahres und danach jederzeit mit einem Monat Frist: <Link href="/kuendigen" className="textlink">Verträge hier kündigen</Link>.
      </p>
    </>
  );
}
