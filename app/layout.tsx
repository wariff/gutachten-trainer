import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gutachten-Trainer",
  description: "KI-Korrektur für den juristischen Gutachtenstil",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <head>
        <meta name="theme-color" content="#ffffff" />
      </head>
      <body>{children}</body>
    </html>
  );
}
