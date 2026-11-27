"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { OeffentlicherFall } from "@/lib/faelle";
import { notenstufe } from "@/lib/format";
import { KATEGORIE_LABEL, Korrektur, Randbemerkung } from "@/lib/korrektur";
import { KEYS, lese, meldeEntwurf, schreibe, useLernstand } from "@/lib/speicher";

const MIN_ZEICHEN = 100;
const MAX_ZEICHEN = 20000;

const BAUSTEINE: { label: string; text: string; tipp: string }[] = [
  { label: "Obersatz", text: "… könnte … haben. Dazu müsste …", tipp: "Hypothese im Konjunktiv" },
  { label: "Fraglich", text: "Fraglich ist, ob …", tipp: "Problem einleiten" },
  { label: "Definition", text: "… ist/sind …", tipp: "Begriff abstrakt definieren" },
  { label: "Subsumtion", text: "Hier …", tipp: "Sachverhalt unter Definition fassen" },
  { label: "Ergebnis", text: "Somit …", tipp: "Zwischenergebnis im Indikativ" },
];

type Props = {
  fall: OeffentlicherFall | null;
  vorher: OeffentlicherFall | null;
  nachher: OeffentlicherFall | null;
};

export default function Training({ fall, vorher, nachher }: Props) {
  const fallId = fall?.id ?? "eigen";
  const { verlauf, speichereKorrektur, merkeLetzten } = useLernstand();
  const [eigenerSV, setEigenerSV] = useState("");
  const [eigeneFrage, setEigeneFrage] = useState("");
  const [loesung, setLoesung] = useState("");
  const [geladen, setGeladen] = useState(false);
  const [gespeichert, setGespeichert] = useState(true);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [korrektur, setKorrektur] = useState<Korrektur | null>(null);
  const [eingereicht, setEingereicht] = useState("");
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const ergebnisRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setLoesung(lese(KEYS.entwurf(fallId), ""));
    setGeladen(true);
    merkeLetzten(fallId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallId]);

  useEffect(() => {
    if (!geladen) return;
    setGespeichert(false);
    const t = setTimeout(() => {
      const vorherLeer = !lese(KEYS.entwurf(fallId), "").trim();
      schreibe(KEYS.entwurf(fallId), loesung);
      setGespeichert(true);
      if (vorherLeer !== !loesung.trim()) meldeEntwurf();
    }, 500);
    return () => clearTimeout(t);
  }, [fallId, loesung, geladen]);

  const zeichen = loesung.trim().length;
  const bereit = zeichen >= MIN_ZEICHEN && zeichen <= MAX_ZEICHEN && (fall || (eigenerSV.trim() && eigeneFrage.trim()));
  const schritt = korrektur ? 3 : zeichen > 0 ? 2 : 1;
  const fallVerlauf = verlauf[fallId] || [];

  async function korrigieren() {
    if (!bereit || laedt) return;
    setLaedt(true);
    setFehler(null);
    setKorrektur(null);
    try {
      const res = await fetch("/api/korrektur", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fall ? { fallId, loesung } : { eigenerSachverhalt: eigenerSV, eigeneFallfrage: eigeneFrage, loesung }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.fehler || "Fehler");
      setKorrektur(data);
      setEingereicht(loesung);
      speichereKorrektur(fallId, data);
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

  const kategorien = useMemo(() => {
    const m: Record<string, number> = {};
    korrektur?.randbemerkungen.forEach((r) => r.kategorie !== "lob" && (m[r.kategorie] = (m[r.kategorie] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [korrektur]);

  return (
    <>
      <header className="seitenkopf">
        <nav className="krumen" aria-label="Brotkrumen">
          <Link href="/faelle">Fallbibliothek</Link> <span>/</span> {fall ? fall.titel : "Eigener Sachverhalt"}
        </nav>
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
              <p className="hinweis">Ohne Lösungsskizze bewertet die KI nach eigenem Fachwissen – die Punkte sind hier unsicherer.</p>
            </>
          )}
          <Link className="textlink" href="/leitfaden">
            Leitfaden Gutachtenstil öffnen →
          </Link>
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
            {kategorien.length > 0 && (
              <div className="box schwach">
                <h3>Daran arbeiten</h3>
                <ul>
                  {kategorien.map(([k, n]) => (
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
            <div className="knopfreihe">
              <button
                className="primaer"
                onClick={() => {
                  editorRef.current?.focus();
                  editorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              >
                Lösung überarbeiten
              </button>
              {nachher && (
                <Link className="sekundaer" href={`/fall/${nachher.id}`}>
                  Nächster Fall →
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {fall && (
        <nav className="blaettern" aria-label="Fälle blättern">
          {vorher ? (
            <Link href={`/fall/${vorher.id}`}>
              <span className="label">← Vorheriger Fall</span>
              {vorher.titel}
            </Link>
          ) : (
            <span />
          )}
          {nachher && (
            <Link href={`/fall/${nachher.id}`} className="rechts">
              <span className="label">Nächster Fall →</span>
              {nachher.titel}
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
