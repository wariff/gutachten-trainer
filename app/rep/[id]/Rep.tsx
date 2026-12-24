"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { RepSicht } from "@/lib/agenten/repetitor";
import type { LoeserAusgabe } from "@/lib/agenten/schemas";
import type { OeffentlicherFall } from "@/lib/faelle";
import { lese, schreibe, useLernstand } from "@/lib/speicher";
import { SYNC_EVENT } from "@/lib/sync";
import ModusWahl from "../../ModusWahl";
import Sachverhalt from "../../Sachverhalt";
import Restanzeige from "../../Restanzeige";
import UpgradeHinweis from "../../UpgradeHinweis";
import Vorlesen from "../../Vorlesen";

type Niveau = "grundlagen" | "fortgeschritten" | "examen";
const NIVEAUS: {
  id: Niveau;
  label: string;
  zielgruppe: string;
  text: string;
}[] = [
  {
    id: "grundlagen",
    label: "Grundlagen",
    zielgruppe: "1.–4. Semester",
    text: "Begriffe werden erklärt, kleine Schritte, viel Hilfe beim Formulieren.",
  },
  {
    id: "fortgeschritten",
    label: "Fortgeschritten",
    zielgruppe: "5.–7. Semester",
    text: "Grundbegriffe sitzen. Fokus auf Probleme, Aufbau und Argumente.",
  },
  {
    id: "examen",
    label: "Examen",
    zielgruppe: "Staatsexamen",
    text: "Definitionen auswendig, Schwerpunkte und Meinungsstreit wie in der mündlichen Prüfung.",
  },
];
/** Urteil über die letzte Antwort: Wort und Zeichen, nie nur eine Farbe. */
const URTEIL: Record<string, [zeichen: string, wort: string]> = {
  richtig: ["positiv", "Richtig"],
  teilweise: ["mittel", "Teilweise richtig"],
  falsch: ["gravierend", "Noch nicht richtig"],
};
const NIVEAU_KEY = "gutachten-trainer:niveau";
const SITZUNG_KEY = (fall: string) => `gutachten-trainer:rep:${fall}`;

async function anfrage<T>(url: string, body?: unknown): Promise<T> {
  const r = await fetch(
    url,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : undefined,
  );
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.fehler || "Anfrage fehlgeschlagen");
  return d as T;
}

