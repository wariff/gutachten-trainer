import Link from "next/link";
import type { RefObject } from "react";

/** Zustimmung und Pflichtlinks vor jedem Kauf. Den genauen Wortlaut bestätigt auch die Vertragsmail. */
export default function Kaufhinweis({ text, an, setAn, feld, fehlt }: { text: string; an: boolean; setAn: (v: boolean) => void; feld?: RefObject<HTMLInputElement | null>; fehlt: boolean }) {
  return (
    <div className="kaufhinweis">
      <label className="check">
        <input ref={feld} type="checkbox" checked={an} aria-invalid={fehlt} onChange={(e) => setAn(e.target.checked)} />
        <span>{text}</span>
      </label>
      {fehlt && <p className="fehler" role="alert">Bitte setze zuerst diesen Haken.</p>}
      <p className="hint">
        Es gelten die <Link href="/agb" target="_blank" className="textlink">AGB</Link> und die <Link href="/widerruf" target="_blank" className="textlink">Widerrufsbelehrung</Link>.
      </p>
    </div>
  );
}
