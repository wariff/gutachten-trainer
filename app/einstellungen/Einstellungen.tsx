"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PLAENE, type Plan } from "@/lib/plaene";
import { NEWSLETTER_TEXT, newsletterSetzen } from "@/lib/newsletter";
import { tagText } from "@/lib/zeitraum";
import PunkteKauf from "./PunkteKauf";
import { exportiereAlles, loescheAlles } from "@/lib/speicher";

export default function Einstellungen() {
  const [geloescht, setGeloescht] = useState(false);
  const [schluessel, setSchluessel] = useState<string | null>(null);
  const [abo, setAbo] = useState<{ plan: Plan; planName: string; limits: Record<string, number>; nutzung: Record<string, number>; deckel?: number; neustart?: string; punkte?: number; punkteKauf?: boolean; periodeEnde: string | null; kunde: boolean } | null>(null);
  const [aboFehler, setAboFehler] = useState<string | null>(null);
  const [geraetKey, setGeraetKey] = useState("");
  const [geraetStatus, setGeraetStatus] = useState<string | null>(null);
  const [konto, setKonto] = useState<{ angemeldet: boolean; email: string | null; campus: { name: string; rolle: string }[]; passwortMoeglich?: boolean } | null>(null);
  const erfolg = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("abo") === "erfolg";

  const punkteErfolg = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("punkte") === "erfolg";

  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get("session_id");
    fetch("/api/auth/ich").then((r) => r.json()).then(setKonto).catch(() => {});
    fetch(`/api/abo${sid ? `?session_id=${encodeURIComponent(sid)}` : ""}`).then((r) => r.json()).then(setAbo).catch(() => {});
  }, []);

  async function portal() {
    const r = await fetch("/api/stripe/portal", { method: "POST" });
    const d = await r.json();
    if (r.ok) window.location.href = d.url;
    else setAboFehler(d.fehler);
  }

  async function geraetVerbinden() {
    const r = await fetch("/api/anmelden", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ schluessel: geraetKey.trim() }) });
    const d = await r.json();
    setGeraetStatus(r.ok ? "Verbunden. Die Seite wird neu geladen …" : d.fehler);
    if (r.ok) setTimeout(() => window.location.reload(), 800);
  }
  const [kopiert, setKopiert] = useState(false);

  async function schluesselErzeugen() {
    if (schluessel === null && !confirm("Neuen Schlüssel erzeugen? Ein bisheriger Schlüssel wird ungültig.")) return;
    const r = await fetch("/api/schluessel", { method: "POST" });
    const d = await r.json();
    if (r.ok) setSchluessel(d.schluessel);
    else setAboFehler(d.fehler);
  }

  function exportieren() {
    const blob = new Blob([JSON.stringify(exportiereAlles(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gutachten-trainer-daten-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <header className="seitenkopf">
        <h1>Einstellungen und Daten</h1>
        <p className="lead">
          {konto?.angemeldet
            ? "Entwürfe, Fehlerprofil und Trainings werden mit deinem Konto abgeglichen. Du machst auf jedem Gerät dort weiter, wo du aufgehört hast."
            : "Ohne Anmeldung liegen Entwürfe, Fehlerprofil und Trainings nur in diesem Browser. Mit Konto sind sie auf all deinen Geräten verfügbar."}
        </p>
      </header>

      {punkteErfolg && <p className="hinweis">Danke für deinen Kauf. Deine Punkte erscheinen unten, sobald die Zahlung bestätigt ist. Mit Karte geht das sofort.</p>}
      {erfolg && <p className="hinweis">Danke, dein Abo ist aktiv. Erzeuge unten einen Zugangsschlüssel und bewahre ihn auf, damit du dein Abo auf anderen Geräten nutzen kannst.</p>}
      <section className="einstellung">
        <div>
          <strong>Konto</strong>
          <p className="hint">
            {konto?.angemeldet ? `Angemeldet als ${konto.email}` : "Nicht angemeldet. Dein Lernstand liegt nur auf diesem Gerät. Mit Konto ist er auf allen Geräten verfügbar, und für ein Abo brauchst du eins."}
            {konto?.campus?.length ? `, Campus: ${konto.campus.map((c) => c.name).join(", ")}` : ""}
          </p>
        </div>
        {konto && !konto.angemeldet && (
          <Link className="sekundaer" href="/anmelden?weiter=/einstellungen">
            Anmelden
          </Link>
        )}
      </section>
      {konto?.angemeldet && <Newsletter />}
      {konto?.passwortMoeglich && <PasswortFestlegen />}
      <section className="einstellung abo-box">
        <div>
          <strong>Dein Plan: {abo?.planName ?? "…"}</strong>
          {abo && (
            <ul className="nutzung">
              {(["auswertung", "eigen", "rep", "training", "ocr_seiten"] as const).filter((k) => abo.limits[k] > 0).map((k) => (
                <li key={k}>
                  <span>{{ auswertung: "Korrekturen", eigen: "Eigene Sachverhalte", rep: "Besprechungen", training: "Geführte Trainings", ocr_seiten: "Handschrift-Seiten" }[k]}</span>
                  <span className="balken">
                    <span style={{ width: `${Math.min(100, ((abo.nutzung[k] ?? 0) / abo.limits[k]) * 100)}%` }} />
                  </span>
                  <span className="anz">
                    {abo.nutzung[k] ?? 0} / {abo.limits[k]}
                  </span>
                </li>
              ))}
              {abo.deckel !== undefined && (
                <li>
                  <span>Nutzungsgrenze</span>
                  <span className="balken">
                    <span style={{ width: `${abo.deckel}%` }} />
                  </span>
                  <span className="anz">{abo.deckel} %</span>
                </li>
              )}
            </ul>
          )}
          {abo?.deckel !== undefined && <p className="hint">{abo.neustart && `Am ${tagText(abo.neustart)} startet alles neu.`} <Link href="/preise#nutzungsgrenze" className="textlink">Was ist die Nutzungsgrenze?</Link></p>}
          {abo?.periodeEnde && <p className="hint">Nächste Abrechnung bzw. Laufzeitende: {new Date(abo.periodeEnde).toLocaleDateString("de-DE")}</p>}
          {abo?.kunde && <p className="hint"><Link href="/kuendigen" className="textlink">Verträge hier kündigen</Link> oder <Link href="/widerruf" className="textlink">Vertrag widerrufen</Link></p>}
          {aboFehler && <p className="fehler">{aboFehler}</p>}
        </div>
        {abo?.kunde ? (
          <button className="sekundaer" onClick={portal}>Abo verwalten</button>
        ) : (
          <Link className="primaer" href="/preise">{abo && abo.plan === "free" ? `Upgrade ab ${PLAENE.plus.preisMonat?.toLocaleString("de-DE")} €` : "Preise"}</Link>
        )}
      </section>
      {abo && (abo.punkteKauf || !!abo.punkte) && <PunkteKauf punkte={abo.punkte ?? 0} kauf={!!abo.punkteKauf} />}
      <section className="einstellung">
        <div>
          <strong>Daten exportieren</strong>
          <p className="hint">Alle gespeicherten Daten als JSON-Datei herunterladen.</p>
        </div>
        <button className="sekundaer" onClick={exportieren}>
          Exportieren
        </button>
      </section>
      <section className="einstellung">
        <div>
          <strong>Alle Daten löschen</strong>
          <p className="hint">
            Entfernt Entwürfe, Fehlerprofil, Verlauf und laufende Trainings unwiderruflich{konto?.angemeldet ? ", auf allen Geräten und in deinem Konto" : ""}.
          </p>
        </div>
        <button
          className="sekundaer gefahr"
          onClick={() => {
            if (confirm(konto?.angemeldet ? "Wirklich alle Lerndaten löschen, auf allen Geräten und in deinem Konto?" : "Wirklich alle Daten in diesem Browser löschen?")) {
              loescheAlles();
              setGeloescht(true);
            }
          }}
        >
          {geloescht ? "Gelöscht" : "Löschen"}
        </button>
      </section>
      <section className="einstellung">
        <div>
          <strong>Hausarbeiten</strong>
          <p className="hint">
            Für laufende Hausarbeiten gibt der Trainer nur methodische Hinweise. Viele Fakultäten verbieten KI-generierte Inhalte; nicht
            offengelegte KI-Überarbeitung kann als Täuschung gewertet werden. Prüfe deine Eigenständigkeitserklärung.
          </p>
        </div>
      </section>
      <section className="einstellung">
        <div>
          <strong>Zugangsschlüssel für Plugin und weitere Geräte</strong>
          <p className="hint">
            Für das Claude-Plugin (MCP-Server <code>/api/mcp</code>) und um dein Abo auf anderen Geräten zu nutzen. Ab Plan Plus. Wird nur einmal angezeigt; gespeichert wird nur sein Hash.
          </p>
          {schluessel && (
            <div className="schluessel">
              <code>{schluessel}</code>
              <button
                className="textlink"
                onClick={() => {
                  navigator.clipboard?.writeText(schluessel).then(() => setKopiert(true)).catch(() => {});
                }}
              >
                {kopiert ? "Kopiert" : "Kopieren"}
              </button>
            </div>
          )}
        </div>
        <button className="sekundaer" onClick={schluesselErzeugen}>
          Schlüssel erzeugen
        </button>
      </section>
      <section className="einstellung">
        <div>
          <strong>Auf anderem Gerät weiterlernen</strong>
          <p className="hint">Zugangsschlüssel (gt_…) von deinem ersten Gerät eingeben. Dann gehört dieses Gerät zu deinem Konto inklusive Abo.</p>
          <div className="schluessel">
            <input value={geraetKey} onChange={(e) => setGeraetKey(e.target.value)} placeholder="gt_…" aria-label="Zugangsschlüssel" />
            <button className="sekundaer" onClick={geraetVerbinden} disabled={!geraetKey.startsWith("gt_")}>
              Verbinden
            </button>
          </div>
          {geraetStatus && <p className="hint">{geraetStatus}</p>}
        </div>
      </section>
    </>
  );
}

/** Einwilligung in den Newsletter geben oder widerrufen. */
function Newsletter() {
  const [aktiv, setAktiv] = useState<boolean | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState(false);
  useEffect(() => {
    fetch("/api/newsletter").then((r) => r.json()).then((d) => setAktiv(!!d.aktiv)).catch(() => setFehler(true));
  }, []);

  async function umschalten() {
    setLaedt(true);
    const r = await newsletterSetzen(!aktiv).catch(() => null);
    setFehler(!r?.ok);
    if (r?.ok) setAktiv(!aktiv);
    setLaedt(false);
  }

  return (
    <section className="einstellung">
      <div>
        <strong>Newsletter</strong>
        <p className="hint">{aktiv ? "Du bekommst den Newsletter. Abmelden kannst du dich hier oder über den Link in jeder Mail." : NEWSLETTER_TEXT}</p>
        {fehler && <p className="fehler">Das hat nicht geklappt. Bitte versuche es erneut.</p>}
      </div>
      <button className="sekundaer" onClick={umschalten} disabled={aktiv === null || laedt}>{aktiv ? "Abmelden" : "Newsletter bestellen"}</button>
    </section>
  );
}

/** Passwort für das angemeldete Konto festlegen oder ändern (auch Ziel des „Passwort vergessen“-Links). */
function PasswortFestlegen() {
  const [neu, setNeu] = useState(false);
  const [pw, setPw] = useState("");
  const [zeigen, setZeigen] = useState(false);
  const [status, setStatus] = useState<"bereit" | "speichert" | "ok">("bereit");
  const [meldung, setMeldung] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("passwort") !== "neu") return;
    setNeu(true);
    ref.current?.scrollIntoView({ block: "center" });
  }, []);

  async function speichern(e: React.FormEvent) {
    e.preventDefault();
    setStatus("speichert");
    setMeldung(null);
    const r = await fetch("/api/auth/passwort", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aktion: "setzen", passwort: pw }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setMeldung(d.fehler ?? "Speichern fehlgeschlagen.");
      setStatus("bereit");
      return;
    }
    setPw("");
    setStatus("ok");
  }

  return (
    <section ref={ref} className={`einstellung ${neu && status !== "ok" ? "hervor" : ""}`}>
      <div style={{ flex: 1 }}>
        <strong>Passwort</strong>
        <p className="hint">
          {status === "ok"
            ? "Gespeichert. Du kannst dich ab jetzt mit E-Mail und Passwort anmelden."
            : neu
              ? "Lege jetzt dein neues Passwort fest (mindestens 8 Zeichen)."
              : "Optional: Mit Passwort meldest du dich ohne Mail-Link an. Mindestens 8 Zeichen."}
        </p>
        {status !== "ok" && (
          <form className="passwort-zeile" onSubmit={speichern}>
            <label>
              Neues Passwort
              <span className="passwort-feld">
                <input type={zeigen ? "text" : "password"} required minLength={8} maxLength={72} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
                <button type="button" className="textlink" onClick={() => setZeigen(!zeigen)}>
                  {zeigen ? "Verbergen" : "Anzeigen"}
                </button>
              </span>
            </label>
            <button className="sekundaer" disabled={status === "speichert"}>
              {status === "speichert" ? "Speichert …" : "Passwort speichern"}
            </button>
          </form>
        )}
        {meldung && <p className="fehler">{meldung}</p>}
      </div>
    </section>
  );
}
