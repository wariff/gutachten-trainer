"use client";

import { useEffect, useRef, useState } from "react";
import { deutscheStimmen, sprechSaetze, stimmName } from "@/lib/vorlesen";

const MERKER = "gt-stimme";
const TEMPI = [1, 1.15, 1.3, 0.9];

/** „Vorlesen“: ein Erzähler liest Sachverhalt und Fallfrage vor (Sprachausgabe des Geräts). */
export default function Vorlesen({
  sachverhalt,
  fallfrage,
}: {
  sachverhalt: string;
  fallfrage?: string;
}) {
  const [moeglich, setMoeglich] = useState(false);
  const [status, setStatus] = useState<"aus" | "laeuft" | "pause">("aus");
  const [tempo, setTempo] = useState(1);
  const [stimmen, setStimmen] = useState<SpeechSynthesisVoice[]>([]);
  const [wahl, setWahl] = useState("");
  const [fortschritt, setFortschritt] = useState(0);
  const lauf = useRef(0);
  const stelle = useRef(0); // laufender Satz, damit ein Wechsel von Tempo oder Stimme nicht von vorn beginnt

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setMoeglich(true);
    const synth = window.speechSynthesis;
    const laden = () => setStimmen(deutscheStimmen(synth.getVoices()));
    laden();
    synth.addEventListener?.("voiceschanged", laden); // Chrome lädt die Liste verzögert
    try {
      setWahl(localStorage.getItem(MERKER) ?? "");
    } catch {}
    return () => {
      synth.removeEventListener?.("voiceschanged", laden);
      synth.cancel();
    };
  }, []);

  // Beim Fallwechsel stoppen
  useEffect(() => {
    stoppen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sachverhalt]);

  function stoppen() {
    if (!("speechSynthesis" in window)) return;
    lauf.current++;
    window.speechSynthesis.cancel();
    setStatus("aus");
    setFortschritt(0);
  }

  function starten(abTempo = tempo, uri = wahl, ab = 0) {
    const synth = window.speechSynthesis;
    synth.cancel();
    synth.resume(); // sonst bleibt Chrome nach einem Wechsel in der Pause stumm
    const id = ++lauf.current;
    const teile = [
      ...sprechSaetze(sachverhalt),
      ...(fallfrage ? ["Fallfrage.", ...sprechSaetze(fallfrage)] : []),
    ];
    const liste = deutscheStimmen(synth.getVoices());
    const stimme = liste.find((v) => v.voiceURI === uri) ?? liste[0];
    let i = ab;
    const weiter = () => {
      if (id !== lauf.current) return;
      if (i >= teile.length) {
        setStatus("aus");
        setFortschritt(0);
        return;
      }
      const u = new SpeechSynthesisUtterance(teile[i]);
      u.lang = "de-DE";
      try {
        if (stimme) u.voice = stimme;
      } catch {
        // manche Browser lehnen die Stimme ab – dann Standardstimme (de-DE)
      }
      u.rate = abTempo;
      u.onend = () => {
        if (id !== lauf.current) return;
        stelle.current = ++i;
        setFortschritt(i / teile.length);
        weiter();
      };
      u.onerror = () => {
        if (id === lauf.current) setStatus("aus");
      };
      synth.speak(u);
    };
    stelle.current = ab;
    setStatus("laeuft");
    setFortschritt(ab / teile.length);
    try {
      weiter();
    } catch {
      setStatus("aus");
    }
  }

  function knopf() {
    const synth = window.speechSynthesis;
    if (status === "aus") starten();
    else if (status === "laeuft") {
      synth.pause();
      setStatus("pause");
    } else {
      synth.resume();
      setStatus("laeuft");
    }
  }

  function tempoWechseln() {
    const neu = TEMPI[(TEMPI.indexOf(tempo) + 1) % TEMPI.length];
    setTempo(neu);
    if (status !== "aus") starten(neu, wahl, stelle.current);
  }

  function stimmeWechseln(uri: string) {
    setWahl(uri);
    try {
      localStorage.setItem(MERKER, uri);
    } catch {}
    starten(tempo, uri, stelle.current);
  }

  if (!moeglich) return null;
  return (
    <div className={`vorlesen ${status !== "aus" ? "an" : ""}`}>
      <button
        type="button"
        className="chip vorlesen-knopf"
        onClick={knopf}
        aria-label={
          status === "laeuft" ? "Vorlesen pausieren" : "Sachverhalt vorlesen"
        }
      >
        <span className="vorlesen-icon" aria-hidden>
          {status === "laeuft" ? (
            <svg viewBox="0 0 16 16" width="14" height="14">
              <rect
                x="3.5"
                y="3"
                width="3"
                height="10"
                rx="1"
                fill="currentColor"
              />
              <rect
                x="9.5"
                y="3"
                width="3"
                height="10"
                rx="1"
                fill="currentColor"
              />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="14" height="14">
              <path
                d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7Z"
                fill="currentColor"
              />
            </svg>
          )}
        </span>
        {status === "aus"
          ? "Vorlesen"
          : status === "laeuft"
            ? "Pause"
            : "Weiter"}
        {status !== "aus" && (
          <span className="vorlesen-welle" aria-hidden>
            <i />
            <i />
            <i />
          </span>
        )}
      </button>
      {status !== "aus" && (
        <>
          <button
            type="button"
            className="chip"
            onClick={tempoWechseln}
            aria-label="Lesetempo ändern"
          >
            {tempo.toLocaleString("de-DE")}×
          </button>
          <button
            type="button"
            className="chip"
            onClick={stoppen}
            aria-label="Vorlesen beenden"
          >
            Stopp
          </button>
          {stimmen.length > 1 && (
            <select
              className="vorlesen-stimme"
              aria-label="Stimme wählen"
              value={stimmen.some((v) => v.voiceURI === wahl) ? wahl : stimmen[0].voiceURI}
              onChange={(e) => stimmeWechseln(e.target.value)}
            >
              {stimmen.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {stimmName(v.name)}
                </option>
              ))}
            </select>
          )}
          <span className="vorlesen-balken" aria-hidden>
            <span style={{ width: `${Math.round(fortschritt * 100)}%` }} />
          </span>
        </>
      )}
    </div>
  );
}
