import { NextResponse } from "next/server";
import { campusUebersicht } from "@/lib/campus";
import { campusFehler } from "@/lib/campus-route";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ kurse: await campusUebersicht(await nutzerId()) });
  } catch (e) {
    return campusFehler(e);
  }
}
