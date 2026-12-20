import { speicherStore } from "./speicher";
import { supabaseStore } from "./supabase";
import type { Store } from "./typen";
import { env } from "../env";

let _store: Store | null = null;

/** Supabase, wenn SUPABASE_URL und SUPABASE_SERVICE_ROLE_KEY gesetzt sind; sonst In-Memory (nur Entwicklung). */
export function store(): Store {
  if (_store) return _store;
  const url = env.supabaseUrl();
  const key = env.supabaseService();
  _store = url && key ? supabaseStore(url, key) : speicherStore();
  return _store;
}

/** Nur für Tests. */
export function setzeStore(s: Store | null) {
  _store = s;
}

export type * from "./typen";
