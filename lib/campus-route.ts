import { NextResponse } from "next/server";
import { CampusFehler } from "./campus";

export function campusFehler(e: unknown) {
  if (e instanceof CampusFehler) return NextResponse.json({ fehler: e.message, login: e.status === 401 }, { status: e.status });
  console.error(e);
  return NextResponse.json({ fehler: "Anfrage fehlgeschlagen." }, { status: 500 });
}
