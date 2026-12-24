import type { Metadata } from "next";
import { Suspense } from "react";
import Anmelden from "../anmelden/Anmelden";

export const metadata: Metadata = { title: "Registrieren · Gutachten-Trainer" };

export default function Page() {
  return (
    <div className="anmelde-seite">
      <Suspense>
        <Anmelden start="registrieren" />
      </Suspense>
    </div>
  );
}
