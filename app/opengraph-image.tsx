import { ImageResponse } from "next/og";
import { NOTENSTUFEN } from "@/lib/noten";

/** Vorschaubild für geteilte Links (WhatsApp, LinkedIn, X …), gilt für alle Seiten ohne eigenes Bild. */
export const alt = "Gutachten-Trainer: Gutachtenstil üben mit KI-Korrektur";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TINTE = "#4f46e5";

/** Titel auf Papier, darunter die Notenskala mit gefüllter Spanne: dasselbe Zeichen wie in der Auswertung. */
export function Karte({ zeile, titel, unten }: { zeile: string; titel: string; unten: string }) {
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        padding: "68px 80px 60px", background: "#fbfbfd", color: "#1e2130",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="60" height="60" viewBox="0 0 64 64" aria-hidden>
          <rect width="64" height="64" rx="15" fill={TINTE} />
          <path d="M42.6 20.4A16 16 0 1 0 47 32" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <path d="M39 34V54" stroke={TINTE} strokeWidth="10" />
          <path d="M30 32H48.5M39 32V52" fill="none" stroke="#cfcdfa" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{ display: "flex", fontSize: 36 }}>Gutachten-Trainer</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: titel.length > 60 ? 58 : 68, lineHeight: 1.12, letterSpacing: -1.5 }}>{titel}</div>
        <div style={{ fontSize: 30, color: "#474c61" }}>{zeile}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", gap: 14 }}>
          {[...NOTENSTUFEN].reverse().map((n) => (
            <div key={n.label} style={{ display: "flex", gap: 4 }}>
              {Array.from({ length: n.max - n.min + 1 }, (_, i) => n.min + i).map((p) => (
                <div key={p} style={{ width: 46, height: 10, borderRadius: 3, background: p >= 9 && p <= 11 ? TINTE : "#e2e2ec" }} />
              ))}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 26, color: "#666b80" }}>{unten}</div>
      </div>
    </div>
  );
}

export default function Bild() {
  return new ImageResponse(
    <Karte titel="Klausuren schreiben und Zeile für Zeile korrigiert bekommen" zeile="Übungsfälle im Gutachtenstil, vom Einstieg bis zum Examen" unten="gutachten-trainer.de" />,
    size,
  );
}
