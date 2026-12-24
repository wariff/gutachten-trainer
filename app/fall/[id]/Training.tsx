"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AbgabeErgebnis } from "@/lib/agenten/orchestrator";
import type { LoeserAusgabe, TutorAusgabe } from "@/lib/agenten/schemas";
import type { OeffentlicherFall } from "@/lib/faelle";
import { gebiet, NIVEAU_LABEL } from "@/lib/format";
import type { Korrektur } from "@/lib/korrektur";
import {
  KEYS,
  lese,
  leseEigenenFall,
  meldeEntwurf,
  schreibe,
  schreibeEigenenFall,
  useLernstand,
} from "@/lib/speicher";
import { SYNC_EVENT } from "@/lib/sync";
import { EDITOR_BAUSTEINE, rechtsgebietVon } from "@/lib/wissen/bausteine";
import Auswertung from "../../Auswertung";
import { TUTOR_FRAGEN_JE_KORREKTUR } from "@/lib/plaene";
import Restanzeige from "../../Restanzeige";
import UpgradeHinweis from "../../UpgradeHinweis";
import ModusWahl from "../../ModusWahl";
import Sachverhalt from "../../Sachverhalt";
import Vorlesen from "../../Vorlesen";

const MIN_ZEICHEN = 100;
const MAX_ZEICHEN = 20000;
/** Aufbau als Vorschlag im leeren Gliederungsfeld, je nach Rechtsgebiet. */
const MUSTERGLIEDERUNG: Record<string, string> = {
  Zivilrecht:
    "A. Anspruch B gegen A aus § …\n  I. Anspruch entstanden\n    1. …  (Schwerpunkt)\n  II. Anspruch untergegangen\n  III. Anspruch durchsetzbar\nB. Ergebnis",
  Strafrecht:
    "A. Strafbarkeit des T gem. § …\n  I. Tatbestand\n    1. Objektiver Tatbestand\n      a) …  (Schwerpunkt)\n    2. Subjektiver Tatbestand\n  II. Rechtswidrigkeit\n  III. Schuld\nB. Ergebnis",
  "Öffentliches Recht":
    "A. Zulässigkeit (falls gefragt)\nB. Begründetheit\n  I. Schutzbereich / Ermächtigungsgrundlage\n  II. Eingriff / formelle Rechtmäßigkeit\n  III. Rechtfertigung / materielle Rechtmäßigkeit\n    1. …  (Schwerpunkt)\nC. Ergebnis",
};
const GLIEDERUNG_KEY = (id: string) => `gutachten-trainer:gliederung:${id}`;

type Props = {
  fall: OeffentlicherFall | null;
  vorher: OeffentlicherFall | null;
  nachher: OeffentlicherFall | null;
};
type Ergebnis = AbgabeErgebnis & { caseId: string; vollversion?: boolean };
type Nachricht = { rolle: "ich" | "tutor"; text: string };

async function anfrage<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.fehler || "Anfrage fehlgeschlagen");
  return data as T;
}