export default function Rep({
  fall,
  experte,
}: {
  fall: OeffentlicherFall;
  experte: string;
}) {
  const { merkeLetzten } = useLernstand();
  const [niveau, setNiveau] = useState<Niveau>("fortgeschritten");
  const [sitzung, setSitzung] = useState<RepSicht | null>(null);
  const [text, setText] = useState("");
  const [laedt, setLaedt] = useState<"start" | "antwort" | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [muster, setMuster] = useState<LoeserAusgabe | null>(null);
  const [redaktionell, setRedaktionell] = useState(false);
  const [tab, setTab] = useState<"sv" | "chat" | "plan">("chat"); // nur auf schmalen Bildschirmen
  const endeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNiveau(lese<Niveau>(NIVEAU_KEY, "fortgeschritten"));
    merkeLetzten(fall.id);
    const id = lese<string | null>(SITZUNG_KEY(fall.id), null);
    if (id)
      anfrage<RepSicht>(`/api/rep?id=${id}`)
        .then(setSitzung)
        .catch(() => schreibe(SITZUNG_KEY(fall.id), null));
    fetch("/api/fall/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId: fall.id }),
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fall.id]);

  // Laufende Besprechung von einem anderen Gerät übernehmen (Sitzungs-ID kommt über den Konto-Abgleich).
  useEffect(() => {
    const nachladen = () => {
      setSitzung((s) => {
        if (s) return s;
        const id = lese<string | null>(SITZUNG_KEY(fall.id), null);
        if (id)
          anfrage<RepSicht>(`/api/rep?id=${id}`)
            .then((x) => setSitzung((y) => y ?? x))
            .catch(() => {});
        return s;
      });
      setNiveau(lese<Niveau>(NIVEAU_KEY, "fortgeschritten"));
    };
    window.addEventListener(SYNC_EVENT, nachladen);
    return () => window.removeEventListener(SYNC_EVENT, nachladen);
  }, [fall.id]);

  useEffect(() => {
    endeRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [sitzung?.verlauf.length, laedt]);

  async function starten() {
    setLaedt("start");
    setFehler(null);
    schreibe(NIVEAU_KEY, niveau);
    try {
      const s = await anfrage<RepSicht>("/api/rep/start", {
        fallId: fall.id,
        niveau,
      });
      setSitzung(s);
      schreibe(SITZUNG_KEY(fall.id), s.id);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally {
      setLaedt(null);
    }
  }

  async function senden(hilfe = false) {
    if (!sitzung || laedt || (!hilfe && !text.trim())) return;
    const eingabe = text.trim();
    setLaedt("antwort");
    setFehler(null);
    setSitzung({
      ...sitzung,
      verlauf: [
        ...sitzung.verlauf,
        {
          rolle: "ich",
          text: hilfe
            ? "Ich komme nicht weiter. Kannst du mir helfen?"
            : eingabe,
          zeit: new Date().toISOString(),
        },
      ],
    });
    setText("");
    try {
      setSitzung(
        await anfrage<RepSicht>("/api/rep/antwort", {
          id: sitzung.id,
          text: eingabe,
          hilfe,
        }),
      );
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
      setText(eingabe);
      setSitzung(sitzung);
    } finally {
      setLaedt(null);
    }
  }

  async function neu() {
    if (
      !confirm(
        "Neue Besprechung starten? Sie zählt als weitere Besprechung in deinem Kontingent. Die bisherige wird hier nicht mehr angezeigt.",
      )
    )
      return;
    schreibe(SITZUNG_KEY(fall.id), null);
    setSitzung(null);
    setMuster(null);
  }

  const kopf = (
    <header className="seitenkopf">
      <nav className="krumen" aria-label="Brotkrumen">
        <Link href="/faelle">Fallbibliothek</Link> <span>/</span> {fall.titel}
      </nav>
      <h1>{fall.titel}</h1>
      <ul className="meta">
        <li>{fall.rechtsgebiet.replace(" – ", ", ")}</li>
        {sitzung && (
          <li>
            Niveau {NIVEAUS.find((n) => n.id === sitzung.niveau)?.label}
          </li>
        )}
      </ul>
      <ModusWahl fallId={fall.id} aktiv="rep">
        {sitzung && (
          <button className="textlink gedimmt" onClick={neu}>
            Neu starten
          </button>
        )}
      </ModusWahl>
    </header>
  );

  if (!sitzung) {
    return (
      <>
        {kopf}
        <div className="start-training">
          <div>
            <h2 className="label">Sachverhalt</h2>
            <Vorlesen
              sachverhalt={fall.sachverhalt}
              fallfrage={fall.fallfrage}
            />
            <Sachverhalt text={fall.sachverhalt} />
            <div className="frage">
              <span className="label">Fallfrage</span>
              {fall.fallfrage}
            </div>
          </div>
          <aside className="erklaer">
            <h2 className="label">So läuft die Besprechung</h2>
            <ol>
              <li>
                Dein Repetitor geht den Fall Punkt für Punkt mit dir durch. Er
                fragt, statt vorzutragen.
              </li>
              <li>
                Fachlich steht die {experte} dahinter. Jede Antwort wird
                gegengeprüft, bevor du sie siehst.
              </li>
              <li>
                Hängst du fest, hilft er stufenweise. Erklärt wird erst, wenn du
                es selbst versucht hast.
              </li>
              <li>
                Am Ende siehst du die Musterlösung und schreibst den Fall als
                Klausur.
              </li>
            </ol>
            <div className="niveau-wahl" role="radiogroup" aria-label="Niveau">
              {NIVEAUS.map((n) => (
                <button
                  key={n.id}
                  role="radio"
                  aria-checked={niveau === n.id}
                  className={`niveau ${niveau === n.id ? "an" : ""}`}
                  onClick={() => setNiveau(n.id)}
                >
                  <strong>{n.label}</strong>
                  <span className="label">{n.zielgruppe}</span>
                  <span className="hint">{n.text}</span>
                </button>
              ))}
            </div>
            <button className="primaer" onClick={starten} disabled={!!laedt}>
              {laedt ? (
                <>
                  <span className="spinner" aria-hidden /> Die {experte}{" "}
                  bereitet den Fall vor …
                </>
              ) : (
                "Besprechung starten"
              )}
            </button>
            <Restanzeige art="rep" />
            {laedt && (
              <p className="hint">
                Beim ersten Mal pro Fall entsteht die geprüfte Musterlösung. Das
                kann ein bis drei Minuten dauern.
              </p>
            )}
            {fehler && <UpgradeHinweis text={fehler} />}
          </aside>
        </div>
      </>
    );
  }

  const erledigt = sitzung.punkte.filter((p) => p.status === "erledigt").length;

  return (
    <>
      {kopf}
      <div className="tabs" role="tablist">
        {(["sv", "chat", "plan"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "an" : ""}
            onClick={() => setTab(t)}
          >
            {t === "sv"
              ? "Sachverhalt"
              : t === "chat"
                ? "Besprechung"
                : `Plan (${erledigt}/${sitzung.punkte.length})`}
          </button>
        ))}
      </div>
      <div className="rep-layout">
        <aside
          className={`spalte sachverhalt-spalte ${tab === "sv" ? "mobil-an" : ""}`}
        >
          <h2 className="label">Sachverhalt</h2>
          <Vorlesen sachverhalt={fall.sachverhalt} fallfrage={fall.fallfrage} />
          <Sachverhalt text={fall.sachverhalt} klein />
          <div className="frage">
            <span className="label">Fallfrage</span>
            {fall.fallfrage}
          </div>
        </aside>

        <section
          className={`spalte rep-chat ${tab === "chat" ? "mobil-an" : ""}`}
          aria-live="polite"
        >
          {sitzung.verlauf.map((n, i) => (
            <div
              key={i}
              className={`blase ${n.rolle === "ich" ? "ich" : "tutor"}`}
            >
              {n.bewertung && URTEIL[n.bewertung] && (
                <span className={`tag ${URTEIL[n.bewertung][0]}`}>
                  {URTEIL[n.bewertung][1]}
                </span>
              )}
              {n.erklaerung && (
                <div className="erklaerung">
                  <span className="label">Erklärung</span>
                  <p>{n.erklaerung}</p>
                </div>
              )}
              {n.text.split("\n\n").map((t, j) => (
                <p key={j}>{t}</p>
              ))}
            </div>
          ))}
          {laedt === "antwort" && (
            <div className="blase tutor denkt">
              <span className="spinner" aria-hidden /> Der Repetitor denkt nach
            </div>
          )}
          <div ref={endeRef} />
          {fehler && <UpgradeHinweis text={fehler} />}

          {sitzung.abgeschlossen ? (
            <div className="rep-ende">
              <h2>{erledigt === sitzung.punkte.length ? "Fall besprochen" : "Besprechung beendet"}</h2>
              <ul className="meta">
                <li>
                  <b>
                    {erledigt} von {sitzung.punkte.length}
                  </b>{" "}
                  Prüfungspunkten
                </li>
                <li>
                  <b>{sitzung.punkte.reduce((s, p) => s + p.hilfen, 0)}</b>{" "}
                  Hilfen
                </li>
                <li>Dein Fehlerprofil ist aktualisiert</li>
              </ul>
              <div className="knopfreihe">
                <Link className="primaer" href={`/fall/${fall.id}`}>
                  Jetzt als Klausur schreiben
                </Link>
                <button
                  className="sekundaer"
                  onClick={() =>
                    anfrage<{ inhalt: LoeserAusgabe; redaktionell?: boolean }>(
                      `/api/musterloesung?caseId=${encodeURIComponent(fall.id)}`,
                    )
                      .then((m) => {
                        setRedaktionell(!!m.redaktionell);
                        setMuster(m.inhalt);
                      })
                      .catch((e) =>
                        setFehler(e instanceof Error ? e.message : "Fehler"),
                      )
                  }
                >
                  Musterlösung ansehen
                </button>
              </div>
              {muster && (
                <div className="muster abstand-oben">
                  {muster.pruefungspunkte.map((p, i) => (
                    <div key={i} className="muster-punkt">
                      <h3>
                        {p.gliederung} {p.titel}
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
                    <b>Ergebnis:</b> {muster.gesamtergebnis}
                  </p>
                  <p className="hint">
                    {redaktionell ? "Redaktionell" : "Automatisch"} erstellt, nicht anwaltlich geprüft. Andere Lösungswege können vertretbar sein.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <form
              className="rep-eingabe"
              onSubmit={(e) => {
                e.preventDefault();
                senden();
              }}
            >
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    senden();
                  }
                }}
                rows={3}
                placeholder="Deine Antwort"
                aria-label="Deine Antwort"
              />
              <div className="knopfreihe">
                <button className="primaer" disabled={!text.trim() || !!laedt}>
                  Antworten
                </button>
                <button
                  type="button"
                  className="sekundaer"
                  onClick={() => senden(true)}
                  disabled={!!laedt}
                >
                  Ich komme nicht weiter
                </button>
                <span className="hint">{sitzung.restAntworten === 1 ? "Letzte Antwort" : `Noch ${sitzung.restAntworten} Antworten`}</span>
              </div>
            </form>
          )}
        </section>

        <aside className={`spalte rep-plan ${tab === "plan" ? "mobil-an" : ""}`}>
          <h2 className="label">Besprechungsplan</h2>
          <ol className="leiter">
            {sitzung.punkte.map((p) => (
              <li
                key={p.nr}
                className={
                  p.status === "erledigt"
                    ? "offen"
                    : p.status === "aktiv"
                      ? "naechste"
                      : ""
                }
              >
                <span className="sprosse">
                  {p.status === "erledigt" ? (
                    <span className="haken" aria-label="erledigt" />
                  ) : (
                    p.nr
                  )}
                </span>
                <div>
                  <strong>
                    {p.titel ??
                      (p.status === "aktiv"
                        ? "Aktueller Punkt"
                        : "Noch verdeckt")}
                  </strong>
                  {p.status !== "offen" && (
                    <ul className="meta">
                      {p.schwerpunkt === "hoch" && <li>Schwerpunkt</li>}
                      <li>
                        {p.versuche} {p.versuche === 1 ? "Versuch" : "Versuche"}
                      </li>
                      {p.hilfen > 0 && (
                        <li>
                          {p.hilfen} {p.hilfen === 1 ? "Hilfe" : "Hilfen"}
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <p className="hint">Fachlich: {experte}</p>
        </aside>
      </div>
    </>
  );
}
