import { beforeEach, describe, expect, it } from "vitest";
import { bereich, istBot, kennung, uebersicht, zaehlen } from "@/lib/besucher";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";

beforeEach(() => setzeStore(speicherStore()));
const T1 = new Date("2026-12-22T12:00:00Z");
const T2 = new Date("2026-12-23T12:00:00Z");

describe("Besucherzähler", () => {
  it("zählt Personen einmal pro Tag, Aufrufe jedes Mal", async () => {
    await zaehlen("/", "1.1.1.1", "Safari", T1);
    await zaehlen("/", "1.1.1.1", "Safari", T2);
    await zaehlen("/faelle", "1.1.1.1", "Safari", T2);
    await zaehlen("/faelle", "2.2.2.2", "Safari", T2);
    const u = await uebersicht(T2);
    expect(u.tage).toHaveLength(30);
    expect(u.tage.slice(-2)).toEqual([{ tag: "2026-12-22", besucher: 1, aufrufe: 1 }, { tag: "2026-12-23", besucher: 2, aufrufe: 3 }]);
    expect(u.seiten).toEqual([{ pfad: "/", aufrufe: 2 }, { pfad: "/faelle", aufrufe: 2 }]);
  });
  it("Tageskennung wechselt täglich und enthält keine IP", () => {
    expect(kennung("2026-12-22", "1.1.1.1", "S")).not.toBe(kennung("2026-12-23", "1.1.1.1", "S"));
    expect(kennung("2026-12-22", "1.1.1.1", "S")).not.toContain("1.1.1.1");
  });
  it("fasst Unterseiten zusammen und verwirft Fremdes", () => {
    expect([bereich("/"), bereich("/fall/geheime-id"), bereich("/blog/x?y=1"), bereich("/wp-admin"), bereich(5)]).toEqual(["/", "/fall", "/blog", null, null]);
    expect([istBot("Googlebot/2.1"), istBot("Mozilla/5.0 (iPhone) Safari")]).toEqual([true, false]);
  });
});
