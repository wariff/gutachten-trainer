import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { findeFall } from "@/lib/faelle";
import { KORREKTUR_TOOL, Korrektur, nummeriere, systemPrompt } from "@/lib/korrektur";
import { clientIp, pruefeRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_ZEICHEN = 20000;

type Body = {
  fallId?: string;
  eigenerSachverhalt?: string;
  eigeneFallfrage?: string;
  loesung?: string;
};

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ fehler: "ANTHROPIC_API_KEY ist nicht gesetzt." }, { status: 500 });
  }

  const rl = await pruefeRateLimit(clientIp(req));
  if (!rl.ok) {
    const min = Math.ceil(rl.resetSek / 60);
    return NextResponse.json(
      { fehler: `Limit erreicht. Neue Korrekturen in ca. ${min} Min. möglich.` },
      { status: 429, headers: { "Retry-After": String(rl.resetSek) } }
    );
  }

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ fehler: "Ungültige Anfrage." }, { status: 400 });
  }

  const loesung = (body.loesung ?? "").trim();
  if (loesung.length < 100) {
    return NextResponse.json({ fehler: "Die Lösung ist zu kurz (mind. 100 Zeichen)." }, { status: 400 });
  }
  if (loesung.length > MAX_ZEICHEN) {
    return NextResponse.json({ fehler: `Die Lösung ist zu lang (max. ${MAX_ZEICHEN} Zeichen).` }, { status: 400 });
  }

  const fall = body.fallId ? findeFall(body.fallId) : undefined;
  const sachverhalt = fall?.sachverhalt ?? (body.eigenerSachverhalt ?? "").trim();
  const fallfrage = fall?.fallfrage ?? (body.eigeneFallfrage ?? "").trim();
  if (!sachverhalt || !fallfrage) {
    return NextResponse.json({ fehler: "Sachverhalt und Fallfrage fehlen." }, { status: 400 });
  }
  if (sachverhalt.length > 8000 || fallfrage.length > 1000) {
    return NextResponse.json({ fehler: "Sachverhalt oder Fallfrage zu lang." }, { status: 400 });
  }

  const client = new Anthropic();
  try {
    const res = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 4000,
      // System-Prompt pro Fall stabil → Prompt-Caching spart Kosten bei wiederholten Versuchen.
      system: [{ type: "text", text: systemPrompt(fall?.loesungsskizze ?? null), cache_control: { type: "ephemeral" } }],
      tools: [KORREKTUR_TOOL],
      tool_choice: { type: "tool", name: KORREKTUR_TOOL.name },
      messages: [
        {
          role: "user",
          content: `<sachverhalt>\n${sachverhalt}\n</sachverhalt>\n\n<fallfrage>\n${fallfrage}\n</fallfrage>\n\n<studentische_loesung zeilennummeriert="true">\n${nummeriere(loesung)}\n</studentische_loesung>`,
        },
      ],
    });

    const toolUse = res.content.find((b) => b.type === "tool_use");
    if (!toolUse || toolUse.type !== "tool_use") {
      return NextResponse.json({ fehler: "Keine Korrektur erhalten." }, { status: 502 });
    }
    const k = toolUse.input as Korrektur;
    k.punkte = Math.max(0, Math.min(18, Math.round(k.punkte)));
    k.randbemerkungen = (k.randbemerkungen ?? []).filter((r) => Number.isInteger(r.zeile) && r.zeile >= 1);
    return NextResponse.json(k, { headers: { "X-RateLimit-Remaining": String(rl.verbleibend) } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ fehler: "Korrektur fehlgeschlagen. Bitte später erneut versuchen." }, { status: 502 });
  }
}
