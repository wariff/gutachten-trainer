import type { Metadata } from "next";
import { Suspense } from "react";
import Campus from "./Campus";

export const metadata: Metadata = { title: "Campus · Gutachten-Trainer" };

export default function Page() {
  return (
    <Suspense>
      <Campus />
    </Suspense>
  );
}
