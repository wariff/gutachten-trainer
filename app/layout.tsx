import type { Metadata, Viewport } from "next";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { SEITE_URL } from "@/lib/seite";
import Shell from "./Shell";
import GlasBrechung from "./GlasBrechung";
import GlasLicht from "./GlasLicht";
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <Zaehler />
        <GlasLicht />
        <GlasBrechung />
        <Shell faelle={oeffentlicheFaelle()}>{children}</Shell>
      </body>
    </html>
  );
}
