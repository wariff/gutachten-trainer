"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { hochzaehlen, versetztEinblenden } from "@/lib/bewegung";
import {
  KATEGORIE_LABEL,
  type Korrektur,
  type Randbemerkung,
  SCHWERE_LABEL,
} from "@/lib/korrektur";
import { NOTENSTUFEN, notenstufe } from "@/lib/noten";
import { findeFehler } from "@/lib/wissen/fehlerkatalog";
import { RASTER } from "@/lib/wissen/raster";

const GEWICHT = { gravierend: 3, mittel: 2, gering: 1, positiv: 0 } as const;

/** Die drei schwächsten Abschnitte (Zeile ±1) für den Nachbereitungsmodus. */
export function schwaechsteAbschnitte(
  k: Korrektur,
  text: string,
  n = 3,
): string[] {
  const zeilen = text.split("\n");
  const score = new Map<number, Randbemerkung[]>();
  k.randbemerkungen
    .filter((r) => r.schwere !== "positiv")
    .forEach((r) => score.set(r.zeile, [...(score.get(r.zeile) || []), r]));
  return [...score.entries()]
    .sort(
      (a, b) =>
        b[1].reduce((s, r) => s + GEWICHT[r.schwere], 0) -
        a[1].reduce((s, r) => s + GEWICHT[r.schwere], 0),
    )
    .slice(0, n)
    .map(([z, rb]) => {
      const auszug = zeilen
        .slice(Math.max(0, z - 2), Math.min(zeilen.length, z + 1))
        .join("\n");
      return `${auszug}\n— Randbemerkung: ${rb.map((r) => r.kommentar).join(" / ")}`;
    });
}

