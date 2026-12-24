"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { OeffentlicherFall } from "@/lib/faelle";
import { NIVEAU_LABEL } from "@/lib/format";
import type { Korrektur } from "@/lib/korrektur";
import type { OeffentlicheAnalyse } from "@/lib/llm/analyse-token";
import type { SchrittFeedback } from "@/lib/llm/schemas";
import {
  lese,
  leseEigenenFall,
  schreibe,
  schreibeEigenenFall,
  useLernstand,
} from "@/lib/speicher";
import { SYNC_EVENT } from "@/lib/sync";
import { findeFehler } from "@/lib/wissen/fehlerkatalog";
import { eselsbrueckenFuer } from "@/lib/wissen/eselsbruecken";
import { EDITOR_BAUSTEINE, rechtsgebietVon } from "@/lib/wissen/bausteine";
import Auswertung from "../../Auswertung";
import UpgradeHinweis from "../../UpgradeHinweis";
import Vorlesen from "../../Vorlesen";

type Hint = { stufe: 1 | 2 | 3 | 4; text: string; zeilen?: number[] };
type SchrittStand = {
  text: string;
  feedback: SchrittFeedback | null;
  hints: Hint[];
  versucht: boolean;
  erledigt: boolean;
};
type Stand = {
  token: string;
  analyse: OeffentlicheAnalyse;
  schritte: SchrittStand[];
  aktuell: number;
  korrektur: Korrektur | null;
  eingereicht: string;
  nachbereitung: boolean;
};

const STUFEN = [
  "Eselsbrücke",
  "Leitfrage",
  "Norm & Fundstelle",
  "Satzgerüst",
] as const;
const standKey = (id: string, nb: boolean) =>
  `gutachten-trainer:training:${id}${nb ? ":nachbereitung" : ""}`;

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.fehler || "Fehler");
  return data as T;
}

