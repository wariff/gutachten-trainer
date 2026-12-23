/** Strukturierte Daten (schema.org) für Suchmaschinen. */
export default function JsonLd({ daten }: { daten: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(daten).replace(/</g, "\\u003c") }} />;
}
