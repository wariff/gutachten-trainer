import { NextResponse } from "next/server";
import { anmeldeMethoden } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await anmeldeMethoden(), { headers: { "Cache-Control": "public, max-age=300" } });
}
