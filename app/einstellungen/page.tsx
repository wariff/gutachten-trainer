import type { Metadata } from "next";
import Einstellungen from "./Einstellungen";

export const metadata: Metadata = { title: "Einstellungen · Gutachten-Trainer" };

export default function Page() {
  return <Einstellungen />;
}
