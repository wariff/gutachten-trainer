"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Meldet jeden Seitenwechsel an den eigenen Besucherzähler, mit der verweisenden Website (nur Adresse, kein Pfad). Speichert nichts im Browser. */
export default function Zaehler() {
  const pfad = usePathname();
  useEffect(() => {
    let verweis = "";
    try {
      verweis = document.referrer ? new URL(document.referrer).origin : "";
    } catch {
      /* kein gültiger Verweis */
    }
    if (document.referrer.startsWith("android-app://")) verweis = document.referrer.split("/").slice(0, 3).join("/");
    const utm = new URLSearchParams(window.location.search).get("utm_source")?.slice(0, 40);
    fetch("/api/besuch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pfad, utm, verweis }), keepalive: true }).catch(() => {});
  }, [pfad]);
  return null;
}
