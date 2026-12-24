import type { Metadata } from "next";
import WartelisteLink from "../WartelisteLink";

export const metadata: Metadata = { title: "Warteliste abmelden · Gutachten-Trainer", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return <WartelisteLink art="abmelden" token={typeof t === "string" ? t : ""} />;
}