export default function Auswertung({
  korrektur: k,
  text,
  verlauf,
  onNachbereiten,
  kopf,
}: {
  korrektur: Korrektur;
  text: string;
  verlauf?: number[];
  onNachbereiten?: (abschnitte: string[]) => void;
  kopf?: React.ReactNode;
}) {
  const [rasterOffen, setRasterOffen] = useState(false);
  // Ergebnis als kleiner Moment: Punkte zählen hoch, Randbemerkungen erscheinen nacheinander
  const punkteRef = useRef<HTMLElement>(null);
  const korrigiertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (k.spanne.min === k.spanne.max)
      void hochzaehlen(punkteRef.current, k.punkte);
    const anmerkungen = korrigiertRef.current?.querySelectorAll(".rb");
    if (anmerkungen)
      void versetztEinblenden([...anmerkungen].slice(0, 20), {
        x: -8,
        y: 0,
        abstand: 70,
        start: 300,
      });
  }, [k]);

  const proZeile = useMemo(() => {
    const m = new Map<number, Randbemerkung[]>();
    k.randbemerkungen.forEach((r) =>
      m.set(r.zeile, [...(m.get(r.zeile) || []), r]),
    );
    return m;
  }, [k]);
  const zaehler = useMemo(() => {
    const z = { gravierend: 0, mittel: 0, gering: 0, positiv: 0 };
    k.randbemerkungen.forEach((r) => z[r.schwere]++);
    // Free: Zahlen der vollständigen Korrektur zeigen, auch wenn nur ein Teil sichtbar ist.
    if (k.vorschau) Object.assign(z, k.vorschau.schwere);
    return z;
  }, [k]);
  const stufe = notenstufe(k.punkte);
  const abschnitte = onNachbereiten ? schwaechsteAbschnitte(k, text) : [];

  return (
    <section className="block ergebnis" aria-labelledby="h-ergebnis">
      {kopf}
      <h2 id="h-ergebnis" className="label">
        Auswertung
      </h2>

      <div className="ergebnis-kopf">
        <p className="punkte-zeile">
          <strong ref={punkteRef}>
            {k.spanne.min === k.spanne.max
              ? k.punkte
              : `${k.spanne.min}–${k.spanne.max}`}
          </strong>
          <span>Punkte</span>
          <span className="note">{stufe.label}</span>
        </p>
        <Punkteskala {...k.spanne} />
        <p className="votum">{k.votum}</p>
        <ul className="meta">
          <li>Übungseinschätzung, keine Note</li>
          <li>
            <b>{k.rohpunkteSumme}</b> von 100 Rohpunkten
          </li>
          {verlauf && verlauf.length > 1 && (
            <li>
              Bisher <b>{verlauf.join(", ")}</b> Punkte
            </li>
          )}
          {k.erwartungshorizontUnsicher && (
            <li>Ohne geprüfte Lösungsskizze, daher weniger sicher</li>
          )}
        </ul>
      </div>

      {k.methodikModus && (
        <p className="hinweis abstand-oben">
          Methodik-Modus: Bei laufenden Hausarbeiten oder echten Rechtsfällen
          gibt es nur methodische Hinweise. Denk an deine
          Eigenständigkeitserklärung.
        </p>
      )}

      <div className="zwei">
        {k.staerken.length > 0 && (
          <div className="box gut">
            <h3>Das war gut</h3>
            <ul>
              {k.staerken.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        {k.uebersehen.length > 0 && (
          <div className="box schwach">
            <h3>Übersehen</h3>
            <ul>
              {k.uebersehen.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <h3>Deine Lösung mit Randbemerkungen</h3>
      <ul
        className="schwere-leiste"
        aria-label="Randbemerkungen nach Schweregrad"
      >
        {(
          [
            ["gravierend", "gravierend"],
            ["mittel", "mittel"],
            ["gering", "gering"],
            ["positiv", "gelungen"],
          ] as const
        ).filter(([id]) => zaehler[id] > 0).map(([id, label]) => (
          <li key={id} className={`tag ${id}`}>
            <b>{zaehler[id]}</b> {label}
          </li>
        ))}
      </ul>
      <div className="korrigiert" ref={korrigiertRef}>
        {text.split("\n").map((zeile, i) => {
          const rb = proZeile.get(i + 1) || [];
          const schwerste = rb.reduce<Randbemerkung["schwere"] | null>(
            (m, r) =>
              m === null || GEWICHT[r.schwere] > GEWICHT[m] ? r.schwere : m,
            null,
          );
          return (
            <div
              key={i}
              className={`zeile ${schwerste ? `s-${schwerste}` : ""}`}
            >
              <span className="nr">{i + 1}</span>
              <span className="text">{zeile || " "}</span>
              <span className="rand">
                {rb.map((r, j) => (
                  <span key={j} className={`rb ${r.schwere}`}>
                    <b>
                      {r.schwere === "positiv"
                        ? "Gut"
                        : (KATEGORIE_LABEL[
                            r.kategorie as keyof typeof KATEGORIE_LABEL
                          ] ?? r.kategorie)}
                      {r.schwere !== "positiv" && (
                        <em>{SCHWERE_LABEL[r.schwere]}</em>
                      )}
                      {r.vertretbar && <em>vertretbar</em>}
                    </b>
                    {r.kommentar}
                    {r.formulierungsgeruest && (
                      <span className="geruest">
                        Gerüst: {r.formulierungsgeruest}
                      </span>
                    )}
                    {r.fehlerId && findeFehler(r.fehlerId) && (
                      <span className="katalog">
                        {findeFehler(r.fehlerId)!.rand}
                      </span>
                    )}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
      </div>

      {k.vorschau && k.vorschau.versteckt > 0 && (
        <VorschauGesperrt anzahl={k.vorschau.versteckt} />
      )}

      <button
        className="textlink abstand-oben"
        onClick={() => setRasterOffen(!rasterOffen)}
        aria-expanded={rasterOffen}
      >
        {rasterOffen
          ? "Bewertungsraster ausblenden"
          : "Bewertungsraster anzeigen"}
      </button>
      {rasterOffen && (
        <ul className="raster">
          {RASTER.map((r) => {
            const e = k.rohpunkte[r.id];
            return (
              <li key={r.id}>
                <span className="raster-kopf">
                  <span>{r.label}</span>
                  <span className="anz">
                    {e.punkte}/{r.max}
                  </span>
                </span>
                <span className="balken">
                  <span style={{ width: `${(e.punkte / r.max) * 100}%` }} />
                </span>
                <span className="hint">{e.begruendung}</span>
              </li>
            );
          })}
        </ul>
      )}

      {k.empfehlungen.length > 0 && (
        <div className="next">
          <h3>Damit arbeitest du weiter</h3>
          <ol>
            {k.empfehlungen.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ol>
          {onNachbereiten && abschnitte.length > 0 && (
            <button
              className="primaer"
              onClick={() => onNachbereiten(abschnitte)}
            >
              {abschnitte.length === 1
                ? "Schwächsten Abschnitt neu schreiben"
                : `Die ${abschnitte.length} schwächsten Abschnitte neu schreiben`}
            </button>
          )}
        </div>
      )}

      <p className="ki-hinweis">
        Diese Auswertung wurde von einer KI erstellt (Art. 50 KI-VO). Sie ist
        eine Übungseinschätzung, keine verbindliche Bewertung und keine
        Rechtsberatung.
      </p>
    </section>
  );
}

/** Notenskala von 0 bis 18 Punkten, gegliedert nach Notenstufen. Gefüllt ist die geschätzte Spanne. */
export function Punkteskala({ min, max }: { min: number; max: number }) {
  return (
    <div
      className="skala"
      role="img"
      aria-label={`Notenskala von 0 bis 18 Punkten, geschätzt ${min === max ? min : `${min} bis ${max}`} Punkte`}
    >
      {[...NOTENSTUFEN].reverse().map((n) => (
        <div
          key={n.label}
          className={`skala-stufe ${max >= n.min && min <= n.max ? "an" : ""}`}
        >
          <span className="skala-felder">
            {Array.from({ length: n.max - n.min + 1 }, (_, i) => n.min + i).map(
              (p) => (
                <i
                  key={p}
                  className={p >= min && p <= max ? "an" : ""}
                  style={{ ["--i" as string]: p - min }}
                />
              ),
            )}
          </span>
          <span>
            {n.min === n.max ? n.min : `${n.min}–${n.max}`}
            {n.max > 0 && <small>{n.label}</small>}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Free-Plan: zeigt, wie viel der vollständigen Korrektur ausgeblendet ist. Die Platzhalter sind kein echter Text. */
export function VorschauGesperrt({ anzahl }: { anzahl: number }) {
  return (
    <div className="vorschau-gesperrt">
      <div className="vorschau-zeilen" aria-hidden>
        {[
          "Zeile 4, Aufbau: Obersatz nennt die Anspruchsgrundlage nicht vollständig …",
          "Zeile 9, Subsumtion: Hier fehlt die Auseinandersetzung mit dem Sachverhalt …",
          "Zeile 15, Definition: Die verwendete Definition ist unpräzise, besser …",
        ].map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </div>
      <div className="vorschau-inhalt">
        <strong>{anzahl} weitere Anmerkungen zu deiner Lösung</strong>
        <p>
          Du siehst die drei wichtigsten Punkte. Mit einem Abo bekommst du die
          vollständige Randkorrektur, alle Hinweise des Tutors, Rückfragen und
          die Musterlösung zum Vergleich.
        </p>
        <a className="primaer" href="/preise">
          Vollständige Korrektur freischalten
        </a>
      </div>
    </div>
  );
}
