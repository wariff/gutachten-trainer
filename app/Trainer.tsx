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
type Ansicht = "training" | "profil" | "leitfaden";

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

const gebiet = (r: string) => r.split("–")[0].trim();
const unterGebiet = (r: string) => r.split("–")[1]?.trim() ?? "";

export default function Trainer({ faelle }: { faelle: OeffentlicherFall[] }) {
  const [ansicht, setAnsicht] = useState<Ansicht>("training");
  const [menuOffen, setMenuOffen] = useState(false);
  const [fallId, setFallId] = useState(faelle[0]?.id ?? "eigen");
  const [eigenerSV, setEigenerSV] = useState("");
  const [eigeneFrage, setEigeneFrage] = useState("");
  const [loesung, setLoesung] = useState("");
  const [gespeichert, setGespeichert] = useState(true);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [korrektur, setKorrektur] = useState<Korrektur | null>(null);
  const [eingereicht, setEingereicht] = useState("");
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
  const gruppen = useMemo(() => {
    const m = new Map<string, OeffentlicherFall[]>();
    faelle.forEach((f) => m.set(gebiet(f.rechtsgebiet), [...(m.get(gebiet(f.rechtsgebiet)) || []), f]));
    return [...m.entries()];
  }, [faelle]);

  const zeichen = loesung.trim().length;
  const bereit =
    zeichen >= MIN_ZEICHEN && zeichen <= MAX_ZEICHEN && (fall || (eigenerSV.trim() && eigeneFrage.trim()));
  const schritt = korrektur ? 3 : zeichen > 0 ? 2 : 1;

  function waehle(a: Ansicht, id?: string) {
    setAnsicht(a);
    if (id) setFallId(id);
    setMenuOffen(false);
    window.scrollTo({ top: 0 });
  }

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
    setLoesung(vor + prefix + text + loesung.slice(b));
    requestAnimationFrame(() => {
      el.focus();
      const pos = a + prefix.length + text.length;
      el.setSelectionRange(pos, pos);
    });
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

  const topFehler = FEHLERKATEGORIEN.filter((k) => profil[k]).sort((a, b) => profil[b] - profil[a]);
  const maxFehler = Math.max(1, ...topFehler.map((k) => profil[k]));
  const fallVerlauf = verlauf[fallId] || [];
  const bestwert = (id: string) => (verlauf[id]?.length ? Math.max(...verlauf[id].map((x) => x.punkte)) : null);
  const bearbeitet = faelle.filter((f) => verlauf[f.id]?.length).length;

  return (
    <div className={`app ${menuOffen ? "menu-offen" : ""}`}>
      {/* Mobile-Leiste */}
      <div className="topbar">
        <button className="burger" aria-label="Menü öffnen" aria-expanded={menuOffen} onClick={() => setMenuOffen(!menuOffen)}>
          <span />
          <span />
        </button>
        <span className="wortmarke klein">
          Gutachten<em>trainer</em>
        </span>
      </div>
      <div className="schleier" onClick={() => setMenuOffen(false)} aria-hidden />

      {/* Seitenmenü */}
      <nav className="seitenleiste" aria-label="Hauptmenü">
        <div className="wortmarke">
          Gutachten<em>trainer</em>
        </div>

        <div className="nav-gruppe">
          <div className="nav-titel">Übersicht</div>
          <button className={`nav-item ${ansicht === "profil" ? "an" : ""}`} onClick={() => waehle("profil")}>
            <Icon name="profil" /> Fehlerprofil
            {profil.__versuche ? <span className="zahl">{profil.__versuche}</span> : null}
          </button>
          <button className={`nav-item ${ansicht === "leitfaden" ? "an" : ""}`} onClick={() => waehle("leitfaden")}>
            <Icon name="buch" /> Leitfaden Gutachtenstil
          </button>
        </div>

        <div className="nav-gruppe faelle-nav">
          <div className="nav-titel">
            Fälle <span>{bearbeitet}/{faelle.length}</span>
          </div>
          {gruppen.map(([g, liste]) => (
            <div key={g} className="nav-sub">
              <div className="nav-subtitel">{g}</div>
              {liste.map((f) => {
                const bw = bestwert(f.id);
                return (
                  <button
                    key={f.id}
                    className={`nav-item fall ${ansicht === "training" && fallId === f.id ? "an" : ""}`}
                    onClick={() => waehle("training", f.id)}
                  >
                    <span className={`punkt ${bw !== null ? (bw >= 7 ? "gut" : "mittel") : ""}`} />
                    <span className="nav-text">{f.titel}</span>
                    {bw !== null && <span className="zahl">{bw}</span>}
                  </button>
                );
              })}
            </div>
          ))}
          <button
            className={`nav-item eigen ${ansicht === "training" && fallId === "eigen" ? "an" : ""}`}
            onClick={() => waehle("training", "eigen")}
          >
            <Icon name="plus" /> Eigener Sachverhalt
          </button>
        </div>

        <p className="nav-fuss">Lernwerkzeug, keine Rechtsberatung. Daten bleiben in deinem Browser.</p>
      </nav>

      {/* Inhalt */}
      <main className="inhalt">
        {ansicht === "training" && (
          <>
            <header className="seitenkopf">
              <div className="eyebrow">{fall ? fall.rechtsgebiet : "Eigener Fall"}</div>
              <h1>{fall ? fall.titel : "Eigener Sachverhalt"}</h1>
              <ol className="schritte" aria-label="Fortschritt">
                {["Lesen", "Schreiben", "Korrektur"].map((s, i) => (
                  <li key={s} className={schritt > i + 1 ? "fertig" : schritt === i + 1 ? "aktiv" : ""}>
                    <span className="kreis">{schritt > i + 1 ? "✓" : i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </header>

            <div className="arbeitsbereich">
              <aside className="sachverhalt" aria-labelledby="h-sv">
                <h2 id="h-sv" className="label">Sachverhalt</h2>
                {fall ? (
                  <>
                    <p className="sv-text">{fall.sachverhalt}</p>
                    <div className="frage">
                      <span className="label">Fallfrage</span>
                      {fall.fallfrage}
                    </div>
                  </>
                ) : (
                  <>
                    <label>
                      Sachverhalt
                      <textarea rows={7} value={eigenerSV} onChange={(e) => setEigenerSV(e.target.value)} placeholder="Sachverhalt hier einfügen …" />
                    </label>
                    <label>
                      Fallfrage
                      <input value={eigeneFrage} onChange={(e) => setEigeneFrage(e.target.value)} placeholder="z. B. Hat B gegen A einen Anspruch auf …?" />
                    </label>
                  </>
                )}
                <button className="textlink" onClick={() => waehle("leitfaden")}>
                  Leitfaden Gutachtenstil öffnen →
                </button>
              </aside>

              <section className="editor-bereich" aria-labelledby="h-loesung">
                <div className="kopf">
                  <h2 id="h-loesung" className="label">Deine Lösung</h2>
                  <span className={`speicher ${gespeichert ? "ok" : ""}`}>{gespeichert ? "Entwurf gespeichert" : "Speichert …"}</span>
                </div>
                <div className="toolbar" aria-label="Formulierungsbausteine">
                  {BAUSTEINE.map((b) => (
                    <button key={b.label} className="baustein" title={b.tipp} onClick={() => bausteinEinfuegen(b.text)}>
                      {b.label}
                    </button>
                  ))}
                </div>
                <textarea
                  id="loesung"
                  ref={editorRef}
                  className="editor"
                  value={loesung}
                  spellCheck
                  onChange={(e) => setLoesung(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") korrigieren();
                  }}
                  placeholder={"B könnte gegen A einen Anspruch auf … aus § … haben.\nDazu müsste …"}
                  aria-label="Deine Lösung im Gutachtenstil"
                />
                <div className="fortschritt" aria-hidden>
                  <span style={{ width: `${Math.min(100, (zeichen / MIN_ZEICHEN) * 100)}%` }} className={zeichen >= MIN_ZEICHEN ? "ok" : ""} />
                </div>
                <div className="aktion">
                  <span className="hint">
                    {zeichen < MIN_ZEICHEN
                      ? `Noch ${MIN_ZEICHEN - zeichen} Zeichen bis zur Korrektur`
                      : `${zeichen.toLocaleString("de-DE")} Zeichen · ${loesung.split("\n").length} Absätze`}
                    <span className="taste"> · Strg/⌘ + Enter</span>
                  </span>
                  <button className="primaer" onClick={korrigieren} disabled={!bereit || laedt}>
                    {laedt ? (
                      <>
                        <span className="spinner" aria-hidden /> Wird korrigiert …
                      </>
                    ) : korrektur ? (
                      "Erneut korrigieren"
                    ) : (
                      "Korrigieren lassen"
                    )}
                  </button>
                </div>
                <p className="hint klein">Jeder Absatz zählt als eine Zeile – so landen die Randbemerkungen genau dort.</p>
                {fehler && (
                  <p className="fehler" role="alert">
                    {fehler}
                  </p>
                )}
              </section>
            </div>

            {laedt && (
              <section className="block laden" aria-live="polite">
                <div className="skeleton w30" />
                <div className="skeleton w90" />
                <div className="skeleton w70" />
                <p className="hint">Der Korrektor liest deine Lösung – meist 15–30 Sekunden.</p>
              </section>
            )}

            {korrektur && (
              <section className="block ergebnis" ref={ergebnisRef} aria-labelledby="h-ergebnis">
                <h2 id="h-ergebnis" className="label">Korrektur</h2>
                <div className="ergebnis-kopf">
                  <div className="ring" style={{ ["--p" as string]: `${(korrektur.punkte / 18) * 100}` }}>
                    <strong>{korrektur.punkte}</strong>
                    <span>von 18</span>
                  </div>
                  <div>
                    <div className="note">{notenstufe(korrektur.punkte)}</div>
                    <p className="votum">{korrektur.votum}</p>
                    {fallVerlauf.length > 1 && <p className="hint">Verlauf: {fallVerlauf.map((v) => v.punkte).join(" → ")} Punkte</p>}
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
                    const art = rb.length ? (rb.every((r) => r.kategorie === "lob") ? "lobzeile" : "markiert") : "";
                    return (
                      <div key={i} className={`zeile ${art}`}>
                        <span className="nr">{i + 1}</span>
                        <span className="text">{zeile || " "}</span>
                        <span className="rand">
                          {rb.map((r, j) => (
                            <span key={j} className={`rb ${r.kategorie === "lob" ? "lob" : ""}`}>
                              <b>{r.kategorie === "lob" ? "Gut" : KATEGORIE_LABEL[r.kategorie]}</b>
                              {r.kommentar}
                            </span>
                          ))}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="next">
                  <span className="label">Dein nächster Schritt</span>
                  <p>{korrektur.naechsterSchritt}</p>
                  <button
                    className="primaer"
                    onClick={() => {
                      editorRef.current?.focus();
                      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                  >
                    Lösung überarbeiten
                  </button>
                </div>
              </section>
            )}
          </>
        )}

        {ansicht === "profil" && (
          <>
            <header className="seitenkopf">
              <div className="eyebrow">Übersicht</div>
              <h1>Dein Fehlerprofil</h1>
              <p className="lead">Welche Fehler dir am häufigsten passieren – über alle Korrekturen hinweg.</p>
            </header>
            <div className="kennzahlen">
              <div>
                <strong>{profil.__versuche || 0}</strong>
                <span>Korrekturen</span>
              </div>
              <div>
                <strong>
                  {bearbeitet}/{faelle.length}
                </strong>
                <span>Fälle bearbeitet</span>
              </div>
              <div>
                <strong>{Math.max(0, ...faelle.map((f) => bestwert(f.id) ?? 0)) || "–"}</strong>
                <span>Bestwert (Punkte)</span>
              </div>
            </div>
            {topFehler.length ? (
              <section className="block">
                <h2 className="label">Häufigste Fehler</h2>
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
              </section>
            ) : (
              <p className="leer">Noch keine Korrekturen. Wähle links einen Fall und reiche deine erste Lösung ein.</p>
            )}
            {bearbeitet > 0 && (
              <section className="block">
                <h2 className="label">Verlauf je Fall</h2>
                <ul className="verlaufliste">
                  {faelle
                    .filter((f) => verlauf[f.id]?.length)
                    .map((f) => (
                      <li key={f.id}>
                        <button className="textlink" onClick={() => waehle("training", f.id)}>
                          {f.titel}
                        </button>
                        <span className="hint">{unterGebiet(f.rechtsgebiet)}</span>
                        <span className="verlauf-werte">{verlauf[f.id].map((v) => v.punkte).join(" → ")}</span>
                      </li>
                    ))}
                </ul>
              </section>
            )}
            {topFehler.length > 0 && (
              <button
                className="textlink gedimmt"
                onClick={() => {
                  if (!confirm("Fehlerprofil und Verlauf wirklich zurücksetzen?")) return;
                  setProfil({});
                  setVerlauf({});
                  schreibe(PROFIL_KEY, {});
                  schreibe(VERLAUF_KEY, {});
                }}
              >
                Profil zurücksetzen
              </button>
            )}
          </>
        )}

        {ansicht === "leitfaden" && (
          <>
            <header className="seitenkopf">
              <div className="eyebrow">Übersicht</div>
              <h1>Leitfaden Gutachtenstil</h1>
              <p className="lead">Die vier Schritte, an denen jede Korrektur gemessen wird.</p>
            </header>
            <ol className="leitfaden">
              {[
                ["Obersatz", "Formuliere die zu prüfende Hypothese im Konjunktiv: Wer will was von wem woraus?", "„B könnte gegen A einen Anspruch auf … aus § 433 I 1 BGB haben.“"],
                ["Definition", "Bestimme abstrakt, was das Tatbestandsmerkmal bedeutet – ohne Bezug zum Fall.", "„Eine Willenserklärung ist …“"],
                ["Subsumtion", "Ordne die Fakten des Sachverhalts der Definition zu. Hier entstehen die meisten Punkte.", "„Hier hat A … Damit …“"],
                ["Ergebnis", "Halte das Zwischenergebnis im Indikativ fest und beantworte den Obersatz.", "„Somit liegt ein Angebot vor.“"],
              ].map(([t, d, b], i) => (
                <li key={t}>
                  <span className="nummer">{i + 1}</span>
                  <div>
                    <h3>{t}</h3>
                    <p>{d}</p>
                    <p className="beispiel">{b}</p>
                  </div>
                </li>
              ))}
            </ol>
            <section className="block">
              <h2 className="label">Schwerpunkte setzen</h2>
              <p>
                Unproblematische Merkmale darfst du knapp im Feststellungsstil abhandeln („Ein Kaufvertrag liegt vor.“). Den
                ausführlichen Gutachtenstil brauchst du dort, wo der Sachverhalt ein echtes Problem enthält.
              </p>
            </section>
            <button className="primaer" onClick={() => waehle("training")}>
              Zurück zum Fall
            </button>
          </>
        )}
      </main>
    </div>
  );
}

function Icon({ name }: { name: "profil" | "buch" | "plus" }) {
  const d = {
    profil: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    buch: "M4 4.5A1.5 1.5 0 0 1 5.5 3H20v16H5.5A1.5 1.5 0 0 0 4 20.5zM4 20.5A1.5 1.5 0 0 0 5.5 22H20",
    plus: "M12 5v14M5 12h14",
  }[name];
  return (
    <svg className="icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
