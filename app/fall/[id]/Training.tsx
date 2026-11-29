"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { OeffentlicherFall } from "@/lib/faelle";
import type { Korrektur } from "@/lib/korrektur";
import { KEYS, lese, leseEigenenFall, meldeEntwurf, schreibe, schreibeEigenenFall, useLernstand } from "@/lib/speicher";
import { EDITOR_BAUSTEINE, rechtsgebietVon } from "@/lib/wissen/bausteine";
import Auswertung from "../../Auswertung";

const MIN_ZEICHEN = 100;
const MAX_ZEICHEN = 20000;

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
  const [hausarbeit, setHausarbeit] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const ergebnisRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const bausteine = EDITOR_BAUSTEINE[rechtsgebietVon(fall ? fall.rechtsgebiet : `${eigenerSV} ${eigeneFrage}`)];

  useEffect(() => {
    const eigen = !fall ? leseEigenenFall() : null;
    if (eigen) {
      setEigenerSV(eigen.sachverhalt);
      setEigeneFrage(eigen.fallfrage);
      setHausarbeit(eigen.hausarbeit);
    }
    setLoesung(eigen?.loesung || lese(KEYS.entwurf(fallId), ""));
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
        body: JSON.stringify(
          fall ? { fallId, loesung, hausarbeit } : { eigenerSachverhalt: eigenerSV, eigeneFallfrage: eigeneFrage, loesung, hausarbeit }
        ),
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

  function nachbereiten(abschnitte: string[]) {
    schreibeEigenenFall({
      sachverhalt: fall ? fall.sachverhalt : eigenerSV,
      fallfrage: fall ? fall.fallfrage : eigeneFrage,
      hausarbeit,
      fokus: abschnitte,
    });
    router.push(`/training/${fallId}?modus=nachbereitung`);
  }

  return (
    <>
      <header className="seitenkopf">
        <nav className="krumen" aria-label="Brotkrumen">
          <Link href="/faelle">Fallbibliothek</Link> <span>/</span> {fall ? fall.titel : "Eigener Sachverhalt"}
        </nav>
        <div className="eyebrow">{fall ? fall.rechtsgebiet : "Eigener Fall"}</div>
        <h1>{fall ? fall.titel : "Eigener Sachverhalt"}</h1>
        <div className="modus-zeile">
          <Link className="modus-pille" href={`/training/${fallId}`}>
            Geführt
          </Link>
          <span className="modus-pille an">Frei schreiben</span>
        </div>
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
          <label className="check">
            <input type="checkbox" checked={hausarbeit} onChange={(e) => setHausarbeit(e.target.checked)} />
            Das ist Teil einer laufenden Hausarbeit
          </label>
          {hausarbeit && <p className="hinweis">Für Hausarbeiten gibt es nur methodische Hinweise – deine Eigenständigkeitserklärung gilt.</p>}
          <div className="modus-wechsel">
            <span className="label">Lieber geführt?</span>
            <Link className="sekundaer" href={`/training/${fallId}`} onClick={() => !fall && schreibeEigenenFall({ sachverhalt: eigenerSV, fallfrage: eigeneFrage, hausarbeit })}>
              Schritt für Schritt mit Hinweisen →
            </Link>
          </div>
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
            {bausteine.map((b) => (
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
        <div ref={ergebnisRef}>
          <Auswertung
            korrektur={korrektur}
            text={eingereicht}
            verlauf={fallVerlauf.map((v) => v.punkte)}
            onNachbereiten={nachbereiten}
          />
          <div className="knopfreihe abstand-oben">
            <button
              className="sekundaer"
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
