import { useSyncExternalStore } from "react";

const hash = () => location.hash.slice(1) || "/";
const abo = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function usePathname() {
  return useSyncExternalStore(abo, () => hash().split("?")[0], () => "/");
}
export function useSearchParams() {
  const q = useSyncExternalStore(abo, () => hash().split("?")[1] ?? "", () => "");
  return new URLSearchParams(q);
}
export function useRouter() {
  return { push: (h: string) => (location.hash = h) };
}
export function notFound(): never {
  throw new Error("Nicht gefunden");
}
