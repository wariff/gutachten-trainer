import type { Metadata } from "next";
import { seiteMeta } from "@/lib/seite";
import { Suspense } from "react";
import Campus from "./Campus";

export const metadata: Metadata = seiteMeta(
  "Campus-Lizenz für Hochschulen · Gutachten-Trainer",
  "Der Gutachten-Trainer für Fakultäten und Lehrstühle: Lizenzplätze für Studierende, eigene Kursfälle und anonymisierte Lernstatistiken.",
  "/campus"
);

export default function Page() {
  return (
    <Suspense
      fallback={
        <header className="seitenkopf">
          <div className="eyebrow">Campus</div>
          <h1>Campus-Lizenz deiner Hochschule</h1>
          <p className="lead">
            Fakultäten und Lehrstühle stellen ihren Studierenden den Gutachten-Trainer im vollen Umfang zur Verfügung – mit eigenen Kursfällen
            und anonymisierten Statistiken.
          </p>
        </header>
      }
    >
      <Campus />
    </Suspense>
  );
}
