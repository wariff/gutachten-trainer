import type { AnchorHTMLAttributes } from "react";

/** Ersatz für next/link in der Einzeldatei-Demo: Hash-Routing. */
export default function Link({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={`#${href}`} {...rest} />;
}
