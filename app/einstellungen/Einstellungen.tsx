"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PLAENE, type Plan } from "@/lib/plaene";
import { exportiereAlles, loescheAlles } from "@/lib/speicher";

export default function Einstellungen() {
  const [geloescht, setGeloescht] = useState(false);
  const [schluessel, setSchluessel] = useState<string | null>(null);
  const [abo, setAbo] = useState<{ plan: Plan; planName: string; limits: Record<string, number>; nutzung: Record<string, number>; periodeEnde: string | null; kunde: boolean } | null>(null);
  const [aboFehler, setAboFehler] = useState<string | null>(null);
  const [geraetKey, setGeraetKey] = useState("");
  const [geraetStatus, setGeraetStatus] = useState<string | null>(null);
  const [konto, setKonto] = useState<{ angemeldet: boolean; email: string | null; campus: { name: string; rolle: string }[] } | null>(null);
  const erfolg = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("abo") === "erfolg";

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
    setGeraetStatus(r.ok ? "Verbunden – Seite wird neu geladen …" : d.fehler);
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
        <div className="eyebrow">Einstellungen</div>
        <h1>Deine Daten</h1>
        <p className="lead">Entwürfe, Fehlerprofil und Trainings liegen derzeit nur in diesem Browser.</p>
      </header>

      {erfolg && <p className="hinweis">Danke! Dein Abo ist aktiv. Erzeuge unten einen Zugangsschlüssel und bewahre ihn auf – damit kannst du dein Abo auf anderen Geräten nutzen.</p>}
      <section className="einstellung">
        <div>
          <strong>Konto</strong>
          <p className="hint">
            {konto?.angemeldet ? `Angemeldet als ${konto.email}` : "Nicht angemeldet – Lernstand liegt nur auf diesem Gerät. Für ein Abo ist ein Konto nötig."}
            {konto?.campus?.length ? ` · Campus: ${konto.campus.map((c) => c.name).join(", ")}` : ""}
          </p>
        </div>
        {konto && !konto.angemeldet && (
          <Link className="sekundaer" href="/anmelden?weiter=/einstellungen">
            Anmelden
          </Link>
        )}
      </section>
      <section className="einstellung abo-box">
        <div>
          <strong>Dein Plan: {abo?.planName ?? "…"}</strong>
          {abo && (
            <ul className="nutzung">
              {(["auswertung", "training", "ocr_seiten"] as const).filter((k) => abo.limits[k] > 0).map((k) => (
                <li key={k}>
                  <span>{k === "auswertung" ? "Auswertungen" : k === "training" ? "Geführte Trainings" : "Handschrift-Seiten"}</span>
                  <span className="balken">
                    <span style={{ width: `${Math.min(100, ((abo.nutzung[k] ?? 0) / abo.limits[k]) * 100)}%` }} />
                  </span>
                  <span className="anz">
                    {abo.nutzung[k] ?? 0}/{abo.limits[k]}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {abo?.periodeEnde && <p className="hint">Nächste Abrechnung bzw. Laufzeitende: {new Date(abo.periodeEnde).toLocaleDateString("de-DE")}</p>}
          {aboFehler && <p className="fehler">{aboFehler}</p>}
        </div>
        {abo?.kunde ? (
          <button className="sekundaer" onClick={portal}>Abo verwalten</button>
        ) : (
          <Link className="primaer" href="/preise">{abo && abo.plan === "free" ? `Upgrade ab ${PLAENE.plus.preisMonat?.toLocaleString("de-DE")} €` : "Preise"}</Link>
        )}
      </section>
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
          <p className="hint">Entfernt Entwürfe, Fehlerprofil, Verlauf und laufende Trainings unwiderruflich.</p>
        </div>
        <button
          className="sekundaer gefahr"
          onClick={() => {
            if (confirm("Wirklich alle Daten in diesem Browser löschen?")) {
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
          <strong>Zugangsschlüssel (Plugin & weitere Geräte)</strong>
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
          <p className="hint">Zugangsschlüssel (gt_…) von deinem ersten Gerät eingeben – dann gehört dieses Gerät zu deinem Konto inklusive Abo.</p>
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