export default function SchrittTraining({
  fall,
}: {
  fall: OeffentlicherFall | null;
}) {
  const fallId = fall?.id ?? "eigen";
  const nachbereitung = useSearchParams().get("modus") === "nachbereitung";
  const router = useRouter();
  const { speichereKorrektur, merkeLetzten, verlauf } = useLernstand();
  const [sv, setSv] = useState(fall?.sachverhalt ?? "");
  const [frage, setFrage] = useState(fall?.fallfrage ?? "");
  const [hausarbeit, setHausarbeit] = useState(false);
  const [fokus, setFokus] = useState<string[]>([]);
  const [stand, setStand] = useState<Stand | null>(null);
  const [laedt, setLaedt] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [tab, setTab] = useState<"sv" | "schritt" | "hilfe">("schritt");
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const auswertungRef = useRef<HTMLDivElement>(null);

  // Stand und eigenen Fall laden
  useEffect(() => {
    const eigen = leseEigenenFall();
    if (!fall && eigen) {
      setSv(eigen.sachverhalt);
      setFrage(eigen.fallfrage);
    }
    if (eigen) setHausarbeit(eigen.hausarbeit);
    if (nachbereitung && eigen?.fokus?.length) setFokus(eigen.fokus);
    setStand(lese<Stand | null>(standKey(fallId, nachbereitung), null));
    merkeLetzten(fallId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallId, nachbereitung]);

  useEffect(() => {
    const nachladen = () =>
      setStand(
        (x) => x ?? lese<Stand | null>(standKey(fallId, nachbereitung), null),
      );
    window.addEventListener(SYNC_EVENT, nachladen);
    return () => window.removeEventListener(SYNC_EVENT, nachladen);
  }, [fallId, nachbereitung]);

  useEffect(() => {
    if (stand) schreibe(standKey(fallId, nachbereitung), stand);
  }, [stand, fallId, nachbereitung]);

  const kontext = fall ? { fallId } : { sachverhalt: sv, fallfrage: frage };
  const gebiet = rechtsgebietVon(fall ? fall.rechtsgebiet : `${sv} ${frage}`);
  const schritt = stand?.schritte[stand.aktuell];
  const meta = stand?.analyse.schritte[stand.aktuell];
  const hintsGesamt =
    stand?.schritte.reduce((s, x) => s + x.hints.length, 0) ?? 0;
  const erledigt = stand?.schritte.filter((s) => s.erledigt).length ?? 0;
  const trainingScore = stand ? Math.max(0, 100 - hintsGesamt * 6) : 100;
  const markiert = useMemo(
    () => new Set(schritt?.hints.flatMap((h) => h.zeilen ?? []) ?? []),
    [schritt],
  );
  const methodik = !!(
    stand?.analyse.istHausarbeit || stand?.analyse.istEchterRechtsfall
  );

  function aendere(f: (s: SchrittStand) => SchrittStand, idx = stand!.aktuell) {
    setStand(
      (st) =>
        st && {
          ...st,
          schritte: st.schritte.map((s, i) => (i === idx ? f(s) : s)),
        },
    );
  }

  async function starten() {
    setLaedt("analyse");
    setFehler(null);
    try {
      if (!fall)
        schreibeEigenenFall({
          sachverhalt: sv,
          fallfrage: frage,
          hausarbeit,
          fokus,
        });
      const r = await post<{
        analyseToken: string;
        analyse: OeffentlicheAnalyse;
      }>("/api/analyse", {
        ...kontext,
        hausarbeit,
        fokus: nachbereitung ? fokus : undefined,
      });
      setStand({
        token: r.analyseToken,
        analyse: r.analyse,
        schritte: r.analyse.schritte.map(() => ({
          text: "",
          feedback: null,
          hints: [],
          versucht: false,
          erledigt: false,
        })),
        aktuell: 0,
        korrektur: null,
        eingereicht: "",
        nachbereitung,
      });
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally {
      setLaedt(null);
    }
  }

  async function feedbackHolen() {
    if (!stand || !schritt) return;
    setLaedt("schritt");
    setFehler(null);
    try {
      const fb = await post<SchrittFeedback>("/api/schritt", {
        ...kontext,
        analyseToken: stand.token,
        idx: stand.aktuell,
        text: schritt.text,
      });
      aendere((s) => ({
        ...s,
        feedback: fb,
        versucht: true,
        erledigt: s.erledigt || fb.weiter,
      }));
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally {
      setLaedt(null);
    }
  }

  async function naechsterHinweis() {
    if (!stand || !schritt || !meta) return;
    const stufe = (schritt.hints.length + 1) as Hint["stufe"];
    if (stufe > 4) return;
    if (stufe === 1) {
      const eb = eselsbrueckenFuer(meta.schema);
      aendere((s) => ({
        ...s,
        hints: [...s.hints, { stufe: 1, text: eb.join(" · ") }],
      }));
      return;
    }
    setLaedt("hinweis");
    setFehler(null);
    try {
      const h = await post<{ text: string; markiereZeilen: number[] }>(
        "/api/hinweis",
        {
          ...kontext,
          analyseToken: stand.token,
          idx: stand.aktuell,
          stufe,
          text: schritt.text,
        },
      );
      aendere((s) => ({
        ...s,
        hints: [...s.hints, { stufe, text: h.text, zeilen: h.markiereZeilen }],
      }));
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally {
      setLaedt(null);
    }
  }

  async function auswerten() {
    if (!stand) return;
    const text = stand.schritte
      .map((s, i) =>
        s.text.trim()
          ? `${stand.analyse.schritte[i].titel}\n${s.text.trim()}`
          : "",
      )
      .filter(Boolean)
      .join("\n");
    setLaedt("auswertung");
    setFehler(null);
    try {
      const k = await post<Korrektur>("/api/korrektur", {
        ...(fall
          ? { fallId }
          : { eigenerSachverhalt: sv, eigeneFallfrage: frage }),
        loesung: text,
        analyseToken: stand.token,
        hausarbeit,
      });
      setStand({ ...stand, korrektur: k, eingereicht: text });
      speichereKorrektur(fallId, k);
      setTimeout(
        () =>
          auswertungRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        60,
      );
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally {
      setLaedt(null);
    }
  }

  function geheZu(i: number) {
    setStand((st) => st && { ...st, aktuell: i });
    setTab("schritt");
    setTimeout(() => editorRef.current?.focus(), 30);
  }

  function nachbereiten(abschnitte: string[]) {
    schreibeEigenenFall({
      sachverhalt: fall?.sachverhalt ?? sv,
      fallfrage: fall?.fallfrage ?? frage,
      hausarbeit,
      fokus: abschnitte,
    });
    try {
      localStorage.removeItem(standKey(fallId, true));
    } catch {
      /* egal */
    }
    setStand(null);
    router.push(`/training/${fallId}?modus=nachbereitung`);
  }

  function neuStarten() {
    if (
      !confirm(
        "Training neu starten? Dein bisheriger Fortschritt in diesem Training geht verloren.",
      )
    )
      return;
    try {
      localStorage.removeItem(standKey(fallId, nachbereitung));
    } catch {
      /* egal */
    }
    setStand(null);
  }

  const kopf = (
    <header className="seitenkopf">
      <nav className="krumen" aria-label="Brotkrumen">
        <Link href="/faelle">Fallbibliothek</Link> <span>/</span>{" "}
        {fall ? fall.titel : "Eigener Sachverhalt"}
      </nav>
      <h1>{fall ? fall.titel : "Eigener Sachverhalt"}</h1>
      {(fall || nachbereitung) && (
        <ul className="meta">
          {fall && <li>{fall.rechtsgebiet.replace(" – ", ", ")}</li>}
          {fall?.schwierigkeit && <li>{NIVEAU_LABEL[fall.schwierigkeit]}</li>}
          {nachbereitung && <li>Nachbereitung</li>}
        </ul>
      )}
      <div className="modus-zeile">
        {fall && (
          <Link className="modus-pille" href={`/rep/${fallId}`}>
            Rep-Besprechung
          </Link>
        )}
        <span className="modus-pille an">Geführt</span>
        <Link className="modus-pille" href={`/fall/${fallId}`}>
          Frei schreiben
        </Link>
        {stand && (
          <button className="textlink gedimmt" onClick={neuStarten}>
            Neu starten
          </button>
        )}
      </div>
    </header>
  );

  // ---------- Startbildschirm ----------
  if (!stand) {
    return (
      <>
        {kopf}
        <div className="start-training">
          <div>
            {fall ? (
              <>
                <h2 className="label">Sachverhalt</h2>
                <Vorlesen
                  sachverhalt={fall.sachverhalt}
                  fallfrage={fall.fallfrage}
                />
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
                  <textarea
                    rows={8}
                    value={sv}
                    onChange={(e) => setSv(e.target.value)}
                    placeholder="Sachverhalt einfügen"
                  />
                </label>
                <label>
                  Fallfrage
                  <input
                    value={frage}
                    onChange={(e) => setFrage(e.target.value)}
                    placeholder="z. B. Hat B gegen A einen Anspruch auf …?"
                  />
                </label>
                <Link className="textlink" href="/neu">
                  Aufgabe als Foto, PDF oder Word hochladen
                </Link>
              </>
            )}
          </div>
          <aside className="erklaer">
            <h2 className="label">So läuft das Training</h2>
            <ol>
              <li>
                Der Fall wird in Prüfungsschritte zerlegt. Die Titel bleiben
                verdeckt, bis du es selbst versucht hast.
              </li>
              <li>
                Du schreibst jeden Schritt selbst und bekommst kurzes Feedback.
              </li>
              <li>
                Hängst du fest, gibt es Hinweise in vier Stufen, von der
                Eselsbrücke bis zum Satzgerüst. Die fertige Lösung ist nie
                dabei.
              </li>
              <li>Am Ende gibt es eine Auswertung mit Randbemerkungen.</li>
            </ol>
            {nachbereitung && fokus.length > 0 && (
              <p className="hinweis">
                Nachbereitung: Es werden nur deine {fokus.length} schwächsten
                Abschnitte neu trainiert.
              </p>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={hausarbeit}
                onChange={(e) => setHausarbeit(e.target.checked)}
              />
              Teil einer laufenden Hausarbeit
            </label>
            <button
              className="primaer"
              onClick={starten}
              disabled={!!laedt || (!fall && sv.trim().length < 50)}
            >
              {laedt ? (
                <>
                  <span className="spinner" aria-hidden /> Fall wird vorbereitet
                  …
                </>
              ) : (
                "Training starten"
              )}
            </button>
            {fehler && <UpgradeHinweis text={fehler} />}
          </aside>
        </div>
      </>
    );
  }

  // ---------- Training ----------
  const titelSichtbar = (i: number) =>
    stand.schritte[i].versucht || stand.korrektur;

  return (
    <>
      {kopf}

      {methodik && (
        <p className="hinweis">
          Methodik-Modus:{" "}
          {stand.analyse.istHausarbeit
            ? "Für laufende Hausarbeiten"
            : "Für echte Rechtsfälle"}{" "}
          gibt es nur methodische Hinweise, keine inhaltlichen Lösungsschritte.
          {stand.analyse.istHausarbeit &&
            " Bitte beachte deine Eigenständigkeitserklärung."}
        </p>
      )}

      <div className="schritt-kopf">
        <ol className="schritt-nav" aria-label="Prüfungsschritte">
          {stand.schritte.map((s, i) => (
            <li key={i}>
              <button
                className={`schritt-pille ${i === stand.aktuell ? "an" : ""} ${s.erledigt ? "fertig" : s.versucht ? "versucht" : ""}`}
                onClick={() => geheZu(i)}
                aria-current={i === stand.aktuell ? "step" : undefined}
                title={
                  titelSichtbar(i)
                    ? stand.analyse.schritte[i].titel
                    : `Schritt ${i + 1}`
                }
              >
                {s.erledigt ? (
                  <span className="haken" aria-label={`Schritt ${i + 1}, erledigt`} />
                ) : (
                  i + 1
                )}
              </button>
            </li>
          ))}
        </ol>
        <ul className="meta">
          <li>
            <b>
              {erledigt} von {stand.schritte.length}
            </b>{" "}
            Schritten
          </li>
          <li title="Sinkt mit jedem genutzten Hinweis, zählt aber nicht für die Punkte">
            Training-Score <b>{trainingScore}</b>
          </li>
        </ul>
      </div>

      <div className="tabs" role="tablist">
        {(["sv", "schritt", "hilfe"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "an" : ""}
            onClick={() => setTab(t)}
          >
            {t === "sv"
              ? "Sachverhalt"
              : t === "schritt"
                ? "Schritt"
                : `Hilfe (${schritt?.hints.length ?? 0}/4)`}
          </button>
        ))}
      </div>

      <div className="drei-spalten">
        {/* Sachverhalt */}
        <aside
          className={`spalte sachverhalt-spalte ${tab === "sv" ? "mobil-an" : ""}`}
        >
          <h2 className="label">Sachverhalt</h2>
          <Vorlesen
            sachverhalt={fall?.sachverhalt ?? sv}
            fallfrage={fall?.fallfrage ?? (frage || stand.analyse.fallfrage)}
          />
          <ol className="sv-zeilen">
            {(fall?.sachverhalt ?? sv).split("\n").map((z, i) => (
              <li key={i} className={markiert.has(i + 1) ? "markiert" : ""}>
                {z || " "}
              </li>
            ))}
          </ol>
          <div className="frage">
            <span className="label">Fallfrage</span>
            {fall?.fallfrage ?? (frage || stand.analyse.fallfrage)}
          </div>
          {stand.analyse.beteiligte.length > 0 && (
            <p className="hint">
              Beteiligte:{" "}
              {stand.analyse.beteiligte
                .map((b) => `${b.kuerzel} (${b.rolle})`)
                .join(", ")}
            </p>
          )}
        </aside>

        {/* Schritt */}
        <section
          className={`spalte schritt-spalte ${tab === "schritt" ? "mobil-an" : ""}`}
          aria-live="polite"
        >
          {schritt && meta && (
            <>
              <div className="schritt-titel">
                <ul className="meta">
                  <li>
                    Schritt {stand.aktuell + 1} von {stand.schritte.length}
                  </li>
                  {titelSichtbar(stand.aktuell) &&
                    meta.schwerpunkt === "hoch" && (
                      <li className="tag schwerpunkt">Schwerpunkt</li>
                    )}
                </ul>
                <h2>
                  {titelSichtbar(stand.aktuell)
                    ? meta.titel
                    : stand.aktuell === 0
                      ? "Womit beginnst du? Welcher Anspruch bzw. welches Delikt zuerst?"
                      : "Was prüfst du als Nächstes?"}
                </h2>
              </div>
              <div className="toolbar" aria-label="Formulierungsbausteine">
                {EDITOR_BAUSTEINE[gebiet].map((b) => (
                  <button
                    key={b.label}
                    className="baustein"
                    title={b.tipp}
                    onClick={() =>
                      aendere((s) => ({
                        ...s,
                        text: s.text
                          ? `${s.text}${s.text.endsWith("\n") ? "" : " "}${b.text}`
                          : b.text,
                      }))
                    }
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <textarea
                ref={editorRef}
                className="editor schritt-editor"
                value={schritt.text}
                onChange={(e) =>
                  aendere((s) => ({ ...s, text: e.target.value }))
                }
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter")
                    feedbackHolen();
                }}
                placeholder="Schreib diesen Prüfungsschritt im Gutachtenstil …"
                aria-label={`Text für Schritt ${stand.aktuell + 1}`}
              />
              <div className="aktion">
                <span className="hint">
                  {schritt.text.trim().length} Zeichen
                  <span className="taste"> (Strg/⌘ + Enter prüft)</span>
                </span>
                <button
                  className="primaer"
                  onClick={feedbackHolen}
                  disabled={!!laedt || schritt.text.trim().length < 20}
                >
                  {laedt === "schritt" ? (
                    <>
                      <span className="spinner" aria-hidden /> Prüfe …
                    </>
                  ) : schritt.feedback ? (
                    "Erneut prüfen"
                  ) : (
                    "Feedback holen"
                  )}
                </button>
              </div>

              {schritt.feedback && (
                <div className="feedback">
                  {schritt.feedback.lob && (
                    <p className="fb-lob">{schritt.feedback.lob}</p>
                  )}
                  {schritt.feedback.hauptmangel && (
                    <p className="fb-mangel">{schritt.feedback.hauptmangel}</p>
                  )}
                  {schritt.feedback.fehlerIds.map((id) => (
                    <p key={id} className="fb-katalog">
                      {findeFehler(id)?.rand}
                    </p>
                  ))}
                  <div className="knopfreihe">
                    {stand.aktuell < stand.schritte.length - 1 ? (
                      <button
                        className={
                          schritt.feedback.weiter ? "primaer" : "sekundaer"
                        }
                        onClick={() => geheZu(stand.aktuell + 1)}
                      >
                        Weiter zu Schritt {stand.aktuell + 2}
                      </button>
                    ) : (
                      <button
                        className="primaer"
                        onClick={auswerten}
                        disabled={!!laedt}
                      >
                        Zur Auswertung
                      </button>
                    )}
                    {!schritt.feedback.weiter && (
                      <span className="hint">
                        Besser erst nachbessern, dann weitergehen
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
          {fehler && <UpgradeHinweis text={fehler} />}
        </section>

        {/* Hint-Leiter */}
        <aside
          className={`spalte hilfe-spalte ${tab === "hilfe" ? "mobil-an" : ""}`}
        >
          <h2 className="label">Hinweise</h2>
          <ol className="leiter">
            {STUFEN.map((name, i) => {
              const h = schritt?.hints[i];
              return (
                <li
                  key={name}
                  className={
                    h
                      ? "offen"
                      : i === (schritt?.hints.length ?? 0)
                        ? "naechste"
                        : ""
                  }
                >
                  <span className="sprosse">{i + 1}</span>
                  <div>
                    <strong>{name}</strong>
                    {h && <p>{h.text}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
          <button
            className="sekundaer voll"
            onClick={naechsterHinweis}
            disabled={!!laedt || (schritt?.hints.length ?? 0) >= 4}
          >
            {laedt === "hinweis" ? (
              <>
                <span className="spinner" aria-hidden /> Denke nach …
              </>
            ) : (schritt?.hints.length ?? 0) >= 4 ? (
              "Alle Hilfen genutzt"
            ) : (
              `Stufe ${(schritt?.hints.length ?? 0) + 1}: ${STUFEN[schritt?.hints.length ?? 0]}`
            )}
          </button>
          <p className="hint">
            Ab Stufe 2 senkt jeder Hinweis den Training-Score, nicht die Punkte.
          </p>
          <div className="abschluss">
            <button
              className="textlink"
              onClick={auswerten}
              disabled={!!laedt || !stand.schritte.some((s) => s.text.trim())}
            >
              {laedt === "auswertung"
                ? "Wird ausgewertet …"
                : "Jetzt auswerten lassen"}
            </button>
          </div>
        </aside>
      </div>

      {laedt === "auswertung" && (
        <section className="block laden" aria-live="polite">
          <div className="skeleton w30" />
          <div className="skeleton w90" />
          <div className="skeleton w70" />
          <p className="hint">
            Die Auswertung wird erstellt. Das dauert meist 20 bis 40 Sekunden.
          </p>
        </section>
      )}

      {stand.korrektur && (
        <div ref={auswertungRef}>
          <Auswertung
            korrektur={stand.korrektur}
            text={stand.eingereicht}
            verlauf={(verlauf[fallId] ?? []).map((v) => v.punkte)}
            onNachbereiten={nachbereiten}
            kopf={
              <ul className="meta abstand-unten">
                <li>
                  Training-Score <b>{trainingScore}</b>
                </li>
                <li>
                  <b>{hintsGesamt}</b> Hinweise genutzt
                </li>
              </ul>
            }
          />
        </div>
      )}
    </>
  );
}
