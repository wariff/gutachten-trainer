/** Sachverhalt in Absätzen (jede Zeile des Textes ist ein Absatz). */
export default function Sachverhalt({ text, klein = false }: { text: string; klein?: boolean }) {
  return (
    <div className={`sv-text ${klein ? "klein" : ""}`}>
      {text
        .split("\n")
        .filter((z) => z.trim())
        .map((z, i) => (
          <p key={i}>{z}</p>
        ))}
    </div>
  );
}
