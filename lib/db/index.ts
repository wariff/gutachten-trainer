import { speicherStore } from "./speicher";
import { supabaseStore } from "./supabase";
import type { Store } from "./typen";

let _store: Store | null = null;

/** Supabase, wenn SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY gesetzt sind; sonst In-Memory (nur Entwicklung). */
export function store(): Store {
  if (_store) return _store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  _store = url && key ? supabaseStore(url, key) : speicherStore();
  return _store;
}

/** Nur für Tests. */
export function setzeStore(s: Store | null) {
  _store = s;
}

export type * from "./typen";
