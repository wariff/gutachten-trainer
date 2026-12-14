import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { bibliotheksFall, bibliotheksSkizze, bibliothek } from "./bibliothek";
import type { Abgabe, DiagnoseDB, FallDB, Store } from "./typen";

/** Supabase-Speicher (Region EU). Nur serverseitig mit Service-Role-Key verwenden. */
export function supabaseStore(url: string, serviceKey: string): Store {
  const db: SupabaseClient = createClient(url, serviceKey, { auth: { persistSession: false } });
  const ok = <T>(r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error(`Supabase: ${r.error.message}`);
    return r.data;
  };
  const fallAus = (r: Record<string, unknown>): FallDB => ({
    id: r.id as string, titel: r.titel as string, rechtsgebiet: r.rechtsgebiet as FallDB["rechtsgebiet"],
    rechtsgebietDetail: (r.rechtsgebiet_detail as string) ?? "", schwierigkeit: r.schwierigkeit as string,
    sachverhalt: r.sachverhalt as string, fallfrage: r.fallfrage as string, konzepte: (r.konzepte as string[]) ?? [],
    ownerId: (r.owner_id as string) ?? null, isPublic: r.is_public as boolean,
  });
  const abgabeAus = (r: Record<string, unknown>): Abgabe => ({
    id: r.id as string, userId: r.user_id as string, caseId: r.case_id as string, gliederung: r.gliederung as string,
    text: r.text as string, ocrQuelle: (r.ocr_quelle as string) ?? null, erstelltAm: r.erstellt_am as string,
  });

  return {
    art: "supabase",
    async abo(u) {
      const r = ok(await db.from("users").select("abo_plan, stripe_customer_id, abo_periode_ende, email_rechnung").eq("id", u).maybeSingle());
      return { plan: r?.abo_plan ?? "free", stripeCustomerId: r?.stripe_customer_id ?? null, periodeEnde: r?.abo_periode_ende ?? null, email: r?.email_rechnung ?? null };
    },
    async aboSetzen(u, a) {
      const z: Record<string, unknown> = {};
      if (a.plan !== undefined) { z.abo_plan = a.plan; z.abo_status = a.plan; }
      if (a.stripeCustomerId !== undefined) z.stripe_customer_id = a.stripeCustomerId;
      if (a.periodeEnde !== undefined) z.abo_periode_ende = a.periodeEnde;
      if (a.email !== undefined) z.email_rechnung = a.email;
      ok(await db.from("users").upsert({ id: u, ...z }));
    },
    async nutzerPerStripeKunde(c) {
      const r = ok(await db.from("users").select("id").eq("stripe_customer_id", c).maybeSingle());
      return r?.id ?? null;
    },
    async stripeEreignisNeu(id, typ) {
      const r = await db.from("stripe_events").insert({ id, typ });
      if (r.error?.code === "23505") return false; // bereits verarbeitet
      ok(r);
      return true;
    },
    async nutzung(u, m) {
      const r = ok(await db.from("usage_counters").select("art, anzahl").eq("user_id", u).eq("monat", m)) ?? [];
      return Object.fromEntries(r.map((x: { art: string; anzahl: number }) => [x.art, x.anzahl]));
    },
    async nutzungErhoehen(u, m, art, menge) {
      return ok(await db.rpc("usage_erhoehen", { p_user: u, p_monat: m, p_art: art, p_menge: menge })) as number;
    },
    async fall(id) {
      const r = ok(await db.from("cases").select("*").eq("id", id).maybeSingle());
      return r ? fallAus(r) : bibliotheksFall(id);
    },
    async faelle() {
      const r = ok(await db.from("cases").select("*").is("owner_id", null).eq("is_public", true));
      return r?.length ? r.map(fallAus) : bibliothek();
    },
    async fallAnlegen(f) {
      ok(await db.from("cases").insert({
        id: f.id, titel: f.titel, rechtsgebiet: f.rechtsgebiet, rechtsgebiet_detail: f.rechtsgebietDetail, schwierigkeit: f.schwierigkeit,
        sachverhalt: f.sachverhalt, fallfrage: f.fallfrage, konzepte: f.konzepte, owner_id: f.ownerId, is_public: f.isPublic,
      }));
      return f;
    },
    async skizze(id) {
      const r = ok(await db.from("solution_sketches").select("*").eq("case_id", id).maybeSingle());
      if (!r) return bibliotheksSkizze(id);
      return {
        caseId: id, gliederung: typeof r.gliederung === "string" ? r.gliederung : JSON.stringify(r.gliederung),
        schwerpunkte: r.schwerpunkte ?? [], geprueftVon: r.geprueft_von, geprueftAm: r.geprueft_am,
      };
    },
    async musterloesung(id) {
      const r = ok(await db.from("model_solutions").select("*").eq("case_id", id).order("version", { ascending: false }).limit(1).maybeSingle());
      return r ? { caseId: id, inhalt: r.inhalt, kritikerFreigabe: r.kritiker_freigabe, kritikerRunden: r.kritiker_runden, kritikerMaengel: r.kritiker_maengel, version: r.version, modell: r.modell } : null;
    },
    async musterloesungSpeichern(m) {
      ok(await db.from("model_solutions").upsert({
        case_id: m.caseId, inhalt: m.inhalt, kritiker_freigabe: m.kritikerFreigabe, kritiker_runden: m.kritikerRunden,
        kritiker_maengel: m.kritikerMaengel, version: m.version, modell: m.modell,
      }, { onConflict: "case_id,version" }));
    },
    async abgabeSpeichern(a) {
      const r = ok(await db.from("submissions").insert({
        user_id: a.userId, case_id: a.caseId, gliederung: a.gliederung, text: a.text, ocr_quelle: a.ocrQuelle,
      }).select("*").single());
      return abgabeAus(r);
    },
    async abgabe(id) {
      const r = ok(await db.from("submissions").select("*").eq("id", id).maybeSingle());
      return r ? abgabeAus(r) : null;
    },
    async abgaben(u, c) {
      return (ok(await db.from("submissions").select("*").eq("user_id", u).eq("case_id", c).order("erstellt_am")) ?? []).map(abgabeAus);
    },
    async diagnoseSpeichern(d: DiagnoseDB) {
      ok(await db.from("diagnoses").upsert({
        submission_id: d.submissionId, fehler: d.fehler, richtig: d.richtig, rohpunkte: d.rohpunkte, punkte_schaetzung: d.punkteSchaetzung,
        punkte_min: d.punkteMin, punkte_max: d.punkteMax, tutor_feedback: d.tutorFeedback, modell: d.modell,
      }));
    },
    async diagnose(id) {
      const r = ok(await db.from("diagnoses").select("*").eq("submission_id", id).maybeSingle());
      return r ? { submissionId: id, fehler: r.fehler, richtig: r.richtig, rohpunkte: r.rohpunkte, punkteSchaetzung: r.punkte_schaetzung, punkteMin: r.punkte_min, punkteMax: r.punkte_max, tutorFeedback: r.tutor_feedback, modell: r.modell } : null;
    },
    async lernerKonzepte(u) {
      return (ok(await db.from("learner_concepts").select("*").eq("user_id", u)) ?? []).map((r) => ({
        conceptId: r.concept_id, beherrschung: r.beherrschung, letztePruefung: r.letzte_pruefung, fehleranzahl: r.fehleranzahl, notiz: r.notiz,
      }));
    },
    async lernerKonzeptSetzen(u, k) {
      ok(await db.from("learner_concepts").upsert({
        user_id: u, concept_id: k.conceptId, beherrschung: k.beherrschung, letzte_pruefung: k.letztePruefung, fehleranzahl: k.fehleranzahl, notiz: k.notiz,
      }));
    },
    async lernerMuster(u) {
      return (ok(await db.from("learner_patterns").select("*").eq("user_id", u)) ?? []).map((r) => ({
        fehlertyp: r.fehlertyp, haeufigkeit: r.haeufigkeit, letzteBeobachtung: r.letzte_beobachtung,
      }));
    },
    async lernerMusterZaehlen(u, typ) {
      const alt = ok(await db.from("learner_patterns").select("haeufigkeit").eq("user_id", u).eq("fehlertyp", typ).maybeSingle());
      ok(await db.from("learner_patterns").upsert({ user_id: u, fehlertyp: typ, haeufigkeit: (alt?.haeufigkeit ?? 0) + 1, letzte_beobachtung: new Date().toISOString() }));
    },
    async nutzerSichern(u) {
      ok(await db.from("users").upsert({ id: u }, { onConflict: "id", ignoreDuplicates: true }));
    },
    async apiKeySetzen(u, h) {
      ok(await db.from("users").update({ api_key_hash: h }).eq("id", u));
    },
    async nutzerPerApiKey(h) {
      const r = ok(await db.from("users").select("id").eq("api_key_hash", h).maybeSingle());
      return r?.id ?? null;
    },
    async normen(g, p) {
      return (ok(await db.from("norms").select("*").ilike("gesetz", g).eq("paragraph", p)) ?? []).map((r) => ({
        gesetz: r.gesetz, paragraph: r.paragraph, absatz: r.absatz, titel: r.titel, text: r.text, stand: r.stand,
      }));
    },
  };
}
