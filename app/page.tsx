import { FAELLE } from "@/lib/faelle";
import Trainer, { OeffentlicherFall } from "./Trainer";

export default function Page() {
  // Lösungsskizzen bleiben auf dem Server.
  const faelle: OeffentlicherFall[] = FAELLE.map(({ loesungsskizze: _, ...f }) => f);
  return (
    <main>
      <header>
        <h1>Gutachten-Trainer</h1>
        <p className="sub">
          Schreib deine Lösung selbst – die KI korrigiert wie ein Korrektor: Randbemerkungen, Punkte, Fehlerprofil.
        </p>
      </header>
      <Trainer faelle={faelle} />
      <footer>
        Lernwerkzeug, keine Rechtsberatung. Punktzahlen sind Schätzungen. Nicht für Prüfungsleistungen verwenden.
      </footer>
    </main>
  );
}
