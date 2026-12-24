import { ImageResponse } from "next/og";

/** Vorschaubild für geteilte Links (WhatsApp, LinkedIn, X …) – gilt für alle Seiten ohne eigenes Bild. */
export const alt = "Gutachten-Trainer – Gutachtenstil üben mit KI-Korrektur";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function Karte({ eyebrow, titel, unten }: { eyebrow: string; titel: string; unten: string }) {
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        padding: "72px 80px", background: "linear-gradient(135deg, #f8fafc 0%, #eef2f8 55%, #dce4f0 100%)", color: "#1f2937",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 64, height: 64, borderRadius: 16, background: "#4a6fa5", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700 }}>G</div>
        <div style={{ display: "flex", fontSize: 38, fontWeight: 600 }}>
          Gutachten<span style={{ color: "#4a6fa5", fontWeight: 400 }}>trainer</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 28, letterSpacing: 3, textTransform: "uppercase", color: "#4a6fa5", fontWeight: 600 }}>{eyebrow}</div>
        <div style={{ fontSize: titel.length > 60 ? 58 : 68, lineHeight: 1.12, fontWeight: 600, letterSpacing: -1.5 }}>{titel}</div>
      </div>
      <div style={{ fontSize: 28, color: "#4b5563" }}>{unten}</div>
    </div>
  );
}

export default function Bild() {
  return new ImageResponse(
    <Karte eyebrow="Gutachtenstil üben mit KI" titel="Trainer statt Korrektor: Klausuren beim nächsten Mal selbst richtig schreiben." unten="gutachten-trainer.de · kostenlos starten" />,
    size,
  );
}
