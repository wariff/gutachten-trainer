"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePhase } from "../StartPhase";
import Warteliste from "../Warteliste";
import { useEffect, useRef, useState } from "react";
import { schreibeEigenenFall } from "@/lib/speicher";
import UpgradeHinweis from "../UpgradeHinweis";

type Feld = "aufgabe" | "loesung";
type Ocr = { text: string; engine: string; qualitaet: number; warnung?: string };

const ENGINE: Record<string, string> = {
  docx: "Word-Datei",
  text: "Textdatei",
  "pdf-text": "PDF-Textebene",
  mistral: "Mistral OCR",
  claude: "Claude Vision",
  "mistral+claude": "Mistral OCR + Claude Vision",
};

function Upload({ feld, onText }: { feld: Feld; onText: (o: Ocr) => void }) {
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [ziehen, setZiehen] = useState(false);

  async function hochladen(datei: File) {
    setLaedt(true);
    setFehler(null);
    try {
      const fd = new FormData();
      fd.append("datei", datei);
      const res = await fetch("/api/ocr", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.fehler || "Upload fehlgeschlagen");
      onText(data);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally {
      setLaedt(false);
    }
  }

  return (
    <div
      className={`dropzone ${ziehen ? "ziehen" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setZiehen(true);
      }}
      onDragLeave={() => setZiehen(false)}
      onDrop={(e) => {
        e.preventDefault();
        setZiehen(false);
        const f = e.dataTransfer.files[0];
        if (f) hochladen(f);
      }}
    >
      <input
        id={`datei-${feld}`}
        type="file"
        accept=".pdf,.docx,.txt,image/jpeg,image/png,image/webp"
        capture={feld === "loesung" ? "environment" : undefined}
        onChange={(e) => e.target.files?.[0] && hochladen(e.target.files[0])}
        hidden
      />
      <label htmlFor={`datei-${feld}`} className="dropzone-inhalt">
        {laedt ? (
          <>
            <span className="spinner" aria-hidden /> Text wird erkannt … (Handschrift kann bis zu einer Minute dauern)
          </>
        ) : (
          <>
            <strong>Datei wählen oder hierher ziehen</strong>
            <span className="hint">PDF, Word oder Foto, auch von Handschrift. Höchstens 20 MB und 30 Seiten.</span>
          </>
        )}
      </label>
      {fehler && <UpgradeHinweis text={fehler} />}
    </div>
  );
}

function Pruefung({ titel, text, setText, ocr }: { titel: string; text: string; setText: (t: string) => void; ocr: Ocr | null }) {
  const zeilen = text.split("\n").length;
  const gutterRef = useRef<HTMLDivElement>(null);
  return (
    <div className="ocr-review">
      <div className="kopf">
        <h3>{titel}</h3>
        {ocr && (
          <span className="hint">
            {ENGINE[ocr.engine] ?? ocr.engine}, Erkennung {Math.round(ocr.qualitaet * 100)} % sicher
          </span>
        )}
      </div>
      {ocr?.warnung && <p className="hinweis">{ocr.warnung}</p>}
      <div className="nummeriert">
        <div className="gutter" aria-hidden ref={gutterRef}>
          {Array.from({ length: zeilen }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onScroll={(e) => gutterRef.current && (gutterRef.current.scrollTop = e.currentTarget.scrollTop)} // Nummern laufen mit
          wrap="off"
          spellCheck
          aria-label={titel}
        />
      </div>
    </div>
  );
}

export default function Neu() {
  // Upload nur mit Konto: Solange nicht feststeht, ob angemeldet, nichts anbieten.
  const [zugang, setZugang] = useState<"pruefen" | "ja" | "nein">("pruefen");
  useEffect(() => {
    fetch("/api/auth/ich")
      .then((r) => r.json())
      .then((d: { angemeldet: boolean; loginPflicht?: boolean }) => setZugang(d.angemeldet || d.loginPflicht === false ? "ja" : "nein"))
      .catch(() => setZugang("nein"));
  }, []);
  if (zugang !== "ja") return <NeuGesperrt pruefen={zugang === "pruefen"} />;
  return <NeuFormular />;
}

function NeuGesperrt({ pruefen }: { pruefen: boolean }) {
  const offen = usePhase() === "offen";
  return (
    <>
      <header className="seitenkopf">
        <h1>Eigene Aufgabe hochladen</h1>
        <p className="lead">Lade Sachverhalt und Bearbeitung als Foto, PDF oder Word hoch und lass sie auswerten.</p>
      </header>
      {!pruefen && (
        <div className="leer-box">
          <p>
            <b>Bitte melde dich an, um eigene Aufgaben hochzuladen.</b> Das Konto ist kostenlos. Deine Klausuren und dein Lernstand gehen damit auf
            keinem Gerät verloren.
          </p>
          <Link className="primaer" href="/anmelden?weiter=/neu">
            {offen ? "Anmelden oder registrieren" : "Anmelden"}
          </Link>
          {!offen && <Warteliste login={false} />}
        </div>
      )}
    </>
  );
}

function NeuFormular() {
  const router = useRouter();
  const [schritt, setSchritt] = useState(1);
  const [aufgabe, setAufgabe] = useState("");
  const [aufgabeOcr, setAufgabeOcr] = useState<Ocr | null>(null);
  const [loesung, setLoesung] = useState("");
  const [loesungOcr, setLoesungOcr] = useState<Ocr | null>(null);
  const [frage, setFrage] = useState("");
  const [hausarbeit, setHausarbeit] = useState(false);

  function los(modus: "schritt" | "frei") {
    schreibeEigenenFall({ sachverhalt: aufgabe.trim(), fallfrage: frage.trim(), hausarbeit, loesung: modus === "frei" ? loesung.trim() : undefined });
    router.push(modus === "schritt" ? "/training/eigen" : "/fall/eigen");
  }

  return (
    <>
      <header className="seitenkopf">
        <h1>Eigene Aufgabe hochladen</h1>
        <p className="lead">
          Lade den Sachverhalt als Foto, PDF oder Word hoch, dazu auf Wunsch deine Bearbeitung, auch handschriftlich. Dateien werden nur
          zur Texterkennung verarbeitet und nicht gespeichert.
        </p>
      </header>

      <ol className="wizard-schritte" aria-label="Schritte">
        {["Aufgabe", "Deine Bearbeitung", "Prüfen", "Modus"].map((s, i) => (
          <li key={s} className={schritt === i + 1 ? "aktiv" : schritt > i + 1 ? "fertig" : ""}>
            <span className="kreis">{schritt > i + 1 ? <span className="haken" /> : i + 1}</span>
            <span className="name">{s}</span>
          </li>
        ))}
      </ol>

      {schritt === 1 && (
        <section className="wizard">
          <Upload feld="aufgabe" onText={(o) => (setAufgabe(o.text), setAufgabeOcr(o), setSchritt(2))} />
          <p className="oder">oder Text einfügen</p>
          <textarea rows={8} value={aufgabe} onChange={(e) => setAufgabe(e.target.value)} placeholder="Sachverhalt hier einfügen …" />
          <label>
            Fallfrage (falls nicht im Text)
            <input value={frage} onChange={(e) => setFrage(e.target.value)} placeholder="z. B. Strafbarkeit des T?" />
          </label>
          <div className="knopfreihe">
            <button className="primaer" disabled={aufgabe.trim().length < 50} onClick={() => setSchritt(2)}>
              Weiter
            </button>
          </div>
        </section>
      )}

      {schritt === 2 && (
        <section className="wizard">
          <p className="fliesstext">
            Hast du die Klausur schon geschrieben? Lade deine Bearbeitung hoch, auch als Foto der Handschrift. Sonst überspringst du diesen Schritt und
            trainierst geführt.
          </p>
          <Upload feld="loesung" onText={(o) => (setLoesung(o.text), setLoesungOcr(o), setSchritt(3))} />
          <p className="oder">oder Text einfügen</p>
          <textarea rows={8} value={loesung} onChange={(e) => setLoesung(e.target.value)} placeholder="Deine Bearbeitung (optional) …" />
          <div className="knopfreihe">
            <button className="sekundaer" onClick={() => setSchritt(1)}>
              Zurück
            </button>
            <button className="primaer" onClick={() => setSchritt(3)}>
              {loesung.trim() ? "Weiter" : "Überspringen"}
            </button>
          </div>
        </section>
      )}

      {schritt === 3 && (
        <section className="wizard">
          <p className="fliesstext">
            Bitte prüfe den erkannten Text und korrigiere Erkennungsfehler. Die Zeilennummern sind die Grundlage für die Randbemerkungen.
          </p>
          <Pruefung titel="Sachverhalt" text={aufgabe} setText={setAufgabe} ocr={aufgabeOcr} />
          {loesung.trim() && <Pruefung titel="Deine Bearbeitung" text={loesung} setText={setLoesung} ocr={loesungOcr} />}
          <div className="knopfreihe">
            <button className="sekundaer" onClick={() => setSchritt(2)}>
              Zurück
            </button>
            <button className="primaer" disabled={aufgabe.trim().length < 50} onClick={() => setSchritt(4)}>
              Text bestätigen
            </button>
          </div>
        </section>
      )}

      {schritt === 4 && (
        <section className="wizard">
          <label className="check">
            <input type="checkbox" checked={hausarbeit} onChange={(e) => setHausarbeit(e.target.checked)} />
            Das ist Teil einer laufenden Hausarbeit (dann nur methodische Hinweise)
          </label>
          <div className="modus-karten">
            <button className="modus-karte" onClick={() => los("schritt")}>
              <span className="label">Empfohlen</span>
              <strong>Schritt für Schritt trainieren</strong>
              <span>Der Fall wird in Prüfungsschritte zerlegt. Du schreibst selbst, mit gestuften Hinweisen statt Lösung.</span>
            </button>
            <button className="modus-karte" onClick={() => los("frei")} disabled={loesung.trim().length < 100}>
              <span className="label">{loesung.trim() ? "Nachbereitung" : "Bearbeitung nötig"}</span>
              <strong>Bearbeitung auswerten lassen</strong>
              <span>Randbemerkungen mit Schweregrad und Punktespanne. Danach schreibst du die schwächsten Abschnitte gezielt neu.</span>
            </button>
          </div>
        </section>
      )}
    </>
  );
}
