"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { KONZEPTE } from "@/lib/konzepte";

type Einladung = { code: string; rolle: string; maxNutzungen: number; genutzt: number; ablauf: string | null };
type Statistik =
  | { ausreichend: false; studierende: number; aktiv: number; abgaben: number; zeitraumTage: number }
  | {
      ausreichend: true; studierende: number; aktiv: number; abgaben: number; zeitraumTage: number;
      ursachen: { typ: string; label: string; anzahl: number; gravierend: number }[];
      schwacheKonzepte: { id: string; name: string; mittel: number; fehler: number }[];
      faelle: { id: string; titel: string; abgaben: number }[];
    };
type Kurs = {
  org: { id: string; name: string; typ: string; laufzeitEnde: string; aktiv: boolean; plaetze: number; domains: string[] };
  rolle: "studierende" | "lehrende" | "admin";
  faelle: { id: string; titel: string; rechtsgebiet: string }[];
  belegt?: number;
  einladungen?: Einladung[];
  mitglieder?: { userId: string; rolle: string; email: string | null; seit: string }[];
  statistik?: Statistik;
};

const json = { "Content-Type": "application/json" };

export default function Campus() {
  const p = useSearchParams();
  const [ich, setIch] = useState<{ angemeldet: boolean; email: string | null } | null>(null);
  const [kurse, setKurse] = useState<Kurs[] | null>(null);
  const [code, setCode] = useState(p.get("code") ?? "");
  const [meldung, setMeldung] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [tab, setTab] = useState<"uebersicht" | "einladungen" | "faelle" | "mitglieder">("uebersicht");

  const laden = useCallback(async () => {
    const [a, c] = await Promise.all([fetch("/api/auth/ich").then((r) => r.json()), fetch("/api/campus").then((r) => r.json())]);
    setIch(a);
    setKurse(c.kurse ?? []);
  }, []);
  useEffect(() => {
    laden();
  }, [laden]);

  async function beitreten(e?: React.FormEvent) {
    e?.preventDefault();
    setFehler(null);
    const r = await fetch("/api/campus/beitreten", { method: "POST", headers: json, body: JSON.stringify({ code }) });
    const d = await r.json();
    if (!r.ok) return setFehler(d.fehler);
    setMeldung(`Willkommen bei ${d.org.name}!`);
    setCode("");
    laden();
  }

  if (!ich || !kurse)
    return (
      <header className="seitenkopf">
        <div className="eyebrow">Campus</div>
        <h1>Campus-Lizenz deiner Hochschule</h1>
        <p className="lead">Fakultäten und Lehrstühle stellen ihren Studierenden den Gutachten-Trainer im vollen Umfang zur Verfügung – mit eigenen Kursfällen und anonymisierten Statistiken.</p>
        <p className="hint">Lädt …</p>
      </header>
    );
  const weiter = `/campus${code ? `?code=${encodeURIComponent(code)}` : ""}`;

  return (
    <>
      <header className="seitenkopf">
        <div className="eyebrow">Campus</div>
        <h1>{kurse.length ? kurse[0].org.name : "Campus-Lizenz deiner Hochschule"}</h1>
        <p className="lead">
          {kurse.length
            ? kurse[0].rolle === "studierende"
              ? "Deine Hochschule stellt dir den Gutachten-Trainer im vollen Umfang zur Verfügung."
              : "Verwalte Lizenzplätze, Einladungen und Kursfälle. Statistiken sind anonymisiert – es gibt keine Einzelnoten."
            : "Hat deine Hochschule eine Lizenz? Dann trittst du mit dem Einladungscode bei – oder automatisch mit deiner Hochschul-Mail."}
        </p>
      </header>

      {meldung && <p className="hinweis">{meldung}</p>}

      {!ich.angemeldet ? (
        <div className="leer-box">
          <p>Für die Campus-Lizenz brauchst du ein Konto (Login per E-Mail-Link, am besten mit deiner Hochschuladresse).</p>
          <Link className="primaer" href={`/anmelden?weiter=${encodeURIComponent(weiter)}`}>
            Anmelden
          </Link>
        </div>
      ) : (
        <form className="code-form" onSubmit={beitreten}>
          <label>
            Einladungscode
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="z. B. K7M2Q9XA" maxLength={12} />
          </label>
          <button className="sekundaer" disabled={code.trim().length < 6}>
            Beitreten
          </button>
          {fehler && <p className="fehler">{fehler}</p>}
        </form>
      )}

      {kurse.map((k) => (
        <section key={k.org.id} className="block">
          <div className="kopf">
            <h2 className="label">
              {k.org.name} · {k.rolle === "studierende" ? "Studierende:r" : "Lehrende"}
            </h2>
            <span className={`status ${k.org.aktiv ? "gut" : ""}`}>{k.org.aktiv ? `Lizenz bis ${new Date(k.org.laufzeitEnde).toLocaleDateString("de-DE")}` : "Lizenz abgelaufen"}</span>
          </div>

          {k.rolle === "studierende" ? (
            <KursFaelle faelle={k.faelle} />
          ) : (
            <>
              <div className="chips abstand-unten" role="tablist">
                {(["uebersicht", "einladungen", "faelle", "mitglieder"] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} className={`chip ${tab === t ? "an" : ""}`} onClick={() => setTab(t)}>
                    {{ uebersicht: "Übersicht", einladungen: "Einladungen", faelle: "Kursfälle", mitglieder: "Mitglieder" }[t]}
                  </button>
                ))}
              </div>
              {tab === "uebersicht" && <Uebersicht k={k} />}
              {tab === "einladungen" && <Einladungen k={k} neu={laden} />}
              {tab === "faelle" && <FallEditor k={k} neu={laden} />}
              {tab === "mitglieder" && <Mitglieder k={k} neu={laden} />}
            </>
          )}
        </section>
      ))}
    </>
  );
}

