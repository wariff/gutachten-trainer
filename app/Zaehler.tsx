"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Meldet jeden Seitenwechsel an den eigenen Besucherzähler. Speichert nichts im Browser. */
export default function Zaehler() {
  const pfad = usePathname();
  useEffect(() => {
    fetch("/api/besuch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pfad }), keepalive: true }).catch(() => {});
  }, [pfad]);
  return null;
}
