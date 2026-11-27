"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FEHLERKATEGORIEN, KATEGORIE_LABEL, Korrektur, Randbemerkung } from "@/lib/korrektur";

export type OeffentlicherFall = {
  id: string;
  titel: string;
  rechtsgebiet: string;
  sachverhalt: string;
  fallfrage: string;
};

type Profil = Record<string, number>;
type Verlauf = Record<string, { punkte: number; datum: string }[]>;

const PROFIL_KEY = "gutachten-trainer:fehlerprofil";
const VERLAUF_KEY = "gutachten-trainer:verlauf";
const ENTWURF_KEY = (fallId: string) => `gutachten-trainer:entwurf:${fallId}`;
const MIN_ZEICHEN = 100;
const MAX_ZEICHEN = 20000;

const BAUSTEINE: { label: string; text: string; tipp: string }[] = [
  { label: "Obersatz", text: "… könnte … haben. Dazu müsste …", tipp: "Hypothese im Konjunktiv" },
  { label: "Fraglich", text: "Fraglich ist, ob …", tipp: "Problem einleiten" },
  { label: "Definition", text: "… ist/sind …", tipp: "Begriff abstrakt definieren" },
  { label: "Subsumtion", text: "Hier …", tipp: "Sachverhalt unter Definition fassen" },
  { label: "Ergebnis", text: "Somit …", tipp: "Zwischenergebnis im Indikativ" },
];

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

function notenstufe(p: number) {
  if (p >= 16) return "sehr gut";
  if (p >= 13) return "gut";
  if (p >= 10) return "vollbefriedigend";
  if (p >= 7) return "befriedigend";
  if (p >= 4) return "ausreichend";
  if (p >= 1) return "mangelhaft";
  return "ungenügend";
}

function gebiet(rechtsgebiet: string) {
  return rechtsgebiet.split("–")[0].trim();
}

