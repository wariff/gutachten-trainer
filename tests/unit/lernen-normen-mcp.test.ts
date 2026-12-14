import { beforeEach, describe, expect, it } from "vitest";
import { aktualisiere, empfehleFall, START_BEHERRSCHUNG } from "@/lib/lernermodell";
import { inhaltZuText, parseGesetzXml } from "@/lib/normen/parser";
import { zerlegeNorm } from "@/lib/agenten/werkzeuge";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";
import { verarbeite, WERKZEUGE } from "@/lib/mcp/server";
import type { FallDB, LernerKonzept } from "@/lib/db/typen";

describe("Lernermodell", () => {
  it("fällt bei Fehlern je nach Schwere, steigt bei richtiger Anwendung", () => {
    const r = aktualisiere([], ["a", "b", "c"], [{ konzept: "a", schwere: "gravierend" }, { konzept: "b", schwere: "gering" }], ["c"]);
    const b = Object.fromEntries(r.map((k) => [k.conceptId, k.beherrschung]));
    expect(b.a).toBeLessThan(b.b);
    expect(b.b).toBeLessThan(START_BEHERRSCHUNG);
    expect(b.c).toBeGreaterThan(START_BEHERRSCHUNG);
    expect(r.find((k) => k.conceptId === "a")!.fehleranzahl).toBe(1);
  });
  it("bleibt in [0, 1] und nähert sich 1", () => {
    let k: LernerKonzept[] = [{ conceptId: "x", beherrschung: 0.95, letztePruefung: null, fehleranzahl: 0, notiz: null }];
    for (let i = 0; i < 20; i++) k = aktualisiere(k, ["x"], [], ["x"]);
    expect(k[0].beherrschung).toBeLessThanOrEqual(1);
    expect(k[0].beherrschung).toBeGreaterThan(0.99);
  });
  it("empfiehlt den Fall mit den schwächsten Konzepten", () => {
    const f = (id: string, konzepte: string[]) => ({ id, konzepte }) as FallDB;
    const e = empfehleFall([f("gut", ["a"]), f("schwach", ["b"]), f("leer", [])], [
      { conceptId: "a", beherrschung: 0.9, letztePruefung: null, fehleranzahl: 0, notiz: null },
      { conceptId: "b", beherrschung: 0.1, letztePruefung: null, fehleranzahl: 3, notiz: null },
    ]);
    expect(e?.id).toBe("schwach");
  });
});

describe("Normen", () => {
  // Fixture im Aufbau der amtlichen XML-Fassung (Platzhaltertext, kein Gesetzeswortlaut).
  const XML = `<?xml version="1.0"?><dokumente>
  <norm><metadaten><jurabk>BGB</jurabk><standangabe><standkommentar>Stand: Fixture</standkommentar></standangabe></metadaten></norm>
  <norm><metadaten><jurabk>BGB</jurabk><enbez>§ 433</enbez><titel format="parat">Titel A</titel></metadaten><textdaten><text format="XML"><Content><P>(1) Satz eins &amp; zwei.</P><P>(2) Satz drei:<DL><DT>1.</DT><DD><LA>Punkt eins,</LA></DD></DL></P></Content></text></textdaten></norm>
  <norm><metadaten><jurabk>GG</jurabk><enbez>Art 8</enbez></metadaten><textdaten><text><Content><P>(1) Text.</P></Content></text></textdaten></norm>
  <norm><metadaten><jurabk>BGB</jurabk><enbez>§ 9</enbez></metadaten><textdaten><text><Content><P>(weggefallen)</P></Content></text></textdaten></norm>
  </dokumente>`;
  it("parst Paragraphen und Artikel", () => {
    const n = parseGesetzXml(XML);
    expect(n.map((x) => `${x.gesetz} ${x.paragraph}`)).toEqual(["BGB 433", "GG Art. 8"]);
    expect(n[0].text).toBe("(1) Satz eins & zwei.\n(2) Satz drei:\n1. Punkt eins,");
    expect(n[0].stand).toBe("Stand: Fixture");
    expect(n[0].titel).toBe("Titel A");
  });
  it("Text mit Zeilenumbrüchen", () => expect(inhaltZuText("<P>a<BR/>b</P>")).toBe("a\nb"));
  it("zerlegt Normangaben", () => {
    expect(zerlegeNorm({ gesetz: "bgb", paragraph: "§ 433 Abs. 1" })).toEqual({ gesetz: "BGB", paragraph: "433" });
    expect(zerlegeNorm({ gesetz: "GG", paragraph: "Art. 8 I" })).toEqual({ gesetz: "GG", paragraph: "Art. 8" });
    expect(zerlegeNorm({ gesetz: "StGB", paragraph: "242" })).toEqual({ gesetz: "STGB", paragraph: "242" });
  });
});

describe("MCP-Server", () => {
  const k = { userId: "33333333-3333-4333-8333-333333333333", schluessel: "t" };
  beforeEach(() => setzeStore(speicherStore()));
  it("initialize und tools/list", async () => {
    const init = (await verarbeite({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }, k)) as { result: { serverInfo: { name: string } } };
    expect(init.result.serverInfo.name).toBe("gutachten-trainer");
    const l = (await verarbeite({ jsonrpc: "2.0", id: 2, method: "tools/list" }, k)) as { result: { tools: unknown[] } };
    expect(l.result.tools).toHaveLength(WERKZEUGE.length);
    expect(await verarbeite({ jsonrpc: "2.0", method: "notifications/initialized" }, k)).toBeNull();
  });
  it("Fälle lesen, Musterlösung vor Abgabe gesperrt", async () => {
    const call = (name: string, args: object) => verarbeite({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args } }, k) as Promise<{ result: { content: { text: string }[]; isError?: boolean } }>;
    expect((await call("faelle_auflisten", { rechtsgebiet: "straf" })).result.content[0].text).toContain("stgb-diebstahl-handy");
    expect((await call("fall_lesen", { fall_id: "oer-versammlung" })).result.content[0].text).toContain("Rathaus");
    const m = await call("musterloesung_abrufen", { fall_id: "oer-versammlung" });
    expect(m.result.isError).toBe(true);
    expect(m.result.content[0].text).toMatch(/erst nach/);
  });
  it("unbekannte Methode", async () => {
    const r = (await verarbeite({ jsonrpc: "2.0", id: 4, method: "resources/list" }, k)) as { error: { code: number } };
    expect(r.error.code).toBe(-32601);
  });
});
