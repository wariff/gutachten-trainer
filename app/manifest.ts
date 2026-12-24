import type { MetadataRoute } from "next";

/** Web-App-Manifest: „Zum Home-Bildschirm“ auf iPad/iPhone/Android öffnet die Seite wie eine App. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gutachten-Trainer",
    short_name: "Gutachten",
    description: "KI-Korrektur für den juristischen Gutachtenstil",
    lang: "de",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#fbfbfd",
    theme_color: "#fbfbfd",
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/app-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
