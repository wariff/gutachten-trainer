import { NextResponse } from "next/server";
import { effektiverPlan } from "@/lib/campus";
import { store } from "@/lib/db";
import { aktuelleNutzerId } from "@/lib/sitzung";
import { loginPflicht } from "@/lib/kontingent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const id = await aktuelleNutzerId();
  if (!id) return NextResponse.json({ angemeldet: false, email: null, plan: "free", campus: [], passwortMoeglich: false, loginPflicht: loginPflicht() });
  const s = store();
  const [konto, plan, ms] = await Promise.all([s.konto(id), effektiverPlan(id), s.mitgliedschaften(id)]);
  const campus = await Promise.all(ms.map(async (m) => ({ orgId: m.orgId, name: (await s.org(m.orgId))?.name ?? "", rolle: m.rolle })));
  return NextResponse.json({ angemeldet: !!konto.email, email: konto.email, plan, campus, passwortMoeglich: !!konto.authId, loginPflicht: loginPflicht() });
}
