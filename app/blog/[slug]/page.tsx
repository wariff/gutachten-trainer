import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { artikel, artikelListe, datumDE, html, lesezeit } from "@/lib/blog";
import { oeffentlicheFaelle } from "@/lib/faelle";
import { SEITE_URL } from "@/lib/seite";

export const dynamicParams = false;

export function generateStaticParams() {
  return artikelListe().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = artikel((await params).slug);
  if (!a) return {};
  return {
    title: `${a.titel} · Gutachten-Trainer`,
    description: a.beschreibung,
    keywords: a.schlagworte,
    alternates: { canonical: `/blog/${a.slug}` },
    openGraph: {
      type: "article", title: a.titel, description: a.beschreibung, publishedTime: a.datum, modifiedTime: a.aktualisiert,
      section: a.rechtsgebiet, tags: a.schlagworte, url: `${SEITE_URL}/blog/${a.slug}`, siteName: "Gutachten-Trainer", locale: "de_DE",
    },
    twitter: { card: "summary_large_image", title: a.titel, description: a.beschreibung },
  };
}

export default async function ArtikelSeite({ params }: { params: Promise<{ slug: string }> }) {
  const a = artikel((await params).slug);
  if (!a) notFound();
  const fall = a.fall ? oeffentlicheFaelle().find((f) => f.id === a.fall) : null;
  const weitere = artikelListe().filter((x) => x.slug !== a.slug).slice(0, 3);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.titel,
    description: a.beschreibung,
    datePublished: a.datum,
    dateModified: a.aktualisiert,
    image: `${SEITE_URL}/blog/${a.slug}/opengraph-image`,
    author: { "@type": "Organization", name: "Redaktion Gutachten-Trainer", url: `${SEITE_URL}/ueber` },
    articleSection: a.rechtsgebiet,
    wordCount: a.inhalt.split(/\s+/).length,
    inLanguage: "de-DE",
    keywords: a.schlagworte.join(", "),
    mainEntityOfPage: `${SEITE_URL}/blog/${a.slug}`,
    publisher: { "@type": "Organization", name: "Gutachten-Trainer", url: SEITE_URL, logo: { "@type": "ImageObject", url: `${SEITE_URL}/app-icons/icon-512.png` } },
  };
  const krumen = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Start", item: SEITE_URL },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SEITE_URL}/blog` },
      { "@type": "ListItem", position: 3, name: a.titel, item: `${SEITE_URL}/blog/${a.slug}` },
    ],
  };
  return (
    <article className="artikel">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([ld, krumen]).replace(/</g, "\\u003c") }} />
      <Link href="/blog" className="textlink">← Alle Artikel</Link>
      <header className="seitenkopf artikel-kopf">
        <div className="eyebrow">{a.rechtsgebiet}</div>
        <h1>{a.titel}</h1>
        <p className="lead">{a.beschreibung}</p>
        <div className="blog-meta">{datumDE(a.datum)} · {lesezeit(a.inhalt)} Min. Lesezeit</div>
      </header>
      <div className="prosa" dangerouslySetInnerHTML={{ __html: html(a.inhalt) }} />
      {fall && (
        <aside className="artikel-cta">
          <div className="eyebrow">Jetzt üben</div>
          <h2>{fall.titel}</h2>
          <p>Wende das Gelernte direkt an: Schreib die Lösung im Gutachtenstil und lass sie von der KI auswerten.</p>
          <Link href={`/training/${fall.id}`} className="primaer">Fall starten →</Link>
        </aside>
      )}
      <p className="artikel-hinweis">
        Redaktioneller Lernbeitrag, Stand {datumDE(a.datum)}. Ersetzt kein Lehrbuch; maßgeblich sind Gesetz, Rechtsprechung und die Vorgaben deines Lehrstuhls.
      </p>
      {weitere.length > 0 && (
        <nav className="artikel-weitere" aria-label="Weitere Artikel">
          <div className="eyebrow">Weiterlesen</div>
          <ul>
            {weitere.map((w) => (
              <li key={w.slug}><Link href={`/blog/${w.slug}`} className="textlink">{w.titel}</Link></li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
}
