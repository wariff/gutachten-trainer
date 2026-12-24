import type { Abschnitt } from "@/lib/rechtstexte";

export default function RechtsAbschnitte({ teile }: { teile: Abschnitt[] }) {
  return teile.map((a) => (
    <section key={a.titel}>
      <h2>{a.titel}</h2>
      {a.text.map((t, i) => (Array.isArray(t) ? <ul key={i}>{t.map((z) => <li key={z}>{z}</li>)}</ul> : <p key={i}>{t}</p>))}
    </section>
  ));
}
