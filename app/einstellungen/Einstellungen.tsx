"use client";

import { useState } from "react";
import { exportiereAlles, loescheAlles } from "@/lib/speicher";

export default function Einstellungen() {
  const [geloescht, setGeloescht] = useState(false);
  const [schluessel, setSchluessel] = useState<string | null>(null);
  const [kopiert, setKopiert] = useState(false);

  async function schluesselErzeugen() {
    if (schluessel === null && !confirm("Neuen Schlüssel erzeugen? Ein bisheriger Schlüssel wird ungültig.")) return;
    const r = await fetch("/api/schluessel", { method: "POST" });
    const d = await r.json();
    if (r.ok) setSchluessel(d.schluessel);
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
          <strong>Claude-Plugin verbinden</strong>
          <p className="hint">
            Erzeugt einen API-Schlüssel für den MCP-Server <code>/api/mcp</code>. Der Schlüssel wird nur einmal angezeigt; gespeichert wird nur sein Hash.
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
          <strong>Abo</strong>
          <p className="hint">Konto und Bezahlung folgen in Kürze. Bis dahin ist der Trainer kostenlos mit Nutzungslimit.</p>
        </div>
      </section>
    </>
  );
}
