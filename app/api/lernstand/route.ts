import { NextResponse } from "next/server";
import { lernstand } from "@/lib/agenten/orchestrator";
import { fehlerAntwort } from "@/lib/llm/route-helfer";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await lernstand(await nutzerId()));
  } catch (e) {
    return fehlerAntwort(e);
  }
}
