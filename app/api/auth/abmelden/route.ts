import { NextResponse } from "next/server";
import { abmelden } from "@/lib/sitzung";

export const runtime = "nodejs";

export async function POST() {
  await abmelden();
  return NextResponse.json({ ok: true });
}