function KursFaelle({ faelle }: { faelle: Kurs["faelle"] }) {
  if (!faelle.length) return <p className="hint">Noch keine Kursfälle – die Fallbibliothek steht dir vollständig zur Verfügung.</p>;
  return (
    <div className="fallgitter">
      {faelle.map((f) => (
        <Link key={f.id} href={`/fall/${f.id}`} className="fallkarte">
          <span className="label">{f.rechtsgebiet}</span>
          <strong>{f.titel}</strong>
          <span className="fk-fuss">
            Kursfall <span className="kachel-pfeil">→</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function Uebersicht({ k }: { k: Kurs }) {
  const s = k.statistik!;
  return (
    <>
      <div className="kennzahlen">
        <div>
          <strong>
            {k.belegt}/{k.org.plaetze}
          </strong>
          <span>Plätze belegt</span>
        </div>
        <div>
          <strong>{s.aktiv}</strong>
          <span>aktiv (letzte {s.zeitraumTage} Tage)</span>
        </div>
        <div>
          <strong>{s.abgaben}</strong>
          <span>Abgaben</span>
        </div>
        <div>
          <strong>{k.faelle.length}</strong>
          <span>Kursfälle</span>
        </div>
      </div>
      {!s.ausreichend ? (
        <p className="hint abstand-oben">Auswertungen erscheinen ab 5 aktiven Studierenden – zum Schutz der Anonymität.</p>
      ) : (
        <div className="zwei abstand-oben">
          <div className="box">
            <h3>Häufigste Fehlerursachen</h3>
            <ul className="profil">
              {s.ursachen.map((u) => (
                <li key={u.typ}>
                  <span>{u.label}</span>
                  <span className="balken">
                    <span style={{ width: `${(u.anzahl / Math.max(...s.ursachen.map((x) => x.anzahl))) * 100}%` }} />
                  </span>
                  <span className="anz">{u.anzahl}×</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="box">
            <h3>Schwächste Konzepte (Ø Beherrschung)</h3>
            <ul className="profil">
              {s.schwacheKonzepte.map((c) => (
                <li key={c.id}>
                  <span>{c.name}</span>
                  <span className={`balken ${c.mittel < 0.4 ? "niedrig" : c.mittel < 0.7 ? "mittel" : "hoch"}`}>
                    <span style={{ width: `${c.mittel * 100}%` }} />
                  </span>
                  <span className="anz">{Math.round(c.mittel * 100)} %</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

function Einladungen({ k, neu }: { k: Kurs; neu: () => void }) {
  const [rolle, setRolle] = useState<"studierende" | "lehrende">("studierende");
  const [max, setMax] = useState(k.org.plaetze);
  const [tage, setTage] = useState(30);
  const [fehler, setFehler] = useState<string | null>(null);
  const basis = typeof window !== "undefined" ? window.location.origin : "";

  async function erstellen() {
    const r = await fetch("/api/campus/einladung", { method: "POST", headers: json, body: JSON.stringify({ orgId: k.org.id, rolle, maxNutzungen: max, tage }) });
    const d = await r.json();
    if (!r.ok) return setFehler(d.fehler);
    neu();
  }

  return (
    <>
      {k.org.domains.length > 0 && <p className="hint">Automatischer Beitritt mit Mail-Adressen von: {k.org.domains.join(", ")}</p>}
      <div className="einladung-form">
        <label>
          Für
          <select value={rolle} onChange={(e) => setRolle(e.target.value as "studierende")}>
            <option value="studierende">Studierende</option>
            <option value="lehrende">Lehrende</option>
          </select>
        </label>
        <label>
          Max. Nutzungen
          <input type="number" min={1} value={max} onChange={(e) => setMax(Number(e.target.value))} />
        </label>
        <label>
          Gültig (Tage)
          <input type="number" min={1} value={tage} onChange={(e) => setTage(Number(e.target.value))} />
        </label>
        <button className="primaer" onClick={erstellen}>
          Code erzeugen
        </button>
      </div>
      {fehler && <p className="fehler">{fehler}</p>}
      <ul className="verlaufliste">
        {(k.einladungen ?? []).map((e) => (
          <li key={e.code}>
            <span>
              <code className="code">{e.code}</code> {e.rolle === "lehrende" ? "Lehrende" : "Studierende"}
            </span>
            <span className="hint">
              {e.genutzt}/{e.maxNutzungen} genutzt{e.ablauf ? ` · bis ${new Date(e.ablauf).toLocaleDateString("de-DE")}` : ""}
            </span>
            <button className="textlink" onClick={() => navigator.clipboard?.writeText(`${basis}/campus?code=${e.code}`)}>
              Link kopieren
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function FallEditor({ k, neu }: { k: Kurs; neu: () => void }) {
  const leer = { titel: "", rechtsgebiet: "zivil", sachverhalt: "", fallfrage: "", loesungsskizze: "", konzepte: [] as string[] };
  const [f, setF] = useState(leer);
  const [fehler, setFehler] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function speichern(e: React.FormEvent) {
    e.preventDefault();
    setFehler(null);
    const r = await fetch("/api/campus/fall", { method: "POST", headers: json, body: JSON.stringify({ ...f, orgId: k.org.id }) });
    const d = await r.json();
    if (!r.ok) return setFehler(d.fehler);
    setOk(`„${d.titel}“ ist für deinen Kurs freigeschaltet.`);
    setF(leer);
    neu();
  }

  return (
    <>
      <KursFaelle faelle={k.faelle} />
      <form className="fall-editor" onSubmit={speichern}>
        <h3>Neuen Kursfall anlegen</h3>
        <div className="zwei-felder">
          <label>
            Titel
            <input value={f.titel} onChange={(e) => setF({ ...f, titel: e.target.value })} />
          </label>
          <label>
            Rechtsgebiet
            <select value={f.rechtsgebiet} onChange={(e) => setF({ ...f, rechtsgebiet: e.target.value })}>
              <option value="zivil">Zivilrecht</option>
              <option value="straf">Strafrecht</option>
              <option value="oeffentlich">Öffentliches Recht</option>
            </select>
          </label>
        </div>
        <label>
          Sachverhalt
          <textarea rows={6} value={f.sachverhalt} onChange={(e) => setF({ ...f, sachverhalt: e.target.value })} />
        </label>
        <label>
          Fallfrage
          <input value={f.fallfrage} onChange={(e) => setF({ ...f, fallfrage: e.target.value })} />
        </label>
        <label>
          Lösungsskizze (bleibt vertraulich, Maßstab für Löser und Diagnose)
          <textarea rows={8} value={f.loesungsskizze} onChange={(e) => setF({ ...f, loesungsskizze: e.target.value })} placeholder={"I. Anspruch aus § …\n  1. … (Schwerpunkt: …)\nTypische Fehler: …"} />
        </label>
        <fieldset className="konzept-wahl">
          <legend>Konzepte (für Lernermodell und Statistik)</legend>
          {KONZEPTE.filter((c) => c.rechtsgebiet === f.rechtsgebiet || c.rechtsgebiet === "methodik").map((c) => (
            <label key={c.id} className="check">
              <input
                type="checkbox"
                checked={f.konzepte.includes(c.id)}
                onChange={(e) => setF({ ...f, konzepte: e.target.checked ? [...f.konzepte, c.id] : f.konzepte.filter((x) => x !== c.id) })}
              />
              {c.name}
            </label>
          ))}
        </fieldset>
        <p className="hint">Bitte nur eigene oder lizenzierte Fälle einstellen (Urheberrecht).</p>
        <button className="primaer">Kursfall speichern</button>
        {fehler && <p className="fehler">{fehler}</p>}
        {ok && <p className="hinweis">{ok}</p>}
      </form>
    </>
  );
}

function Mitglieder({ k, neu }: { k: Kurs; neu: () => void }) {
  async function entfernen(userId: string) {
    if (!confirm("Mitglied entfernen? Der Lizenzplatz wird frei.")) return;
    await fetch("/api/campus/mitglied", { method: "DELETE", headers: json, body: JSON.stringify({ orgId: k.org.id, userId }) });
    neu();
  }
  return (
    <>
      <p className="hint">Du siehst Konten und Rollen – keine Abgaben, Punkte oder Fehler einzelner Personen.</p>
      <ul className="verlaufliste">
        {(k.mitglieder ?? []).map((m) => (
          <li key={m.userId}>
            <span>{m.email ?? "(ohne E-Mail)"}</span>
            <span className="hint">
              {m.rolle === "studierende" ? "Studierende:r" : "Lehrende"} · seit {new Date(m.seit).toLocaleDateString("de-DE")}
            </span>
            {m.rolle === "studierende" ? (
              <button className="textlink gefahr" onClick={() => entfernen(m.userId)}>
                Entfernen
              </button>
            ) : (
              <span />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
