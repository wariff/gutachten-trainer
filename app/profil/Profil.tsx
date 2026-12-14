"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { URSACHE_LABEL, type Fehlerursache } from "@/lib/agenten/schemas";
import { findeKonzept } from "@/lib/konzepte";
import type { OeffentlicherFall } from "@/lib/faelle";
import { unterGebiet } from "@/lib/format";
import { FEHLERKATEGORIEN, KATEGORIE_LABEL } from "@/lib/korrektur";
import { useLernstand } from "@/lib/speicher";

export default function Profil({ faelle }: { faelle: OeffentlicherFall[] }) {
  const { profil, verlauf, bestwert, zuruecksetzen, geladen } = useLernstand();
  const [lern, setLern] = useState<{
    konzepte: { conceptId: string; beherrschung: number; fehleranzahl: number; notiz: string | null }[];
    muster: { fehlertyp: string; haeufigkeit: number }[];
    empfehlung: { id: string; titel: string } | null;
  } | null>(null);
  useEffect(() => {
    fetch("/api/lernstand").then((r) => (r.ok ? r.json() : null)).then(setLern).catch(() => setLern(null));
  }, []);
  const topFehler = FEHLERKATEGORIEN.filter((k) => profil[k]).sort((a, b) => profil[b] - profil[a]);
  const maxFehler = Math.max(1, ...topFehler.map((k) => profil[k]));
  const bearbeitet = faelle.filter((f) => verlauf[f.id]?.length);
  const besten = Math.max(0, ...faelle.map((f) => bestwert(f.id) ?? 0));
  const alle = Object.values(verlauf).flat();
  const schnitt = alle.length ? (alle.reduce((s, v) => s + v.punkte, 0) / alle.length).toFixed(1).replace(".", ",") : "–";

  return (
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
            {bearbeitet.length}/{faelle.length}
          </strong>
          <span>Fälle bearbeitet</span>
        </div>
        <div>
          <strong>{schnitt}</strong>
          <span>Ø Punkte</span>
        </div>
        <div>
          <strong>{besten || "–"}</strong>
          <span>Bestwert</span>
        </div>
      </div>

      {lern && lern.konzepte.length > 0 && (
        <section className="block">
          <div className="kopf">
            <h2 className="label">Lernermodell: Beherrschung je Konzept</h2>
            {lern.empfehlung && (
              <Link className="sekundaer" href={`/fall/${lern.empfehlung.id}`}>
                Empfohlen: {lern.empfehlung.titel} →
              </Link>
            )}
          </div>
          <ul className="konzepte">
            {[...lern.konzepte].sort((a, b) => a.beherrschung - b.beherrschung).map((k) => {
              const p = Math.round(k.beherrschung * 100);
              return (
                <li key={k.conceptId} title={findeKonzept(k.conceptId)?.merksatz}>
                  <span className="raster-kopf">
                    <span>{findeKonzept(k.conceptId)?.name ?? k.conceptId}</span>
                    <span>{p} %</span>
                  </span>
                  <span className={`balken ${p < 40 ? "niedrig" : p < 70 ? "mittel" : "hoch"}`}>
                    <span style={{ width: `${p}%` }} />
                  </span>
                  {k.notiz && <span className="hint">Tutor: {k.notiz}</span>}
                </li>
              );
            })}
          </ul>
          {lern.muster.length > 0 && (
            <p className="hint abstand-oben">
              Fehlerursachen:{" "}
              {[...lern.muster].sort((a, b) => b.haeufigkeit - a.haeufigkeit).map((m) => `${URSACHE_LABEL[m.fehlertyp as Fehlerursache] ?? m.fehlertyp} ${m.haeufigkeit}×`).join(" · ")}
            </p>
          )}
        </section>
      )}

      {geladen && !topFehler.length ? (
        <div className="leer-box">
          <p>Noch keine Korrekturen. Sobald du deine erste Lösung einreichst, erscheint hier dein Profil.</p>
          <Link href="/faelle" className="primaer">
            Fall auswählen
          </Link>
        </div>
      ) : (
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
      )}

      {bearbeitet.length > 0 && (
        <section className="block">
          <h2 className="label">Verlauf je Fall</h2>
          <ul className="verlaufliste">
            {bearbeitet.map((f) => {
              const werte = verlauf[f.id].map((v) => v.punkte);
              return (
                <li key={f.id}>
                  <Link className="textlink" href={`/training/${f.id}`}>
                    {f.titel}
                  </Link>
                  <span className="hint">{unterGebiet(f.rechtsgebiet)}</span>
                  <span className="sparkline" aria-label={`Punkte: ${werte.join(", ")}`}>
                    {werte.map((w, i) => (
                      <span key={i} style={{ height: `${Math.max(8, (w / 18) * 100)}%` }} title={`${w} P.`} />
                    ))}
                  </span>
                  <span className="verlauf-werte">{werte.join(" → ")}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {topFehler.length > 0 && (
        <button
          className="textlink gedimmt"
          onClick={() => {
            if (confirm("Fehlerprofil und Verlauf wirklich zurücksetzen?")) zuruecksetzen();
          }}
        >
          Profil zurücksetzen
        </button>
      )}
    </>
  );
}
