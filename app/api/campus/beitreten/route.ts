import { NextResponse } from "next/server";
import { beitretenPerCode } from "@/lib/campus";
import { campusFehler } from "@/lib/campus-route";
import { nutzerId } from "@/lib/nutzer";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const rl = await pruefeRateLimit(`beitreten:${clientIp(req)}`, 20);
  if (!rl.ok) return NextResponse.json({ fehler: "Zu viele Versuche." }, { status: 429 });
  const { code } = (await req.json().catch(() => ({}))) as { code?: string };
  try {
    const r = await beitretenPerCode(await nutzerId(), String(code ?? ""));
    return NextResponse.json({ org: { id: r.org.id, name: r.org.name }, rolle: r.rolle });
  } catch (e) {
    return campusFehler(e);
  }
}
