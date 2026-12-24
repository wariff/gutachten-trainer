import type { Metadata, Viewport } from "next";
import { fallKarten } from "@/lib/faelle";
import { phase } from "@/lib/start";
import { vorschau } from "@/lib/vorschau-faelle";
import { KONTO_HINWEIS, SEITE_URL } from "@/lib/seite";
import Shell from "./Shell";
import GlasBrechung from "./GlasBrechung";
import GlasLicht from "./GlasLicht";
import { StartPhase } from "./StartPhase";
import Zaehler from "./Zaehler";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SEITE_URL),
  title: "Gutachtenstil üben mit KI-Korrektur · Gutachten-Trainer",
  description: "Jura-Klausuren im Gutachtenstil üben: Fälle lösen, eigene Klausuren hochladen und eine zeilengenaue KI-Korrektur mit Punkteschätzung und Hinweisen erhalten.",
  openGraph: { siteName: "Gutachten-Trainer", locale: "de_DE", type: "website" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Gutachten", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

const KONTO_SKRIPT = `try{if(localStorage.getItem("${KONTO_HINWEIS}"))document.documentElement.classList.add("hat-konto")}catch(e){}`;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fbfbfd",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body>
        {/* Vor dem ersten Bild: Wer zuletzt angemeldet war, bekommt die Klasse „hat-konto“ (blendet Gäste-Inhalte aus). */}
        <script dangerouslySetInnerHTML={{ __html: KONTO_SKRIPT }} />
        <Zaehler />
        <GlasLicht />
        <GlasBrechung />
        <StartPhase gebaut={phase()}><Shell alleFaelle={fallKarten()} vorschauIds={vorschau(fallKarten()).map((f) => f.id)}>{children}</Shell></StartPhase>
      </body>
    </html>
  );
}
