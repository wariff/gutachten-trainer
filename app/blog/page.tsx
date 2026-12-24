import type { Metadata } from "next";
import Link from "next/link";
import { artikelListe, datumDE, lesezeit } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog: Gutachtenstil, Prüfungsschemata & Klausurtipps · Gutachten-Trainer",
  description: "Prüfungsschemata, Gutachtenstil und Klausurtipps für Jurastudium und Staatsexamen – mit passenden Übungsfällen.",
  alternates: { canonical: "/blog" },
  openGraph: { title: "Blog: Gutachtenstil, Prüfungsschemata & Klausurtipps", description: "Prüfungsschemata, Gutachtenstil und Klausurtipps für Jurastudium und Staatsexamen – mit passenden Übungsfällen.", url: "/blog", siteName: "Gutachten-Trainer", locale: "de_DE", type: "website" },
};

export default function Blog() {
  const liste = artikelListe();
  return (
    <>
      <header className="seitenkopf">
        <h1>Blog: Schemata, Stil und Klausurtipps</h1>
        <p className="lead">Kompakt erklärt für Studium und Examen. Zu jedem Thema gibt es einen passenden Fall zum Üben.</p>
      </header>
      <ul className="blog-liste">
        {liste.map((a) => (
          <li key={a.slug}>
            <Link href={`/blog/${a.slug}`} className="blog-karte">
              <div className="meta">
                <span>{a.rechtsgebiet}</span>
                <span>{datumDE(a.datum)}</span>
                <span>{lesezeit(a.inhalt)} Min.</span>
              </div>
              <h2>{a.titel}</h2>
              <p>{a.beschreibung}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
