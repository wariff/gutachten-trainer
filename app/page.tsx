import type { Metadata } from "next";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { PLAENE } from "@/lib/plaene";
import { SEITE_URL, seiteMeta } from "@/lib/seite";
import JsonLd from "./JsonLd";
import Start from "./Start";

export const metadata: Metadata = seiteMeta(
  "Gutachtenstil üben mit KI-Korrektur · Gutachten-Trainer",
  "Jura-Klausuren im Gutachtenstil üben: Fälle lösen, eigene Klausuren hochladen und eine zeilengenaue KI-Korrektur mit Punkteschätzung und Hinweisen erhalten.",
  "/"
);

const LD = [
  { "@context": "https://schema.org", "@type": "Organization", name: "Gutachten-Trainer", url: SEITE_URL, logo: `${SEITE_URL}/app-icons/icon-512.png` },
  { "@context": "https://schema.org", "@type": "WebSite", name: "Gutachten-Trainer", url: SEITE_URL, inLanguage: "de-DE" },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Gutachten-Trainer",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web, iOS, Android",
    url: SEITE_URL,
    inLanguage: "de-DE",
    offers: (["free", "plus", "examen"] as const).map((p) => ({
      "@type": "Offer",
      name: PLAENE[p].name,
      price: (PLAENE[p].preisMonat ?? 0).toFixed(2),
      priceCurrency: "EUR",
    })),
  },
];

export default function Page() {
  return (
    <>
      <JsonLd daten={LD} />
      <Start faelle={oeffentlicheFaelle()} />
    </>
  );
}
