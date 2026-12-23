import { beforeEach, describe, expect, it, vi } from "vitest";
import { setzeStore } from "@/lib/db";
import { speicherStore } from "@/lib/db/speicher";

const gesetzt = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "alte-geloeschte-sitzung" }), set: gesetzt, delete: gesetzt }) }));
import { GET } from "@/app/api/abo/route";

describe("Abo-Abfrage mit ungültiger Sitzung", () => {
  beforeEach(() => setzeStore(speicherStore()));

  it("liefert den Free-Plan und lässt das Login-Cookie unangetastet", async () => {
    const d = await (await GET(new Request("http://localhost/api/abo"))).json();
    expect(d).toMatchObject({ plan: "free", angemeldet: false, nutzung: {} });
    expect(gesetzt).not.toHaveBeenCalled();
  });
});
