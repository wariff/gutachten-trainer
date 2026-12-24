import type { Metadata } from "next";
import { Suspense } from "react";
import Anmelden from "./Anmelden";

export const metadata: Metadata = { title: "Anmelden · Gutachten-Trainer" };

export default function Page() {
  return (
    <div className="anmelde-seite">
      <Suspense>
        <Anmelden />
      </Suspense>
    </div>
  );
}
