import { oeffentlicheFaelle } from "@/lib/faelle";
import Start from "./Start";

export default function Page() {
  return <Start faelle={oeffentlicheFaelle()} />;
}
