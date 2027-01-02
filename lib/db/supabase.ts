import { aeltesterStart, zeitraum } from "../zeitraum";
import { kostenSumme, quellenSumme } from "./quellen";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { bibliotheksFall, bibliotheksSkizze, bibliothek } from "./bibliothek";
import type { Abo, Abgabe, DiagnoseDB, Einladung, FallDB, Mitgliedschaft, Organisation, Store } from "./typen";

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
    ownerId: (r.owner_id as string) ?? null, isPublic: r.is_public as boolean, orgId: (r.org_id as string) ?? null,
  });
  const orgAus = (r: Record<string, unknown>): Organisation => ({
    id: r.id as string, name: r.name as string, typ: r.typ as Organisation["typ"], domains: (r.domains as string[]) ?? [],
    plaetze: r.plaetze as number, laufzeitEnde: r.laufzeit_ende as string, stripeCustomerId: (r.stripe_customer_id as string) ?? null,
  });
  const mitAus = (r: Record<string, unknown>): Mitgliedschaft => ({ orgId: r.org_id as string, userId: r.user_id as string, rolle: r.rolle as Mitgliedschaft["rolle"], beigetretenAm: r.beigetreten_am as string });
  const einAus = (r: Record<string, unknown>): Einladung => ({ code: r.code as string, orgId: r.org_id as string, rolle: r.rolle as Einladung["rolle"], maxNutzungen: r.max_nutzungen as number, genutzt: r.genutzt as number, ablauf: (r.ablauf as string) ?? null });
  const abgabeAus = (r: Record<string, unknown>): Abgabe => ({
    id: r.id as string, userId: r.user_id as string, caseId: r.case_id as string, gliederung: r.gliederung as string,
    text: r.text as string, ocrQuelle: (r.ocr_quelle as string) ?? null, erstelltAm: r.erstellt_am as string,
  });

  return {
    art: "supabase",
    async repSitzung(id) {
      const r = ok(await db.from("rep_sessions").select("*").eq("id", id).maybeSingle());
      return r ? { ...(r.zustand as object), id: r.id, userId: r.user_id, caseId: r.case_id, niveau: r.niveau, abgeschlossen: r.abgeschlossen, erstelltAm: r.erstellt_am, aktualisiertAm: r.aktualisiert_am } as never : null;
    },
    async repSitzungSpeichern(x) {
      const { id, userId, caseId, niveau, abgeschlossen, erstelltAm, ...zustand } = x;
      ok(await db.from("rep_sessions").upsert({ id, user_id: userId, case_id: caseId, niveau, abgeschlossen, zustand, erstellt_am: erstelltAm, aktualisiert_am: new Date().toISOString() }));
    },
    async repAbgeschlossen(u, c) {
      const r = ok(await db.from("rep_sessions").select("id").eq("user_id", u).eq("case_id", c).eq("abgeschlossen", true).limit(1));
      return !!r?.length;
    },
    async konto(u) {
      const r = ok(await db.from("users").select("auth_id, konto_email").eq("id", u).maybeSingle());
      return { userId: u, authId: r?.auth_id ?? null, email: r?.konto_email ?? null };
    },
    async kontoPerEmail(e) {
      const r = ok(await db.from("users").select("id, auth_id, konto_email").eq("konto_email", e.toLowerCase()).maybeSingle());
      return r ? { userId: r.id, authId: r.auth_id, email: r.konto_email } : null;
    },
    async kontoVerknuepfen(u, authId, email) {
      ok(await db.from("users").upsert({ id: u, auth_id: authId, konto_email: email.toLowerCase() }));
    },
    async sitzungAnlegen(h, u, ablauf) { ok(await db.from("sessions").insert({ token_hash: h, user_id: u, ablauf })); },
    async sitzungNutzer(h) {
      const r = ok(await db.from("sessions").select("user_id, ablauf").eq("token_hash", h).maybeSingle());
      return r && r.ablauf > new Date().toISOString() ? r.user_id : null;
    },
    async sitzungLoeschen(h) { ok(await db.from("sessions").delete().eq("token_hash", h)); },
    async orgAnlegen(o) {
      return orgAus(ok<Record<string, unknown> | null>(await db.from("organizations").insert({ name: o.name, typ: o.typ, domains: o.domains, plaetze: o.plaetze, laufzeit_ende: o.laufzeitEnde, stripe_customer_id: o.stripeCustomerId }).select("*").single())!);
    },
    async org(id) { const r = ok(await db.from("organizations").select("*").eq("id", id).maybeSingle()); return r ? orgAus(r) : null; },
    async orgsPerDomain(d) { return (ok(await db.from("organizations").select("*").contains("domains", [d.toLowerCase()])) ?? []).map(orgAus); },
    async orgSetzen(id, o) {
      const z: Record<string, unknown> = {};
      if (o.name !== undefined) z.name = o.name;
      if (o.domains !== undefined) z.domains = o.domains;
      if (o.plaetze !== undefined) z.plaetze = o.plaetze;
      if (o.laufzeitEnde !== undefined) z.laufzeit_ende = o.laufzeitEnde;
      if (o.stripeCustomerId !== undefined) z.stripe_customer_id = o.stripeCustomerId;
      ok(await db.from("organizations").update(z).eq("id", id));
    },
    async mitgliedschaften(u) { return (ok(await db.from("org_members").select("*").eq("user_id", u)) ?? []).map(mitAus); },
    async mitglieder(o) { return (ok(await db.from("org_members").select("*").eq("org_id", o)) ?? []).map(mitAus); },
    async mitgliedSetzen(m) { ok(await db.from("org_members").upsert({ org_id: m.orgId, user_id: m.userId, rolle: m.rolle, beigetreten_am: m.beigetretenAm })); },
    async mitgliedEntfernen(o, u) { ok(await db.from("org_members").delete().eq("org_id", o).eq("user_id", u)); },
    async einladungAnlegen(e) { ok(await db.from("org_invites").insert({ code: e.code, org_id: e.orgId, rolle: e.rolle, max_nutzungen: e.maxNutzungen, genutzt: e.genutzt, ablauf: e.ablauf })); },
    async einladung(c) { const r = ok(await db.from("org_invites").select("*").eq("code", c).maybeSingle()); return r ? einAus(r) : null; },
    async einladungen(o) { return (ok(await db.from("org_invites").select("*").eq("org_id", o)) ?? []).map(einAus); },
    async einladungGenutzt(c) {
      const r = ok(await db.from("org_invites").select("genutzt").eq("code", c).single());
      ok(await db.from("org_invites").update({ genutzt: (r?.genutzt ?? 0) + 1 }).eq("code", c));
    },
    async orgFaelle(o) { return (ok(await db.from("cases").select("*").eq("org_id", o)) ?? []).map(fallAus); },
    async skizzeSpeichern(s) {
      ok(await db.from("solution_sketches").upsert({ case_id: s.caseId, gliederung: s.gliederung, schwerpunkte: s.schwerpunkte, geprueft_von: s.geprueftVon, geprueft_am: s.geprueftAm, erstellt_von: s.erstelltVon }));
    },
    async diagnosenVon(ids, seit) {
      if (!ids.length) return [];
      const subs = ok(await db.from("submissions").select("id, case_id").in("user_id", ids).gte("erstellt_am", seit)) ?? [];
      if (!subs.length) return [];
      const d = ok(await db.from("diagnoses").select("*").in("submission_id", subs.map((x: { id: string }) => x.id))) ?? [];
      const fall = new Map(subs.map((x: { id: string; case_id: string }) => [x.id, x.case_id]));
      return d.map((r: Record<string, unknown>) => ({
        caseId: fall.get(r.submission_id as string)!,
        diagnose: { submissionId: r.submission_id as string, fehler: r.fehler, richtig: r.richtig, rohpunkte: r.rohpunkte, punkteSchaetzung: r.punkte_schaetzung, punkteMin: r.punkte_min, punkteMax: r.punkte_max, tutorFeedback: r.tutor_feedback, modell: r.modell } as DiagnoseDB,
      }));
    },
    async adminKonten() {
      const nutzer = ok(await db.from("users").select("id, konto_email, abo_plan, abo_periode_ende, abo_anker, stripe_customer_id, erstellt_am").not("konto_email", "is", null).order("erstellt_am", { ascending: false }).limit(2000)) ?? [];
      const zaehler = ok(await db.from("usage_counters").select("user_id, monat, art, anzahl").gte("monat", aeltesterStart()).not("art", "like", "kauf:%").limit(20000)) ?? [];
      const campus = new Set((ok(await db.from("org_members").select("user_id").limit(20000)) ?? []).map((m: { user_id: string }) => m.user_id));
      const anonym = (await db.from("users").select("id", { count: "exact", head: true }).is("konto_email", null)).count ?? 0;
      const nutzung = new Map<string, Record<string, number>>();
      for (const z of zaehler as { user_id: string; monat: string; art: string; anzahl: number }[]) {
        const k = `${z.user_id}|${z.monat}`;
        nutzung.set(k, { ...(nutzung.get(k) ?? {}), [z.art]: z.anzahl });
      }
      const verbrauch = (n: { id: string; abo_plan: Abo["plan"] | null; abo_anker: string | null; abo_periode_ende: string | null; erstellt_am: string | null }) => {
        const { start } = zeitraum({ plan: n.abo_plan ?? "free", anker: n.abo_anker, periodeEnde: n.abo_periode_ende, erstelltAm: n.erstellt_am });
        return { ...(nutzung.get(`${n.id}|${start}`) ?? {}), punkte: nutzung.get(`${n.id}|punkte`)?.guthaben ?? 0 };
      };
      return {
        anonym,
        konten: nutzer.map((n) => ({
          userId: n.id, email: n.konto_email, plan: n.abo_plan ?? "free", periodeEnde: n.abo_periode_ende ?? null, stripeCustomerId: n.stripe_customer_id ?? null,
          erstelltAm: n.erstellt_am ?? null, campus: campus.has(n.id), nutzung: verbrauch(n),
        })),
      };
    },
    async abo(u) {
      const r = ok(await db.from("users").select("abo_plan, stripe_customer_id, abo_periode_ende, abo_anker, email_rechnung, erstellt_am").eq("id", u).maybeSingle());
      return { plan: r?.abo_plan ?? "free", stripeCustomerId: r?.stripe_customer_id ?? null, periodeEnde: r?.abo_periode_ende ?? null, email: r?.email_rechnung ?? null, anker: r?.abo_anker ?? null, erstelltAm: r?.erstellt_am ?? null };
    },
    async aboSetzen(u, a) {
      const z: Record<string, unknown> = {};
      if (a.plan !== undefined) { z.abo_plan = a.plan; z.abo_status = a.plan; }
      if (a.stripeCustomerId !== undefined) z.stripe_customer_id = a.stripeCustomerId;
      if (a.periodeEnde !== undefined) z.abo_periode_ende = a.periodeEnde;
      if (a.anker !== undefined) z.abo_anker = a.anker;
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
        sachverhalt: f.sachverhalt, fallfrage: f.fallfrage, konzepte: f.konzepte, owner_id: f.ownerId, is_public: f.isPublic, org_id: f.orgId ?? null,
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
    async datenLesen(u) {
      return (ok(await db.from("nutzer_daten").select("schluessel, wert, aktualisiert_am").eq("user_id", u)) ?? []).map((r) => ({
        schluessel: r.schluessel, wert: r.wert, aktualisiertAm: r.aktualisiert_am,
      }));
    },
    async datenSchreiben(u, setzen, loeschen) {
      const jetzt = new Date().toISOString();
      const zeilen = Object.entries(setzen).map(([schluessel, wert]) => ({ user_id: u, schluessel, wert, aktualisiert_am: jetzt }));
      if (zeilen.length) ok(await db.from("nutzer_daten").upsert(zeilen, { onConflict: "user_id,schluessel" }));
      if (loeschen.length) ok(await db.from("nutzer_daten").delete().eq("user_id", u).in("schluessel", loeschen));
      return jetzt;
    },
    async protokollieren(e) {
      ok(await db.from("qualitaet_protokoll").insert({ agent: e.agent, pruefung: e.pruefung, bezug: e.bezug, befunde: e.befunde, korrigiert: e.korrigiert, entfernt: e.entfernt }));
    },
    async protokoll(limit) {
      return (ok(await db.from("qualitaet_protokoll").select("*").order("erstellt_am", { ascending: false }).limit(limit)) ?? []).map((r) => ({
        id: r.id, erstelltAm: r.erstellt_am, agent: r.agent, pruefung: r.pruefung, bezug: r.bezug, befunde: r.befunde, korrigiert: r.korrigiert, entfernt: r.entfernt,
      }));
    },
    async zaehlerErhoehen(schluessel, zeitraum, menge) {
      return ok(await db.rpc("zaehler_erhoehen", { p_schluessel: schluessel, p_zeitraum: zeitraum, p_menge: menge })) as number;
    },
    async besuchZaehlen(tag, kennung, pfad, quelle) {
      ok(await db.rpc("besuch_zaehlen", { p_tag: tag, p_kennung: kennung, p_pfad: pfad, p_quelle: quelle }));
    },
    async besuchKonto(tag, kennung) { ok(await db.rpc("besuch_konto", { p_tag: tag, p_kennung: kennung })); },
    async besuchQuellen(ab) { return quellenSumme(ok(await db.from("besuch_quellen").select("quelle, besucher, konten").gte("tag", ab)) ?? []); },
    async kiNutzungSpeichern(n) {
      ok(await db.from("llm_nutzung").insert({ route: n.route, modell: n.modell, input_tokens: n.eingabe, output_tokens: n.ausgabe, kosten_cent: n.kostenCent }));
    },
    async kiKosten(ab) {
      const alle: { route: string; kostenCent: number }[] = [];
      for (let von = 0; ; von += 1000) { // Supabase liefert höchstens 1000 Zeilen je Abfrage
        const teil = ok(await db.from("llm_nutzung").select("route, kosten_cent").gte("erstellt_am", ab).order("id").range(von, von + 999)) ?? [];
        alle.push(...teil.map((r) => ({ route: r.route as string, kostenCent: Number(r.kosten_cent) })));
        if (teil.length < 1000) break;
      }
      return kostenSumme(alle);
    },
    async newsletterAktiv(u) {
      return !!ok(await db.from("newsletter").select("user_id").eq("user_id", u).is("abgemeldet_am", null).maybeSingle());
    },
    async newsletterAnmelden(u, email, einwilligung) {
      // Bestehende Einwilligung nicht überschreiben: Zeitpunkt und Wortlaut sind der Nachweis.
      const da = ok(await db.from("newsletter").select("email").eq("user_id", u).is("abgemeldet_am", null).maybeSingle());
      if (da?.email === email) return;
      ok(await db.from("newsletter").upsert({ user_id: u, email, einwilligung, eingewilligt_am: new Date().toISOString(), abgemeldet_am: null }));
    },
    async newsletterAbmelden(wer) {
      const q = db.from("newsletter").update({ abgemeldet_am: new Date().toISOString() }).is("abgemeldet_am", null);
      ok(await ("userId" in wer ? q.eq("user_id", wer.userId) : q.eq("token", wer.token)));
    },
    async newsletterListe() {
      const alle: { email: string; eingewilligt_am: string; token: string }[] = [];
      for (let von = 0; ; von += 1000) { // Supabase liefert höchstens 1000 Zeilen je Abfrage
        const teil = ok(await db.from("newsletter").select("email, eingewilligt_am, token").is("abgemeldet_am", null).order("user_id").range(von, von + 999)) ?? [];
        alle.push(...teil);
        if (teil.length < 1000) break;
      }
      return alle.map((r) => ({ email: r.email, seit: r.eingewilligt_am, token: r.token }));
    },
    async wartelisteEintragen(email, einwilligung) {
      ok(await db.from("warteliste").delete().is("bestaetigt_am", null).lt("mail_am", new Date(Date.now() - 14 * 864e5).toISOString()));
      const neu = (ok(await db.from("warteliste").upsert({ email, einwilligung }, { onConflict: "email", ignoreDuplicates: true }).select("token")) ?? []).length > 0;
      const r = ok(await db.from("warteliste").select("token, bestaetigt_am").eq("email", email).single());
      return { token: r!.token, bestaetigt: !!r!.bestaetigt_am, neu };
    },
    async wartelisteBestaetigen(token) {
      const neu = (ok(await db.from("warteliste").update({ bestaetigt_am: new Date().toISOString() }).eq("token", token).is("bestaetigt_am", null).select("token")) ?? []).length > 0;
      return neu || ok(await db.from("warteliste").select("token").eq("token", token).maybeSingle()) ? { neu } : null;
    },
    async wartelisteAbmelden(token) {
      ok(await db.from("warteliste").delete().eq("token", token));
    },
    async wartelisteMailGesendet(token) {
      ok(await db.from("warteliste").update({ mail_am: new Date().toISOString() }).eq("token", token));
    },
    async wartelisteAusstehend() {
      return ok(await db.from("warteliste").select("email, token").is("mail_am", null).is("bestaetigt_am", null).order("eingetragen_am").limit(1000)) ?? [];
    },
    async wartelisteBestaetigt(email) {
      return !!ok(await db.from("warteliste").select("token").eq("email", email.toLowerCase()).not("bestaetigt_am", "is", null).maybeSingle());
    },
    async wartelisteListe() {
      const alle: { email: string; bestaetigt_am: string; token: string }[] = [];
      for (let von = 0; ; von += 1000) {
        const teil = ok(await db.from("warteliste").select("email, bestaetigt_am, token").not("bestaetigt_am", "is", null).order("token").range(von, von + 999)) ?? [];
        alle.push(...teil);
        if (teil.length < 1000) break;
      }
      return alle.map((r) => ({ email: r.email, seit: r.bestaetigt_am, token: r.token }));
    },
    async erklaerungAnlegen(e) {
      ok(await db.from("erklaerungen").insert(e));
    },
    async erklaerungen() {
      return ok(await db.from("erklaerungen").select("art, name, email, vertrag, angaben, eingang").order("eingang", { ascending: false }).limit(100)) ?? [];
    },
    async besuche(tageAb, seitenAb) {
      const [tage, seiten] = await Promise.all([
        db.from("besuch_tage").select("tag, besucher, aufrufe").gte("tag", tageAb),
        db.from("besuch_seiten").select("pfad, aufrufe").gte("tag", seitenAb),
      ]);
      const summe = new Map<string, number>();
      for (const s of ok(seiten) ?? []) summe.set(s.pfad, (summe.get(s.pfad) ?? 0) + s.aufrufe);
      return { tage: ok(tage) ?? [], seiten: [...summe].map(([pfad, aufrufe]) => ({ pfad, aufrufe })) };
    },
    async normen(g, p) {
      return (ok(await db.from("norms").select("*").ilike("gesetz", g).eq("paragraph", p)) ?? []).map((r) => ({
        gesetz: r.gesetz, paragraph: r.paragraph, absatz: r.absatz, titel: r.titel, text: r.text, stand: r.stand,
      }));
    },
  };
}