export default function Trainer({ faelle }: { faelle: OeffentlicherFall[] }) {
  const [fallId, setFallId] = useState(faelle[0]?.id ?? "eigen");
  const [filter, setFilter] = useState("Alle");
  const [eigenerSV, setEigenerSV] = useState("");
  const [eigeneFrage, setEigeneFrage] = useState("");
  const [loesung, setLoesung] = useState("");
  const [gespeichert, setGespeichert] = useState(true);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [korrektur, setKorrektur] = useState<Korrektur | null>(null);
  const [eingereicht, setEingereicht] = useState("");
  const [aktiveZeile, setAktiveZeile] = useState<number | null>(null);
  const [profil, setProfil] = useState<Profil>({});
  const [verlauf, setVerlauf] = useState<Verlauf>({});
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const ergebnisRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setProfil(lese<Profil>(PROFIL_KEY, {}));
    setVerlauf(lese<Verlauf>(VERLAUF_KEY, {}));
  }, []);

  useEffect(() => {
    setLoesung(lese<string>(ENTWURF_KEY(fallId), ""));
    setKorrektur(null);
    setFehler(null);
    setGespeichert(true);
  }, [fallId]);

  useEffect(() => {
    setGespeichert(false);
    const t = setTimeout(() => {
      schreibe(ENTWURF_KEY(fallId), loesung);
      setGespeichert(true);
    }, 500);
    return () => clearTimeout(t);
  }, [fallId, loesung]);

  const fall = faelle.find((f) => f.id === fallId);
  const gebiete = ["Alle", ...Array.from(new Set(faelle.map((f) => gebiet(f.rechtsgebiet))))];
  const sichtbar = faelle.filter((f) => filter === "Alle" || gebiet(f.rechtsgebiet) === filter);
  const zeichen = loesung.trim().length;
  const bereit =
    zeichen >= MIN_ZEICHEN && zeichen <= MAX_ZEICHEN && (fall || (eigenerSV.trim() && eigeneFrage.trim()));
  const schritt = korrektur ? 3 : zeichen > 0 ? 2 : 1;

  async function korrigieren() {
    if (!bereit || laedt) return;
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
      schreibe(PROFIL_KEY, neu);
      const v = {
        ...verlauf,
        [fallId]: [...(verlauf[fallId] || []), { punkte: data.punkte, datum: new Date().toISOString() }].slice(-20),
      };
      setVerlauf(v);
      schreibe(VERLAUF_KEY, v);
      setTimeout(() => ergebnisRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLaedt(false);
    }
  }

  function bausteinEinfuegen(text: string) {
    const el = editorRef.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const vor = loesung.slice(0, a);
    const prefix = vor && !vor.endsWith("\n") && !vor.endsWith(" ") ? " " : "";
    const neu = vor + prefix + text + loesung.slice(b);
    setLoesung(neu);
    requestAnimationFrame(() => {
      el.focus();
      const pos = a + prefix.length + text.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function ueberarbeiten() {
    editorRef.current?.focus();
    editorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const bemerkungenProZeile = useMemo(() => {
    const m = new Map<number, Randbemerkung[]>();
    korrektur?.randbemerkungen.forEach((r) => m.set(r.zeile, [...(m.get(r.zeile) || []), r]));
    return m;
  }, [korrektur]);

  const kategorienDieserKorrektur = useMemo(() => {
    const m: Record<string, number> = {};
    korrektur?.randbemerkungen.forEach((r) => r.kategorie !== "lob" && (m[r.kategorie] = (m[r.kategorie] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [korrektur]);

  const topFehler = FEHLERKATEGORIEN.filter((k) => profil[k])
    .sort((a, b) => profil[b] - profil[a])
    .slice(0, 5);
  const maxFehler = Math.max(1, ...topFehler.map((k) => profil[k]));
  const fallVerlauf = verlauf[fallId] || [];

  return (
    <>
      <ol className="schritte" aria-label="Fortschritt">
        {["Fall wählen", "Lösung schreiben", "Korrektur lesen"].map((s, i) => (
          <li key={s} className={schritt > i + 1 ? "fertig" : schritt === i + 1 ? "aktiv" : ""}>
            <span className="kreis">{schritt > i + 1 ? "✓" : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {/* 1 – Fallauswahl */}
      <section className="card" aria-labelledby="h-fall">
        <div className="kopf">
          <h2 id="h-fall">1 · Fall wählen</h2>
          <div className="chips" role="tablist">
            {gebiete.map((g) => (
              <button
                key={g}
                role="tab"
                aria-selected={filter === g}
                className={`chip ${filter === g ? "an" : ""}`}
                onClick={() => setFilter(g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <div className="faelle">
          {sichtbar.map((f) => {
            const v = verlauf[f.id];
            return (
              <button
                key={f.id}
                className={`fallkarte ${fallId === f.id ? "an" : ""}`}
                onClick={() => setFallId(f.id)}
                aria-pressed={fallId === f.id}
              >
                <span className="gebiet">{f.rechtsgebiet}</span>
                <span className="titel">{f.titel}</span>
                <span className="meta">{v?.length ? `Bestwert ${Math.max(...v.map((x) => x.punkte))} P.` : "Noch nicht bearbeitet"}</span>
              </button>
            );
          })}
          <button
            className={`fallkarte eigen ${fallId === "eigen" ? "an" : ""}`}
            onClick={() => setFallId("eigen")}
            aria-pressed={fallId === "eigen"}
          >
            <span className="gebiet">Eigener Fall</span>
            <span className="titel">+ Sachverhalt einfügen</span>
            <span className="meta">z. B. aus Übungsheft oder AG</span>
          </button>
        </div>
      </section>

      {/* 2 – Arbeitsbereich */}
      <div className="arbeitsbereich">
        <aside className="card sachverhalt" aria-labelledby="h-sv">
          <h2 id="h-sv">Sachverhalt</h2>
          {fall ? (
            <>
              <p>{fall.sachverhalt}</p>
              <p className="frage">
                <span>Fallfrage</span>
                {fall.fallfrage}
              </p>
            </>
          ) : (
            <>
              <label>
                Sachverhalt
                <textarea
                  rows={7}
                  value={eigenerSV}
                  onChange={(e) => setEigenerSV(e.target.value)}
                  placeholder="Sachverhalt hier einfügen …"
                />
              </label>
              <label>
                Fallfrage
                <input
                  value={eigeneFrage}
                  onChange={(e) => setEigeneFrage(e.target.value)}
                  placeholder="z. B. Hat B gegen A einen Anspruch auf …?"
                />
              </label>
            </>
          )}
          <details className="spick">
            <summary>Spickzettel Gutachtenstil</summary>
            <ol>
              <li><b>Obersatz</b> – Was wird geprüft? Im Konjunktiv.</li>
              <li><b>Definition</b> – Abstrakte Bedeutung des Merkmals.</li>
              <li><b>Subsumtion</b> – Sachverhalt unter die Definition fassen.</li>
              <li><b>Ergebnis</b> – Zwischenergebnis im Indikativ.</li>
            </ol>
            <p className="hint">Unproblematisches darf kurz im Feststellungsstil abgehandelt werden.</p>
          </details>
        </aside>

        <section className="card editor-card" aria-labelledby="h-loesung">
          <div className="kopf">
            <h2 id="h-loesung">2 · Deine Lösung</h2>
            <span className={`speicher ${gespeichert ? "ok" : ""}`}>{gespeichert ? "✓ Entwurf gespeichert" : "Speichert …"}</span>
          </div>

          <div className="toolbar" aria-label="Formulierungsbausteine">
            {BAUSTEINE.map((b) => (
              <button key={b.label} className="baustein" title={b.tipp} onClick={() => bausteinEinfuegen(b.text)}>
                + {b.label}
              </button>
            ))}
          </div>

          <div className="editor">
            <textarea
              id="loesung"
              ref={editorRef}
              value={loesung}
              spellCheck
              onChange={(e) => setLoesung(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") korrigieren();
              }}
              placeholder={"B könnte gegen A einen Anspruch auf … aus § … haben.\nDazu müsste …"}
              aria-label="Deine Lösung im Gutachtenstil"
            />
          </div>

          <p className="hint absatz">Tipp: Jeder Absatz wird als eigene Zeile nummeriert – so landen die Randbemerkungen genau dort.</p>
          <div className="fortschritt" aria-hidden>
            <span style={{ width: `${Math.min(100, (zeichen / MIN_ZEICHEN) * 100)}%` }} className={zeichen >= MIN_ZEICHEN ? "ok" : ""} />
          </div>
          <div className="aktion">
            <span className="hint">
              {zeichen < MIN_ZEICHEN
                ? `Noch ${MIN_ZEICHEN - zeichen} Zeichen bis zur Korrektur`
                : `${zeichen.toLocaleString("de-DE")} Zeichen · ${loesung.split("\n").length} Zeilen`}
              <span className="taste"> · Strg/⌘ + Enter</span>
            </span>
            <button className="primaer" onClick={korrigieren} disabled={!bereit || laedt}>
              {laedt ? <><span className="spinner" aria-hidden /> Wird korrigiert …</> : korrektur ? "Erneut korrigieren" : "Korrigieren lassen"}
            </button>
          </div>
          {fehler && (
            <p className="fehler" role="alert">
              {fehler}
            </p>
          )}
        </section>
      </div>

      {/* 3 – Ergebnis */}
      {laedt && (
        <section className="card laden" aria-live="polite">
          <div className="skeleton w30" />
          <div className="skeleton w90" />
          <div className="skeleton w70" />
          <p className="hint">Der Korrektor liest deine Lösung – das dauert meist 15–30 Sekunden.</p>
        </section>
      )}

      {korrektur && (
        <section className="card ergebnis" ref={ergebnisRef} aria-labelledby="h-ergebnis">
          <h2 id="h-ergebnis">3 · Korrektur</h2>
          <div className="ergebnis-kopf">
            <div className="ring" style={{ ["--p" as string]: `${(korrektur.punkte / 18) * 100}` }}>
              <strong>{korrektur.punkte}</strong>
              <span>von 18</span>
            </div>
            <div>
              <div className="note">{notenstufe(korrektur.punkte)}</div>
              <p className="votum">{korrektur.votum}</p>
              {fallVerlauf.length > 1 && (
                <p className="hint">
                  Verlauf: {fallVerlauf.map((v) => v.punkte).join(" → ")} Punkte
                  {fallVerlauf.at(-1)!.punkte > fallVerlauf.at(-2)!.punkte && " 📈"}
                </p>
              )}
            </div>
          </div>

          <div className="zwei">
            {korrektur.staerken.length > 0 && (
              <div className="box gut">
                <h3>Das war gut</h3>
                <ul>
                  {korrektur.staerken.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {kategorienDieserKorrektur.length > 0 && (
              <div className="box schwach">
                <h3>Daran arbeiten</h3>
                <ul>
                  {kategorienDieserKorrektur.map(([k, n]) => (
                    <li key={k}>
                      {KATEGORIE_LABEL[k as keyof typeof KATEGORIE_LABEL]} <span className="anz">{n}×</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <h3>Deine Lösung mit Randbemerkungen</h3>
          <div className="korrigiert">
            {eingereicht.split("\n").map((zeile, i) => {
              const rb = bemerkungenProZeile.get(i + 1) || [];
              return (
                <div
                  key={i}
                  className={`zeile ${rb.length ? (rb.every((r) => r.kategorie === "lob") ? "lobzeile" : "markiert") : ""} ${aktiveZeile === i + 1 ? "aktiv" : ""}`}
                  onMouseEnter={() => rb.length && setAktiveZeile(i + 1)}
                  onMouseLeave={() => setAktiveZeile(null)}
                >
                  <span className="nr">{i + 1}</span>
                  <span className="text">{zeile || " "}</span>
                  <span className="rand">
                    {rb.map((r, j) => (
                      <span key={j} className={`rb ${r.kategorie === "lob" ? "lob" : ""}`}>
                        <b>{r.kategorie === "lob" ? "👍 Gut" : KATEGORIE_LABEL[r.kategorie]}</b>
                        {r.kommentar}
                      </span>
                    ))}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="next">
            <b>Dein nächster Schritt</b>
            <p>{korrektur.naechsterSchritt}</p>
            <button className="primaer" onClick={ueberarbeiten}>
              Lösung überarbeiten
            </button>
          </div>
        </section>
      )}

      {topFehler.length > 0 && (
        <section className="card" aria-labelledby="h-profil">
          <div className="kopf">
            <h2 id="h-profil">Dein Fehlerprofil</h2>
            <span className="hint">{profil.__versuche || 0} Versuche · nur in diesem Browser</span>
          </div>
          <ul className="profil">
            {topFehler.map((k) => (
              <li key={k}>
                <span>{KATEGORIE_LABEL[k]}</span>
                <span className="balken">
                  <span style={{ width: `${(profil[k] / maxFehler) * 100}%` }} />
                </span>
                <span className="anz">{profil[k]}×</span>
              </li>
            ))}
          </ul>
          <button
            className="link"
            onClick={() => {
              if (!confirm("Fehlerprofil wirklich zurücksetzen?")) return;
              setProfil({});
              schreibe(PROFIL_KEY, {});
            }}
          >
            Profil zurücksetzen
          </button>
        </section>
      )}
    </>
  );
}
