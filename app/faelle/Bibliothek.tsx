"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { OeffentlicherFall, Schwierigkeit } from "@/lib/faelle";
import { gebiet, NIVEAU_LABEL } from "@/lib/format";
import { hatEntwurf, useLernstand } from "@/lib/speicher";
import FallZeile from "../FallZeile";
import { KontoHinweis } from "../KontoHinweis";

type Status = "alle" | "offen" | "bearbeitet";
type KursFall = { kurs: string; id: string; titel: string; rechtsgebiet: string };

/** `gesamt` ist nur für Gäste gesetzt: Dann enthält `faelle` bloß die Vorschau. */
export default function Bibliothek({ faelle, gesamt }: { faelle: OeffentlicherFall[]; gesamt?: number }) {
  const { verlauf, bestwert, geladen } = useLernstand();
  const [filter, setFilter] = useState("Alle");
  const [niveau, setNiveau] = useState<Schwierigkeit | "alle">("alle");
  const [status, setStatus] = useState<Status>("alle");
  const [suche, setSuche] = useState("");
  const [kursFaelle, setKursFaelle] = useState<KursFall[]>([]);
  useEffect(() => {
    fetch("/api/campus")
      .then((r) => r.json())
      .then((d) =>
        setKursFaelle(
          (d.kurse ?? []).flatMap((k: { org: { name: string }; faelle: Omit<KursFall, "kurs">[] }) =>
            k.faelle.map((f) => ({ ...f, kurs: k.org.name })),
          ),
        ),
      )
      .catch(() => {});
  }, []);

  const gebiete = [...new Set(faelle.map((f) => gebiet(f.rechtsgebiet)))];
  const fertig = (f: OeffentlicherFall) => !!verlauf[f.id]?.length;
  const passt = (f: OeffentlicherFall) =>
    (niveau === "alle" || f.schwierigkeit === niveau) &&
    (status === "alle" || (status === "bearbeitet") === fertig(f)) &&
    (!suche || `${f.titel} ${f.rechtsgebiet} ${f.sachverhalt} ${f.fallfrage}`.toLowerCase().includes(suche.toLowerCase()));
  const gruppen = gebiete
    .filter((g) => filter === "Alle" || g === filter)
    .map((g) => {
      const alle = faelle.filter((f) => gebiet(f.rechtsgebiet) === g);
      return { g, alle, liste: alle.filter(passt) };
    })
    .filter((x) => x.liste.length);

  return (
    <>
      <header className="seitenkopf">
        <h1>Fallbibliothek</h1>
        <p className="lead">
          {gesamt ?? faelle.length} Fälle vom Einstieg bis zum Examen. Zu jedem ist eine Lösungsskizze hinterlegt, an der sich die Korrektur
          orientiert.{gesamt && ` Hier siehst du ${faelle.length} davon als Vorschau.`}
        </p>
      </header>

      {kursFaelle.length > 0 && (
        <section className="kurs-faelle">
          <h2 className="label">Fälle deines Kurses</h2>
          <ul className="fallliste">
            {kursFaelle.map((f) => (
              <FallZeile key={f.id} fall={{ ...f, fallfrage: "" }} text={f.kurs} href={`/fall/${f.id}`} stand="Kurs" />
            ))}
          </ul>
        </section>
      )}

      {!gesamt && (
        <div className="filterleiste">
          <div className="chips" role="group" aria-label="Rechtsgebiet">
            {["Alle", ...gebiete].map((g) => (
              <button key={g} aria-pressed={filter === g} className={`chip ${filter === g ? "an" : ""}`} onClick={() => setFilter(g)}>
                {g}
              </button>
            ))}
          </div>
          <div className="filter-rechts">
            <select value={niveau} onChange={(e) => setNiveau(e.target.value as Schwierigkeit | "alle")} aria-label="Niveau">
              <option value="alle">Alle Niveaus</option>
              {Object.entries(NIVEAU_LABEL).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value as Status)} aria-label="Status">
              <option value="alle">Jeder Status</option>
              <option value="offen">Nur offene</option>
              <option value="bearbeitet">Nur bearbeitete</option>
            </select>
            <input className="suchfeld" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Suchen" aria-label="Fälle durchsuchen" />
          </div>
        </div>
      )}

      {gruppen.map(({ g, alle, liste }) => (
        <section key={g} className="fallgruppe">
          <div className="kopf">
            <h2 className="label">{g}</h2>
            {!gesamt && (
              <span className="anz">
                {alle.filter(fertig).length} von {alle.length} bearbeitet
              </span>
            )}
          </div>
          <ul className="fallliste">
            {liste.map((f) => (
              <FallZeile
                key={f.id}
                fall={f}
                text={f.sachverhalt}
                bestwert={bestwert(f.id)}
                entwurf={geladen && bestwert(f.id) === null && hatEntwurf(f.id)}
              />
            ))}
          </ul>
        </section>
      ))}
      {!gruppen.length && <p className="leer">Zu dieser Auswahl gibt es keinen Fall.</p>}

      {gesamt && (
        <KontoHinweis
          titel={`${gesamt - faelle.length} weitere Fälle mit kostenlosem Konto`}
          text="Mit Konto siehst du die ganze Bibliothek, filterst nach Rechtsgebiet und Niveau und behältst deinen Lernstand auf allen Geräten. Zahlungsdaten brauchst du nicht."
          weiter="/faelle"
        />
      )}

      <section className="fallgruppe">
        <div className="kopf">
          <h2 className="label">Eigene Aufgabe</h2>
        </div>
        <ul className="fallliste">
          <li>
            <Link href="/neu" className="fallzeile eigen">
              <span className="punkt entwurf" aria-hidden />
              <span className="fz-titel">
                <strong>Eigene Klausur hochladen</strong>
                <span className="fz-text">Text, PDF, Word oder Foto. Ohne Lösungsskizze ist die Punktespanne weniger sicher.</span>
              </span>
            </Link>
          </li>
        </ul>
      </section>
    </>
  );
}
