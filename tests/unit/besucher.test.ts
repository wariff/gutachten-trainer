import { beforeEach, describe, expect, it } from "vitest";
import { bereich, herkunft, istBot, kennung, quelle, uebersicht, zaehlen } from "@/lib/besucher";
import { setzeStore, store } from "@/lib/db";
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
  it("erkennt die Herkunft aus eigenem Link, verweisender Seite und App-Browser", () => {
    const h = "gutachten-trainer.de";
    expect(quelle("TikTok", "", "Safari", h)).toBe("TikTok");
    expect(quelle(undefined, "https://l.instagram.com", "Safari", h)).toBe("Instagram");
    expect(quelle(undefined, "https://www.google.de", "Safari", h)).toBe("Google");
    expect(quelle(undefined, "https://mail.google.com", "Safari", h)).toBe("E-Mail");
    expect(quelle(undefined, "android-app://com.google.android.googlequicksearchbox", "Chrome", h)).toBe("Google");
    expect(quelle(undefined, "", "Mozilla/5.0 Instagram 300.0", h)).toBe("Instagram");
    expect(quelle(undefined, "https://gutachten-trainer.de", "Safari", h)).toBe("direkt");
    expect(quelle("<script>", "https://nichtgoogle.com.example", "Safari", h)).toBe("Andere Seite");
    expect(quelle(5, "kaputt", "Safari", h)).toBe("direkt");
  });
  it("trennt bezahlte Anzeigen von normalen Besuchen", () => {
    const h = "gutachten-trainer.de";
    expect(quelle("tiktok-ads", "https://www.tiktok.com", "musical_ly", h)).toBe("TikTok-Anzeige");
    expect(quelle("TT_AD", "", "Safari", h)).toBe("TikTok-Anzeige");
    expect(quelle("instagram-ads", "https://l.instagram.com", "Instagram", h)).toBe("Instagram-Anzeige");
    expect(quelle("facebook-ads", "https://l.facebook.com", "Safari", h)).toBe("Facebook-Anzeige");
    expect(quelle(undefined, "https://www.tiktok.com", "musical_ly", h)).toBe("TikTok");
    expect(quelle(undefined, "https://l.facebook.com", "Safari", h)).toBe("Facebook");
    expect(quelle("tiktok-adsx", "", "Safari", h)).toBe("Andere Seite");
  });
  it("zählt je Tag nur die erste Quelle und rechnet neue Konten zu", async () => {
    await zaehlen("/", "1.1.1.1", "Safari", T2, "TikTok");
    await zaehlen("/faelle", "1.1.1.1", "Safari", T2, "Google");
    await zaehlen("/", "2.2.2.2", "Safari", T2);
    await store().besuchKonto("2026-12-23", kennung("2026-12-23", "1.1.1.1", "Safari"));
    await store().besuchKonto("2026-12-23", "fremd");
    expect(await herkunft(T2)).toEqual([
      { quelle: "TikTok", besucher: 1, konten: 1 },
      { quelle: "direkt", besucher: 1, konten: 0 },
      { quelle: "unbekannt", besucher: 0, konten: 1 },
    ]);
  });
});
