import { FAELLE } from "@/lib/faelle";
import Trainer, { OeffentlicherFall } from "./Trainer";

export default function Page() {
  // Lösungsskizzen bleiben auf dem Server.
  const faelle: OeffentlicherFall[] = FAELLE.map(({ loesungsskizze: _, ...f }) => f);
  return <Trainer faelle={faelle} />;
}
