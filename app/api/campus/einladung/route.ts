import { NextResponse } from "next/server";
import { einladungErstellen } from "@/lib/campus";
import { campusFehler } from "@/lib/campus-route";
import { nutzerId } from "@/lib/nutzer";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { orgId?: string; rolle?: string; maxNutzungen?: number; tage?: number | null };
  try {
    const rolle = b.rolle === "lehrende" ? "lehrende" : "studierende";
    const e = await einladungErstellen(await nutzerId(), String(b.orgId ?? ""), rolle, Number(b.maxNutzungen ?? 500), b.tage ? Number(b.tage) : null);
    return NextResponse.json(e);
  } catch (e) {
    return campusFehler(e);
  }
}
