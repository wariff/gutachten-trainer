import { useSyncExternalStore } from "react";

const pfad = () => location.hash.slice(1) || "/";
const abo = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function usePathname() {
  return useSyncExternalStore(abo, pfad, () => "/");
}
export function useRouter() {
  return { push: (h: string) => (location.hash = h) };
}
export function notFound(): never {
  throw new Error("Nicht gefunden");
}
