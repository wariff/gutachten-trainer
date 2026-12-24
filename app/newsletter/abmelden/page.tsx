import type { Metadata } from "next";
import Abmelden from "./Abmelden";

export const metadata: Metadata = { title: "Newsletter abmelden · Gutachten-Trainer", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t } = await searchParams;
  return <Abmelden token={typeof t === "string" ? t : ""} />;
}
