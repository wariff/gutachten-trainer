"use client";

import { useEffect, useRef, useState } from "react";

/** Bevorzugt hochwertige deutsche Stimmen (Siri/Premium/Enhanced/Google/Microsoft Natural). */
function besteStimme(): SpeechSynthesisVoice | null {
  const alle = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang?.toLowerCase().startsWith("de"));
  if (!alle.length) return null;
  const punkte = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase();
    let p = 0;
    if (/premium|enhanced|erweitert|siri/.test(n)) p += 5;
    if (/natural|neural|online/.test(n)) p += 4;
    if (/google/.test(n)) p += 3;
    if (/anna|helena|petra|markus|yannick|katja|conrad/.test(n)) p += 1;
    if (v.lang === "de-DE") p += 1;
    if (v.localService) p += 0.5;
    return p;
  };
  return [...alle].sort((a, b) => punkte(b) - punkte(a))[0];
}

/** Text in Sätze zerlegen – kurze Stücke laufen auf iOS zuverlässiger als ein langer Block. */
function saetze(text: string): string[] {
  return (
    text.replace(/\s+/g, " ").match(/[^.!?…]+(?:[.!?…]+["“”«»‘’]?|$)/g) ?? [
      text,
    ]
  )
    .map((s) => s.trim())
    .filter(Boolean);
}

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
  const [fortschritt, setFortschritt] = useState(0);
  const lauf = useRef(0);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setMoeglich(true);
    window.speechSynthesis.getVoices(); // Stimmenliste anstoßen (lädt in Chrome asynchron)
    return () => window.speechSynthesis.cancel();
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

  function starten(abTempo = tempo) {
    const synth = window.speechSynthesis;
    synth.cancel();
    const id = ++lauf.current;
    const teile = [
      ...saetze(sachverhalt),
      ...(fallfrage ? ["Fallfrage.", ...saetze(fallfrage)] : []),
    ];
    const stimme = besteStimme();
    let i = 0;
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
        i++;
        setFortschritt(i / teile.length);
        weiter();
      };
      u.onerror = () => {
        if (id === lauf.current) setStatus("aus");
      };
      synth.speak(u);
    };
    setStatus("laeuft");
    setFortschritt(0);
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
    if (status !== "aus") starten(neu); // neues Tempo gilt sofort (von vorn)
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
          <span className="vorlesen-balken" aria-hidden>
            <span style={{ width: `${Math.round(fortschritt * 100)}%` }} />
          </span>
        </>
      )}
    </div>
  );
}
