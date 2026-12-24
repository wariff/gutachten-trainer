import { istEntwurf } from "@/lib/betreiber";

export default function RechtsSeite({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <article className="rechtstext">
      <header className="seitenkopf">
        <h1>{titel}</h1>
      </header>
      {istEntwurf() && (
        <p className="hinweis">Entwurf: Platzhalter in [eckigen Klammern] werden noch ausgefüllt.</p>
      )}
      {children}
    </article>
  );
}