export default function Training({ fall, vorher, nachher }: Props) {
  const fallId = fall?.id ?? "eigen";
  const router = useRouter();
  const { verlauf, speichereKorrektur, merkeLetzten } = useLernstand();
  const [eigenerSV, setEigenerSV] = useState("");
  const [eigeneFrage, setEigeneFrage] = useState("");
  const [gliederung, setGliederung] = useState("");
  const [loesung, setLoesung] = useState("");
  const [phase, setPhase] = useState<"gliederung" | "text">("gliederung");
  const [hausarbeit, setHausarbeit] = useState(false);
  const [geladen, setGeladen] = useState(false);
  const [gespeichert, setGespeichert] = useState(true);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [methodik, setMethodik] = useState<Korrektur | null>(null);
  const [eingereicht, setEingereicht] = useState("");
  const [chat, setChat] = useState<Nachricht[]>([]);
  const [frage, setFrage] = useState("");
  const [chatLaedt, setChatLaedt] = useState(false);
  const [restfragen, setRestfragen] = useState(TUTOR_FRAGEN_JE_KORREKTUR);
  const [chatFehler, setChatFehler] = useState<string | null>(null);
  const [muster, setMuster] = useState<{
    inhalt: LoeserAusgabe;
    kritikerFreigabe: boolean;
    redaktionell?: boolean;
  } | null>(null);
  const [musterLaedt, setMusterLaedt] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const ergebnisRef = useRef<HTMLDivElement>(null);
  const bausteine =
    EDITOR_BAUSTEINE[
      rechtsgebietVon(fall ? fall.rechtsgebiet : `${eigenerSV} ${eigeneFrage}`)
    ];

  useEffect(() => {
    const eigen = !fall ? leseEigenenFall() : null;
    if (eigen) {
      setEigenerSV(eigen.sachverhalt);
      setEigeneFrage(eigen.fallfrage);
      setHausarbeit(eigen.hausarbeit);
    }
    const gl = lese(GLIEDERUNG_KEY(fallId), "");
    setGliederung(gl);
    setLoesung(eigen?.loesung || lese(KEYS.entwurf(fallId), ""));
    if (gl.trim().length >= 20) setPhase("text");
    setGeladen(true);
    merkeLetzten(fallId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallId]);

  // Musterlösung im Hintergrund vorbereiten (einmal pro Fall, serverseitig gecacht), aber erst, wenn die
  // Gliederung steht: Bloßes Öffnen der Seite darf keinen bezahlten KI-Aufruf auslösen.
  useEffect(() => {
    if (!fall || phase !== "text") return;
    fetch("/api/fall/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId: fall.id }),
    }).catch(() => {});
  }, [fall, phase]);

  // Stand aus dem Konto nachladen (anderes Gerät), ohne Getipptes zu überschreiben.
  useEffect(() => {
    const nachladen = () => {
      setLoesung((x) => (x.trim() ? x : lese(KEYS.entwurf(fallId), "")));
      setGliederung((x) => {
        const gl = x.trim() ? x : lese(GLIEDERUNG_KEY(fallId), "");
        if (gl.trim().length >= 20)
          setPhase((ph) => (ph === "gliederung" ? "text" : ph));
        return gl;
      });
    };
    window.addEventListener(SYNC_EVENT, nachladen);
    return () => window.removeEventListener(SYNC_EVENT, nachladen);
  }, [fallId]);

  useEffect(() => {
    if (!geladen) return;
    setGespeichert(false);
    const t = setTimeout(() => {
      const vorherLeer = !lese(KEYS.entwurf(fallId), "").trim();
      schreibe(KEYS.entwurf(fallId), loesung);
      schreibe(GLIEDERUNG_KEY(fallId), gliederung);
      setGespeichert(true);
      if (vorherLeer !== !loesung.trim()) meldeEntwurf();
    }, 500);
    return () => clearTimeout(t);
  }, [fallId, loesung, gliederung, geladen]);

  const zeichen = loesung.trim().length;
  const absaetze = loesung.trim().split(/\n+/).length;
  const glOk = gliederung.trim().length >= 20;
  const bereit =
    glOk &&
    zeichen >= MIN_ZEICHEN &&
    zeichen <= MAX_ZEICHEN &&
    (fall || eigenerSV.trim().length >= 50);
  const schritt = ergebnis || methodik ? 3 : phase === "text" ? 2 : 1;
  const fallVerlauf = verlauf[fallId] || [];

  async function abgeben() {
    if (!bereit || laedt) return;
    setLaedt(true);
    setFehler(null);
    setErgebnis(null);
    setMethodik(null);
    setMuster(null);
    setChat([]);
    setRestfragen(TUTOR_FRAGEN_JE_KORREKTUR);
    setChatFehler(null);
    try {
      const json = { "Content-Type": "application/json" };
      if (hausarbeit) {
        // Laufende Hausarbeit: nur Methodik-Rückmeldung, keine Diagnose gegen eine Musterlösung.
        const k = await anfrage<Korrektur>("/api/korrektur", {
          method: "POST",
          headers: json,
          body: JSON.stringify(
            fall
              ? { fallId, loesung, hausarbeit: true }
              : {
                  eigenerSachverhalt: eigenerSV,
                  eigeneFallfrage: eigeneFrage,
                  loesung,
                  hausarbeit: true,
                },
          ),
        });
        setMethodik(k);
        speichereKorrektur(fallId, k);
      } else {
        const r = await anfrage<Ergebnis>("/api/abgabe", {
          method: "POST",
          headers: json,
          body: JSON.stringify(
            fall
              ? { caseId: fallId, gliederung, text: loesung }
              : {
                  caseId: "eigen",
                  sachverhalt: eigenerSV,
                  fallfrage: eigeneFrage,
                  gliederung,
                  text: loesung,
                },
          ),
        });
        setErgebnis(r);
        setChat([
          {
            rolle: "tutor",
            text: [r.tutor.feedback, ...r.tutor.rueckfragen].join("\n\n"),
          },
        ]);
        speichereKorrektur(fallId, r.korrektur);
      }
      setEingereicht(loesung);
      setTimeout(
        () =>
          ergebnisRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        60,
      );
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLaedt(false);
    }
  }

  async function fragen() {
    if (!ergebnis || !frage.trim() || chatLaedt) return;
    const neu = [...chat, { rolle: "ich" as const, text: frage.trim() }];
    setChat(neu);
    setFrage("");
    setChatLaedt(true);
    setChatFehler(null);
    try {
      const t = await anfrage<TutorAusgabe & { restfragen?: number }>("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          abgabeId: ergebnis.abgabeId,
          nachricht: neu[neu.length - 1].text,
          verlauf: neu.slice(0, -1),
        }),
      });
      if (t.restfragen !== undefined) setRestfragen(t.restfragen);
      const hinweise = t.hinweise.map(
        (h) => `Hinweis (Stufe ${h.stufe}): ${h.text}`,
      );
      setChat([
        ...neu,
        {
          rolle: "tutor",
          text: [t.feedback, ...t.rueckfragen, ...hinweise]
            .filter(Boolean)
            .join("\n\n"),
        },
      ]);
    } catch (e) {
      // Frage zurück ins Eingabefeld, damit nichts verloren geht.
      setChat(chat);
      setFrage(neu[neu.length - 1].text);
      setChatFehler(e instanceof Error ? e.message : "Das hat nicht geklappt. Bitte versuche es erneut.");
    } finally {
      setChatLaedt(false);
    }
  }

  async function musterZeigen() {
    setMusterLaedt(true);
    try {
      setMuster(
        await anfrage(
          `/api/musterloesung?caseId=${encodeURIComponent(ergebnis!.caseId)}`,
        ),
      );
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally {
      setMusterLaedt(false);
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
          <Link href="/faelle">Fallbibliothek</Link> <span>/</span>{" "}
          {fall ? fall.titel : "Eigener Sachverhalt"}
        </nav>
        <h1>{fall ? fall.titel : "Eigener Sachverhalt"}</h1>
        {fall && (
          <ul className="meta">
            <li>{fall.rechtsgebiet.replace(" – ", ", ")}</li>
            {fall.schwierigkeit && <li>{NIVEAU_LABEL[fall.schwierigkeit]}</li>}
          </ul>
        )}
        <ModusWahl fallId={fallId} aktiv="fall" mitRep={!!fall} />
        <ol className="schritte" aria-label="Fortschritt">
          {["Gliederung", "Ausformulieren", "Auswertung"].map((s, i) => (
            <li
              key={s}
              className={
                schritt > i + 1 ? "fertig" : schritt === i + 1 ? "aktiv" : ""
              }
            >
              <span className="kreis">
                {schritt > i + 1 ? <span className="haken" /> : i + 1}
              </span>
              <span className="name">{s}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="arbeitsbereich">
        <aside className="sachverhalt" aria-labelledby="h-sv">
          <h2 id="h-sv" className="label">
            Sachverhalt
          </h2>
          {fall ? (
            <>
              <Vorlesen
                sachverhalt={fall.sachverhalt}
                fallfrage={fall.fallfrage}
              />
              <Sachverhalt text={fall.sachverhalt} />
              <div className="frage">
                <span className="label">Fallfrage</span>
                {fall.fallfrage}
              </div>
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
              <p className="hinweis">
                Bei eigenen Sachverhalten gibt es Diagnose und Tutor, aber keine
                Musterlösung zum Ansehen.
              </p>
            </>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={hausarbeit}
              onChange={(e) => setHausarbeit(e.target.checked)}
            />
            Das ist Teil einer laufenden Hausarbeit
          </label>
          {hausarbeit && (
            <p className="hinweis">
              Für Hausarbeiten gibt es nur methodische Hinweise und keinen
              Abgleich mit einer Lösung. Deine Eigenständigkeitserklärung gilt.
            </p>
          )}
          <Link className="textlink" href="/leitfaden">
            Leitfaden Gutachtenstil öffnen
          </Link>
        </aside>

        <section className="editor-bereich" aria-labelledby="h-loesung">
          <div className="kopf">
            <h2 id="h-loesung" className="label">
              {phase === "gliederung"
                ? "Deine Gliederung"
                : "Deine Lösung"}
            </h2>
            {(phase === "gliederung" ? gliederung : loesung).trim() && (
              <span className={`speicher ${gespeichert ? "ok" : ""}`}>
                {gespeichert ? "Entwurf gespeichert" : "Speichert …"}
              </span>
            )}
          </div>

          {phase === "gliederung" ? (
            <>
              <p className="hint abstand-unten">
                Wie im Examen: erst die Lösungsskizze. Prüfungspunkte mit
                Gliederungsebenen, Schwerpunkte markieren.
              </p>
              <textarea
                className="editor gliederung-editor"
                value={gliederung}
                onChange={(e) => setGliederung(e.target.value)}
                placeholder={
                  MUSTERGLIEDERUNG[gebiet(fall?.rechtsgebiet ?? "")] ??
                  MUSTERGLIEDERUNG.Zivilrecht
                }
                aria-label="Gliederung"
              />
              <div className="aktion">
                <span className="hint">
                  {glOk
                    ? "Gliederung steht"
                    : `Noch ${20 - gliederung.trim().length} Zeichen`}
                </span>
                <button
                  className="primaer"
                  disabled={!glOk}
                  onClick={() => setPhase("text")}
                >
                  Weiter zum Ausformulieren
                </button>
              </div>
            </>
          ) : (
            <>
              <details className="gliederung-mini">
                <summary>Deine Gliederung</summary>
                <pre>{gliederung}</pre>
                <button
                  className="textlink"
                  onClick={() => setPhase("gliederung")}
                >
                  Gliederung bearbeiten
                </button>
              </details>
              <div className="toolbar" aria-label="Formulierungsbausteine">
                {bausteine.map((b) => (
                  <button
                    key={b.label}
                    className="baustein"
                    title={b.tipp}
                    onClick={() => bausteinEinfuegen(b.text)}
                  >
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
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") abgeben();
                }}
                placeholder={
                  "B könnte gegen A einen Anspruch auf … aus § … haben.\nDazu müsste …"
                }
                aria-label="Deine Lösung im Gutachtenstil"
              />
              <div className="fortschritt" aria-hidden>
                <span
                  style={{
                    width: `${Math.min(100, (zeichen / MIN_ZEICHEN) * 100)}%`,
                  }}
                  className={zeichen >= MIN_ZEICHEN ? "ok" : ""}
                />
              </div>
              <div className="aktion">
                <span className="hint">
                  {zeichen < MIN_ZEICHEN
                    ? `Noch ${MIN_ZEICHEN - zeichen} Zeichen`
                    : `${zeichen.toLocaleString("de-DE")} Zeichen in ${absaetze === 1 ? "1 Absatz" : `${absaetze} Absätzen`}`}
                  <span className="taste"> (Strg/⌘ + Enter gibt ab)</span>
                </span>
                <button
                  className="primaer"
                  onClick={abgeben}
                  disabled={!bereit || laedt}
                >
                  {laedt ? (
                    <>
                      <span className="spinner" aria-hidden /> Wird analysiert …
                    </>
                  ) : ergebnis || methodik ? (
                    "Erneut abgeben"
                  ) : (
                    "Abgeben"
                  )}
                </button>
              </div>
              <Restanzeige art="auswertung" eigen={!fall} stand={ergebnis ?? methodik} />
              <p className="hint klein">
                Jeder Absatz zählt als eine Zeile, damit die Randbemerkungen an
                der richtigen Stelle stehen.
              </p>
            </>
          )}
          {fehler && <UpgradeHinweis text={fehler} />}
        </section>
      </div>

      {laedt && (
        <section className="block laden" aria-live="polite">
          <div className="skeleton w30" />
          <div className="skeleton w90" />
          <div className="skeleton w70" />
          <p className="hint">
            Deine Lösung wird korrigiert. Beim ersten Mal pro Fall entsteht
            zusätzlich die geprüfte Musterlösung, das kann ein bis drei Minuten
            dauern.
          </p>
        </section>
      )}

      {methodik && (
        <div ref={ergebnisRef}>
          <Auswertung
            korrektur={methodik}
            text={eingereicht}
            verlauf={fallVerlauf.map((v) => v.punkte)}
          />
        </div>
      )}

      {ergebnis && (
        <div ref={ergebnisRef}>
          <Auswertung
            korrektur={ergebnis.korrektur}
            text={eingereicht}
            verlauf={fallVerlauf.map((v) => v.punkte)}
            onNachbereiten={nachbereiten}
          />

          {ergebnis.fehler.length > 0 && (
            <section className="block">
              <h2 className="label">Warum die Fehler entstehen</h2>
              <ul className="ursachen">
                {ergebnis.fehler.map((f, i) => (
                  <li key={i}>
                    <span className={`tag ${f.schwere}`}>{f.label}</span>
                    <span>
                      {f.ursache}
                      {(f.gliederungspunkt || f.zeile) && (
                        <span className="meta">
                          {f.gliederungspunkt && (
                            <span>{f.gliederungspunkt}</span>
                          )}
                          {f.zeile && <span>Zeile {f.zeile}</span>}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="block tutor">
            <h2 className="label">Dein Tutor</h2>
            <div className="chat" aria-live="polite">
              {chat.map((n, i) => (
                <div key={i} className={`blase ${n.rolle}`}>
                  {n.text.split("\n\n").map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                </div>
              ))}
              {chatLaedt && (
                <div className="blase tutor">
                  <span className="spinner" aria-hidden />
                </div>
              )}
            </div>
            {ergebnis.tutor.hinweise.length > 0 && (
              <details className="tutor-hinweise">
                <summary>
                  Hinweise ansehen ({ergebnis.tutor.hinweise.length})
                </summary>
                <ol>
                  {ergebnis.tutor.hinweise.map((h, i) => (
                    <li key={i}>
                      <b>Stufe {h.stufe}:</b> {h.text}
                    </li>
                  ))}
                </ol>
              </details>
            )}
            {ergebnis.vollversion === false ? (
              <p className="abo-schloss">
                Rückfragen an den Tutor gibt es ab Plus.{" "}
                <Link href="/preise" className="textlink">
                  Pläne ansehen
                </Link>
              </p>
            ) : restfragen <= 0 ? (
              <p className="abo-schloss">
                Deine {TUTOR_FRAGEN_JE_KORREKTUR} Rückfragen zu dieser Korrektur sind aufgebraucht. Überarbeite deine Lösung und gib sie erneut ab, dann kannst du wieder fragen.
              </p>
            ) : (
              <>
              {chatFehler && <UpgradeHinweis text={chatFehler} />}
              <form
                className="chat-eingabe"
                onSubmit={(e) => {
                  e.preventDefault();
                  fragen();
                }}
              >
                <input
                  value={frage}
                  onChange={(e) => setFrage(e.target.value)}
                  placeholder="Frag den Tutor, z. B. „Warum ist das ein Aufbaufehler?“"
                  aria-label="Frage an den Tutor"
                />
                <button
                  className="primaer"
                  disabled={!frage.trim() || chatLaedt}
                >
                  Senden
                </button>
              </form>
              <p className="hint restanzeige">Noch {restfragen === 1 ? "1 Rückfrage" : `${restfragen} Rückfragen`} zu dieser Korrektur</p>
              </>
            )}
          </section>

          <section className="block">
            <h2 className="label">Musterlösung</h2>
            {ergebnis.vollversion === false &&
            ergebnis.musterloesungVerfuegbar ? (
              <p className="abo-schloss">
                Die geprüfte Musterlösung zum Vergleich gibt es ab Plus.{" "}
                <Link href="/preise" className="textlink">
                  Pläne ansehen
                </Link>
              </p>
            ) : !ergebnis.musterloesungVerfuegbar ? (
              <p className="hint">
                Für eigene Sachverhalte gibt es keine Musterlösung, nur die
                Auswertung und den Tutor.
              </p>
            ) : muster ? (
              <div className="muster">
                {!muster.kritikerFreigabe && (
                  <p className="hinweis">
                    Diese Musterlösung hat die automatische Qualitätsprüfung
                    nicht vollständig bestanden. Mit Vorsicht lesen.
                  </p>
                )}
                {muster.inhalt.pruefungspunkte.map((p, i) => (
                  <div key={i} className="muster-punkt">
                    <h3>
                      {p.gliederung} {p.titel}
                      {p.schwerpunkt === "hoch" && (
                        <span className="tag schwerpunkt">Schwerpunkt</span>
                      )}
                    </h3>
                    <p>{p.obersatz}</p>
                    {p.definition && <p>{p.definition}</p>}
                    <p>{p.subsumtion}</p>
                    <p>
                      <b>{p.ergebnis}</b>
                    </p>
                  </div>
                ))}
                <p className="muster-ergebnis">
                  <b>Ergebnis:</b> {muster.inhalt.gesamtergebnis}
                </p>
                <p className="hint">
                  {muster.redaktionell ? "Redaktionell" : "Automatisch"} erstellt, nicht anwaltlich geprüft. Andere
                  Lösungswege können vertretbar sein.
                </p>
              </div>
            ) : (
              <>
                <p className="hint">
                  Du hast es selbst versucht, jetzt kannst du vergleichen. Mehr
                  bringt es, wenn du vorher mit den Hinweisen des Tutors
                  überarbeitest.
                </p>
                <button
                  className="sekundaer"
                  onClick={musterZeigen}
                  disabled={musterLaedt}
                >
                  {musterLaedt ? "Lädt …" : "Musterlösung aufdecken"}
                </button>
              </>
            )}
          </section>

          <div className="knopfreihe abstand-oben">
            <button
              className="sekundaer"
              onClick={() => {
                editorRef.current?.focus();
                editorRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                });
              }}
            >
              Lösung überarbeiten
            </button>
            {ergebnis.empfehlung && (
              <Link
                className="primaer"
                href={`/fall/${ergebnis.empfehlung.id}`}
              >
                Nächster Fall: {ergebnis.empfehlung.titel}
              </Link>
            )}
          </div>
        </div>
      )}

      {fall && (
        <nav className="blaettern" aria-label="Fälle blättern">
          {vorher ? (
            <Link href={`/fall/${vorher.id}`}>
              <span className="label">Vorheriger Fall</span>
              {vorher.titel}
            </Link>
          ) : (
            <span />
          )}
          {nachher && (
            <Link href={`/fall/${nachher.id}`} className="rechts">
              <span className="label">Nächster Fall</span>
              {nachher.titel}
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
