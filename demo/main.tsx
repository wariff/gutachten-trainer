import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import Shell from "@/app/Shell";
import Start from "@/app/Start";
import Bibliothek from "@/app/faelle/Bibliothek";
import Profil from "@/app/profil/Profil";
import Training from "@/app/fall/[id]/Training";
import Leitfaden from "@/app/leitfaden/page";
import Ueber from "@/app/ueber/page";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { usePathname } from "next/navigation";

const faelle = oeffentlicheFaelle();

// Demo: Korrektur wird simuliert, es wird nichts versendet.
const echt = window.fetch.bind(window);
window.fetch = async (url, init) => {
  if (String(url).includes("/api/korrektur")) {
    await new Promise((r) => setTimeout(r, 1400));
    const body = JSON.parse(String(init?.body ?? "{}"));
    const zeilen = String(body.loesung ?? "").split("\n").length;
    const z = (n: number) => Math.min(n, zeilen);
    return new Response(
      JSON.stringify({
        punkte: 8,
        votum: "Demo-Korrektur: Richtige Anspruchsgrundlage und sauberer Aufbau. Definitionen fehlen teilweise, einige Merkmale werden nur behauptet statt subsumiert.",
        staerken: ["Klarer Obersatz mit Anspruchsgrundlage", "Prüfungspunkte sauber getrennt"],
        randbemerkungen: [
          { zeile: 1, kategorie: "lob", kommentar: "Sauberer Obersatz." },
          { zeile: z(3), kategorie: "definition", kommentar: "Hier fehlt die Definition des Merkmals." },
          { zeile: z(4), kategorie: "urteilsstil", kommentar: "Ergebnis vorweggenommen – Konjunktiv verwenden." },
          { zeile: z(5), kategorie: "subsumtion", kommentar: "Nur behauptet. Welche Fakten tragen das?" },
        ],
        naechsterSchritt: "Formuliere vor jeder Subsumtion zuerst eine Definition.",
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  }
  return echt(url, init);
};

function Seite() {
  const pfad = usePathname();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pfad]);
  if (pfad.startsWith("/fall/")) {
    const id = pfad.slice(6);
    const i = faelle.findIndex((f) => f.id === id);
    return <Training key={id} fall={faelle[i] ?? null} vorher={faelle[i - 1] ?? null} nachher={i >= 0 ? faelle[i + 1] ?? null : null} />;
  }
  switch (pfad) {
    case "/faelle": return <Bibliothek faelle={faelle} />;
    case "/profil": return <Profil faelle={faelle} />;
    case "/leitfaden": return <Leitfaden />;
    case "/ueber": return <Ueber />;
    default: return <Start faelle={faelle} />;
  }
}

createRoot(document.getElementById("root")!).render(
  <Shell faelle={faelle}>
    <Seite />
  </Shell>
);
