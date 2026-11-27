"use client";

import { useEffect, useMemo, useState } from "react";
import { FEHLERKATEGORIEN, KATEGORIE_LABEL, Korrektur, Randbemerkung } from "@/lib/korrektur";

export type OeffentlicherFall = {
  id: string;
  titel: string;
  rechtsgebiet: string;
  sachverhalt: string;
  fallfrage: string;
};

type Profil = Record<string, number>;
const PROFIL_KEY = "gutachten-trainer:fehlerprofil";
const VERLAUF_KEY = "gutachten-trainer:verlauf";
const ENTWURF_KEY = (fallId: string) => `gutachten-trainer:entwurf:${fallId}`;

type Verlauf = Record<string, { punkte: number; datum: string }[]>;

function lese<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function schreibe(key: string, wert: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(wert));
  } catch {
    /* Speicher nicht verfügbar */
  }
}

function ladeProfil(): Profil {
  try {
    return JSON.parse(localStorage.getItem(PROFIL_KEY) || "{}");
  } catch {
    return {};
  }
}
function speichereProfil(p: Profil) {
  try {
    localStorage.setItem(PROFIL_KEY, JSON.stringify(p));
  } catch {
    /* Speicher nicht verfügbar */
  }
}

function notenstufe(p: number) {
  if (p >= 16) return "sehr gut";
  if (p >= 13) return "gut";
  if (p >= 10) return "vollbefriedigend";
  if (p >= 7) return "befriedigend";
  if (p >= 4) return "ausreichend";
  if (p >= 1) return "mangelhaft";
  return "ungenügend";
}

