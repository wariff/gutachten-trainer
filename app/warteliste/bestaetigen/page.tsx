import type { Metadata } from "next";
import WartelisteLink from "../WartelisteLink";

export const metadata: Metadata = { title: "Platz bestätigen · Gutachten-Trainer", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return <WartelisteLink art="bestaetigen" token={typeof t === "string" ? t : ""} />;
}
