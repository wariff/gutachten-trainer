import type { Metadata, Viewport } from "next";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { SEITE_URL } from "@/lib/seite";
import Shell from "./Shell";
import Zaehler from "./Zaehler";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SEITE_URL),
  title: "Gutachten-Trainer",
  description: "KI-Korrektur für den juristischen Gutachtenstil",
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
        <Shell faelle={oeffentlicheFaelle()}>{children}</Shell>
      </body>
    </html>
  );
}
