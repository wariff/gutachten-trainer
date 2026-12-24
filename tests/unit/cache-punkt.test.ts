import { describe, expect, it } from "vitest";
import { mitCachePunkt } from "@/lib/agenten/laufen";

describe("mitCachePunkt", () => {
  it("setzt genau einen Cache-Punkt am letzten Block und lässt das Original unverändert", () => {
    const orig = [
      { role: "user" as const, content: "Sachverhalt" },
      {
        role: "assistant" as const,
        content: [{ type: "text" as const, text: "a" }],
      },
      {
        role: "user" as const,
        content: [
          { type: "tool_result" as const, tool_use_id: "t1", content: "x" },
          { type: "tool_result" as const, tool_use_id: "t2", content: "y" },
        ],
      },
    ];
    const kopie = JSON.stringify(orig);
    const m = mitCachePunkt(orig);
    expect(JSON.stringify(orig)).toBe(kopie);
    const punkte = JSON.stringify(m).match(/cache_control/g) ?? [];
    expect(punkte.length).toBe(1);
    const letzte = m[2].content as { cache_control?: unknown }[];
    expect(letzte[1].cache_control).toEqual({ type: "ephemeral" });
  });
  it("wandelt Text-Inhalt in einen Block mit Cache-Punkt", () => {
    const m = mitCachePunkt([{ role: "user", content: "Hallo" }]);
    expect(m[0].content).toEqual([
      { type: "text", text: "Hallo", cache_control: { type: "ephemeral" } },
    ]);
  });
});
