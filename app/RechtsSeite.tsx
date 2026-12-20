import { istEntwurf } from "@/lib/betreiber";

export default function RechtsSeite({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <article className="rechtstext">
      <header className="seitenkopf">
        <div className="eyebrow">Rechtliches</div>
        <h1>{titel}</h1>
      </header>
      {istEntwurf() && (
        <p className="hinweis">Entwurf: Platzhalter in [eckigen Klammern] sind noch auszufüllen; der Text sollte vor dem Verkaufsstart anwaltlich geprüft werden.</p>
      )}
      {children}
    </article>
  );
}
