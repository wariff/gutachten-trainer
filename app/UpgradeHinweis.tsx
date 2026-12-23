import Link from "next/link";

/** Fehlertext mit Link zur Preisseite, wenn ein Limit erreicht oder eine Funktion nicht im Plan ist. */
export default function UpgradeHinweis({ text }: { text: string }) {
  const upgrade = /Plan|Kontingent|Abo|ab dem Plan/i.test(text);
  return (
    <p className="fehler" role="alert">
      {text}
      {upgrade && (
        <>
          {" "}
          <Link href="/preise" className="textlink">
            Pläne ansehen →
          </Link>
        </>
      )}
    </p>
  );
}
