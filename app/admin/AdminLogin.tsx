"use client";
import { useState } from "react";

export default function AdminLogin() {
  const [secret, setSecret] = useState("");
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  async function senden(e: React.FormEvent) {
    e.preventDefault();
    setLaeuft(true);
    setFehler("");
    const r = await fetch("/api/admin/anmelden", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret }) }).catch(() => null);
    if (r?.ok) return location.reload();
    setFehler(r ? ((await r.json().catch(() => ({}))) as { fehler?: string }).fehler ?? "Anmeldung fehlgeschlagen." : "Keine Verbindung.");
    setLaeuft(false);
  }
  return (
    <div className="admin-login">
      <header className="seitenkopf">
        <div className="eyebrow">Betreiber</div>
        <h1>Übersicht</h1>
        <p className="lead">Nur für den Betreiber. Zugang mit dem Admin-Secret.</p>
      </header>
      <form onSubmit={senden} className="admin-form">
        <label htmlFor="admin-secret">Admin-Secret</label>
        <input id="admin-secret" type="password" autoComplete="current-password" value={secret} onChange={(e) => setSecret(e.target.value)} required />
        {fehler && <p className="fehler" role="alert">{fehler}</p>}
        <button className="primaer" disabled={laeuft || !secret}>{laeuft ? "Prüfe …" : "Anmelden"}</button>
      </form>
    </div>
  );
}
