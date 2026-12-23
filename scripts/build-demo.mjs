// Baut beispiel.html: eine klickbare Einzeldatei-Demo der App (ohne Server, Korrektur simuliert).
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";

const res = await build({
  entryPoints: ["demo/main.tsx"],
  bundle: true, minify: process.env.DEBUG ? false : true, write: false, format: "iife", jsx: "automatic",
  alias: { "next/link": "./demo/next-link.tsx", "next/navigation": "./demo/next-navigation.ts" },
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".tsx": "tsx", ".ts": "ts" },
});
const js = res.outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const css = readFileSync("app/globals.css", "utf8").replace(/url\("\/fonts\/([^"]+)"\)/g, (_, f) =>
  `url(data:font/woff2;base64,${readFileSync(`public/fonts/${f}`).toString("base64")})`);
const icon = `data:image/svg+xml;base64,${readFileSync("app/icon.svg").toString("base64")}`;
writeFileSync("beispiel.html", `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#ffffff">
<title>Gutachten-Trainer Demo</title>
<link rel="icon" href="${icon}">
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`);
console.log("beispiel.html geschrieben");
