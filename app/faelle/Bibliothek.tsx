"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OeffentlicherFall } from "@/lib/faelle";
import { gebiet, unterGebiet } from "@/lib/format";
import { hatEntwurf, useLernstand } from "@/lib/speicher";

type Status = "alle" | "offen" | "bearbeitet";

export default function Bibliothek({ faelle }: { faelle: OeffentlicherFall[] }) {
  const { verlauf, bestwert, geladen } = useLernstand();
  const [filter, setFilter] = useState("Alle");
  const [status, setStatus] = useState<Status>("alle");
  const [suche, setSuche] = useState("");
  const [kursFaelle, setKursFaelle] = useState<{ kurs: string; id: string; titel: string; rechtsgebiet: string }[]>([]);
  useEffect(() => {
    fetch("/api/campus").then((r) => r.json()).then((d) => setKursFaelle((d.kurse ?? []).flatMap((k: { org: { name: string }; faelle: { id: string; titel: string; rechtsgebiet: string }[] }) => k.faelle.map((f) => ({ ...f, kurs: k.org.name }))))).catch(() => {});
  }, []);
  const gebiete = ["Alle", ...Array.from(new Set(faelle.map((f) => gebiet(f.rechtsgebiet))))];

  const liste = faelle.filter((f) => {
    if (filter !== "Alle" && gebiet(f.rechtsgebiet) !== filter) return false;
    const fertig = !!verlauf[f.id]?.length;
    if (status === "offen" && fertig) return false;
    if (status === "bearbeitet" && !fertig) return false;
    return !suche || `${f.titel} ${f.rechtsgebiet} ${f.sachverhalt}`.toLowerCase().includes(suche.toLowerCase());
  });

  return (
    <>
      <header className="seitenkopf">
        <div className="eyebrow">Fallbibliothek</div>
        <h1>Alle Fälle</h1>
        <p className="lead">Kurze Fälle zu den Grundlagen – jeweils mit vertraulicher Lösungsskizze als Maßstab für die Korrektur.</p>
      </header>

      {kursFaelle.length > 0 && (
        <section className="kurs-faelle">
          <h2 className="label">Fälle deines Kurses</h2>
          <div className="fallgitter">
            {kursFaelle.map((f) => (
              <Link key={f.id} href={`/fall/${f.id}`} className="fallkarte">
                <span className="fk-kopf">
                  <span className="label">{f.kurs}</span>
                  <span className="status gut">Kurs</span>
                </span>
                <strong>{f.titel}</strong>
                <span className="fk-unter">{f.rechtsgebiet}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="filterleiste">
        <div className="chips" role="tablist" aria-label="Rechtsgebiet">
          {gebiete.map((g) => (
            <button key={g} role="tab" aria-selected={filter === g} className={`chip ${filter === g ? "an" : ""}`} onClick={() => setFilter(g)}>
              {g}
            </button>
          ))}
        </div>
        <div className="filter-rechts">
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label="Status">
            <option value="alle">Alle Status</option>
            <option value="offen">Offen</option>
            <option value="bearbeitet">Bearbeitet</option>
          </select>
          <input className="suchfeld" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Suchen …" aria-label="Fälle durchsuchen" />
        </div>
      </div>

      <div className="fallgitter">
        {liste.map((f) => {
          const bw = bestwert(f.id);
          const versuche = verlauf[f.id]?.length ?? 0;
          const entwurf = geladen && bw === null && hatEntwurf(f.id);
          return (
            <Link key={f.id} href={`/training/${f.id}`} className="fallkarte">
              <span className="fk-kopf">
                <span className="label">{gebiet(f.rechtsgebiet)}</span>
                <span className={`status ${bw !== null ? (bw >= 7 ? "gut" : "mittel") : entwurf ? "entwurf" : ""}`}>
                  {bw !== null ? `${bw} P.` : entwurf ? "Entwurf" : "Offen"}
                </span>
              </span>
              <strong>{f.titel}</strong>
              <span className="fk-unter">{unterGebiet(f.rechtsgebiet)}</span>
              <span className="fk-text">{f.sachverhalt}</span>
              <span className="fk-fuss">
                {versuche ? `${versuche} Versuch${versuche > 1 ? "e" : ""}` : "Noch nicht bearbeitet"}
                <span className="kachel-pfeil">→</span>
              </span>
            </Link>
          );
        })}
        <Link href="/neu" className="fallkarte eigen">
          <span className="label">Eigene Aufgabe</span>
          <strong>+ Hochladen oder einfügen</strong>
          <span className="fk-text">Foto, PDF oder Word – auch Handschrift. Ohne geprüfte Lösungsskizze ist die Punktespanne unsicherer.</span>
        </Link>
      </div>
      {!liste.length && <p className="leer">Keine Fälle für diese Auswahl.</p>}
    </>
  );
}
