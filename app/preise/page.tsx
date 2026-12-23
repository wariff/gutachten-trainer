import type { Metadata } from "next";
import Preise from "./Preise";

export const metadata: Metadata = { title: "Preise · Gutachten-Trainer" };

export default function Page() {
  return <Preise />;
}