export default function Trainer({ faelle }: { faelle: OeffentlicherFall[] }) {
  const [fallId, setFallId] = useState(faelle[0]?.id ?? "eigen");
  const [eigenerSV, setEigenerSV] = useState("");
  const [eigeneFrage, setEigeneFrage] = useState("");
  const [loesung, setLoesung] = useState("");
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [korrektur, setKorrektur] = useState<Korrektur | null>(null);
  const [eingereicht, setEingereicht] = useState("");
  const [profil, setProfil] = useState<Profil>({});
  const [verlauf, setVerlauf] = useState<Verlauf>({});

  useEffect(() => {
    setProfil(ladeProfil());
    setVerlauf(lese<Verlauf>(VERLAUF_KEY, {}));
  }, []);

  // Entwurf pro Fall laden …
  useEffect(() => {
    setLoesung(lese<string>(ENTWURF_KEY(fallId), ""));
    setKorrektur(null);
    setFehler(null);
  }, [fallId]);

  // … und beim Tippen speichern.
  useEffect(() => {
    const t = setTimeout(() => schreibe(ENTWURF_KEY(fallId), loesung), 400);
    return () => clearTimeout(t);
  }, [fallId, loesung]);

  const fall = faelle.find((f) => f.id === fallId);

  async function korrigieren() {
    setLaedt(true);
    setFehler(null);
    setKorrektur(null);
    try {
      const res = await fetch("/api/korrektur", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          fall ? { fallId, loesung } : { eigenerSachverhalt: eigenerSV, eigeneFallfrage: eigeneFrage, loesung }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.fehler || "Fehler");
      setKorrektur(data);
      setEingereicht(loesung);
      const neu = { ...profil };
      for (const r of data.randbemerkungen as Randbemerkung[]) {
        if (r.kategorie !== "lob") neu[r.kategorie] = (neu[r.kategorie] || 0) + 1;
      }
      neu.__versuche = (neu.__versuche || 0) + 1;
      setProfil(neu);
      speichereProfil(neu);
      const v = { ...verlauf, [fallId]: [...(verlauf[fallId] || []), { punkte: data.punkte, datum: new Date().toISOString() }].slice(-20) };
      setVerlauf(v);
      schreibe(VERLAUF_KEY, v);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLaedt(false);
    }
  }

  const bemerkungenProZeile = useMemo(() => {
    const m = new Map<number, Randbemerkung[]>();
    korrektur?.randbemerkungen.forEach((r) => m.set(r.zeile, [...(m.get(r.zeile) || []), r]));
    return m;
  }, [korrektur]);

  const topFehler = FEHLERKATEGORIEN.filter((k) => profil[k])
    .sort((a, b) => profil[b] - profil[a])
    .slice(0, 5);

  return (
    <>
      <section className="card">
        <label>
          Fall
          <select value={fallId} onChange={(e) => setFallId(e.target.value)}>
            {faelle.map((f) => (
              <option key={f.id} value={f.id}>
                {f.rechtsgebiet}: {f.titel}
              </option>
            ))}
            <option value="eigen">Eigener Sachverhalt</option>
          </select>
        </label>

        {fall ? (
          <div className="sv">
            <p>{fall.sachverhalt}</p>
            <p className="frage">{fall.fallfrage}</p>
          </div>
        ) : (
          <>
            <label>
              Sachverhalt
              <textarea rows={5} value={eigenerSV} onChange={(e) => setEigenerSV(e.target.value)} />
            </label>
            <label>
              Fallfrage
              <input value={eigeneFrage} onChange={(e) => setEigeneFrage(e.target.value)} />
            </label>
          </>
        )}

        <label>
          Deine Lösung im Gutachtenstil
          <textarea
            id="loesung"
            rows={14}
            value={loesung}
            onChange={(e) => setLoesung(e.target.value)}
            placeholder="B könnte gegen A einen Anspruch auf … aus § … haben. Dazu müsste …"
          />
        </label>
        <div className="row">
          <span className="hint">{loesung.length} Zeichen</span>
          <button onClick={korrigieren} disabled={laedt || loesung.trim().length < 100}>
            {laedt ? "Wird korrigiert …" : "Korrigieren"}
          </button>
        </div>
        {fehler && <p className="fehler">{fehler}</p>}
      </section>

      {korrektur && (
        <section className="card">
          <div className="punkte">
            <strong>{korrektur.punkte}</strong> Punkte <span>({notenstufe(korrektur.punkte)})</span>
          </div>
          <p>{korrektur.votum}</p>
          {korrektur.staerken.length > 0 && (
            <ul className="staerken">
              {korrektur.staerken.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          )}

          <h2>Deine Lösung mit Randbemerkungen</h2>
          <div className="korrigiert">
            {eingereicht.split("\n").map((zeile, i) => {
              const rb = bemerkungenProZeile.get(i + 1) || [];
              return (
                <div key={i} className={`zeile ${rb.length ? "markiert" : ""}`}>
                  <span className="nr">{i + 1}</span>
                  <span className="text">{zeile || " "}</span>
                  <span className="rand">
                    {rb.map((r, j) => (
                      <span key={j} className={`rb ${r.kategorie === "lob" ? "lob" : ""}`}>
                        {r.kategorie !== "lob" && <b>{KATEGORIE_LABEL[r.kategorie]}: </b>}
                        {r.kommentar}
                      </span>
                    ))}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="next">
            <b>Nächster Schritt:</b> {korrektur.naechsterSchritt}
          </p>

          {(verlauf[fallId]?.length ?? 0) > 1 && (
            <p className="hint verlauf">
              Verlauf bei diesem Fall: {verlauf[fallId].map((v) => v.punkte).join(" → ")} Punkte
            </p>
          )}
          <div className="row">
            <span className="hint">Randbemerkungen einarbeiten und erneut einreichen.</span>
            <button
              onClick={() => {
                document.getElementById("loesung")?.focus();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Überarbeiten
            </button>
          </div>
        </section>
      )}

      {topFehler.length > 0 && (
        <section className="card">
          <h2>Dein Fehlerprofil</h2>
          <p className="hint">{profil.__versuche || 0} korrigierte Versuche (lokal gespeichert)</p>
          <ul className="profil">
            {topFehler.map((k) => (
              <li key={k}>
                <span>{KATEGORIE_LABEL[k]}</span>
                <span className="bar" style={{ width: `${Math.min(100, profil[k] * 12)}%` }} />
                <span>{profil[k]}×</span>
              </li>
            ))}
          </ul>
          <button
            className="link"
            onClick={() => {
              setProfil({});
              speichereProfil({});
            }}
          >
            Profil zurücksetzen
          </button>
        </section>
      )}
    </>
  );
}
