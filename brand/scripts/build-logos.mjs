// Builds the Movex logo pack into OUT (SVG + PNG). Run from this folder: node build-logos.mjs OUT
import fs from "node:fs";
import { createRequire } from "node:module";
import { symbolInner, SYM_VB } from "./symbol.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const W = JSON.parse(fs.readFileSync("word.json")); // MOVEX, baseline 100, cap top 31.2, width ~411
const C = { yellow: "#FFC700", black: "#111111", chalk: "#FAFAF7", white: "#FFFFFF" };
const svg = (vb, inner, title = "Movex") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${title}"><title>${title}</title>${inner}</svg>`;
// horizontal: box (88*s) centred on the cap height, gap 0.28 cap
const s = 1.12, capC = 65.6, sy = capC - 58 * s, wx = 122 * s + 22 - 6;
const horiz = (ink, arrow, word) => svg(`-2 ${sy - 2} ${wx + 411 + 4} ${112 * s + 4}`, `<g transform="translate(0 ${sy}) scale(${s})">${symbolInner(ink, arrow)}</g><path transform="translate(${wx} 0)" d="${W.d}" fill="${word}"/>`);
// stacked: symbol 1.5x above the word
const ss = 1.9, stw = 411, sxs = (stw - 128 * ss) / 2;
const stacked = (ink, arrow, word) => svg(`-6 -6 ${stw + 12} ${112 * ss + 30 + 69 + 12}`, `<g transform="translate(${sxs} 0) scale(${ss})">${symbolInner(ink, arrow)}</g><path transform="translate(-6 ${112 * ss + 30 - 31.2})" d="${W.d}" fill="${word}"/>`);
const wordmark = (word) => svg(`4 29 411 73`, `<path d="${W.d}" fill="${word}"/>`);
const symbol = (ink, arrow) => svg(`-2 -2 132 116`, symbolInner(ink, arrow));
const icon = svg("0 0 512 512", `<rect width="512" height="512" rx="112" fill="${C.yellow}"/><g transform="translate(64 78) scale(3)">${symbolInner(C.black, null)}</g>`, "Movex app icon");
const files = {
  "movex-logo-horizontal-full": horiz(C.black, C.yellow, C.black),
  "movex-logo-horizontal-on-yellow": horiz(C.black, null, C.black),
  "movex-logo-horizontal-reverse": horiz(C.yellow, null, C.chalk),
  "movex-logo-horizontal-black": horiz(C.black, null, C.black),
  "movex-logo-horizontal-white": horiz(C.white, null, C.white),
  "movex-logo-stacked-full": stacked(C.black, C.yellow, C.black),
  "movex-logo-stacked-on-yellow": stacked(C.black, null, C.black),
  "movex-logo-stacked-reverse": stacked(C.yellow, null, C.chalk),
  "movex-logo-stacked-black": stacked(C.black, null, C.black),
  "movex-logo-stacked-white": stacked(C.white, null, C.white),
  "movex-wordmark-black": wordmark(C.black),
  "movex-wordmark-white": wordmark(C.white),
  "movex-wordmark-yellow": wordmark(C.yellow),
  "movex-symbol-full": symbol(C.black, C.yellow),
  "movex-symbol-black": symbol(C.black, null),
  "movex-symbol-yellow": symbol(C.yellow, null),
  "movex-symbol-white": symbol(C.white, null),
  "movex-app-icon": icon,
};
const bg = (n) => (/reverse|white|yellow$/.test(n) && !/on-yellow/.test(n) ? (/yellow$/.test(n) ? C.black : C.black) : /on-yellow/.test(n) ? C.yellow : null);
for (const [n, s] of Object.entries(files)) fs.writeFileSync(`${OUT}/${n}.svg`, s);
const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1 });
for (const [n, s] of Object.entries(files)) {
  const vb = s.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number); const w = n === "movex-app-icon" ? 1024 : 1600, h = Math.round(w * vb[3] / vb[2]);
  await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${s}`);
  await p.screenshot({ path: `${OUT}/${n}.png`, omitBackground: true });
}
// preview sheet
const rows = Object.entries(files).map(([n, s]) => `<figure style="margin:0;background:${bg(n) || "#FAFAF7"};padding:24px;border-radius:12px;display:grid;place-items:center;height:180px">${s.replace("<svg ", '<svg style="max-width:100%;max-height:120px" ')}<figcaption style="font:12px sans-serif;color:${bg(n) === C.black ? "#ccc" : "#555"};margin-top:8px">${n}</figcaption></figure>`).join("");
await p.setViewportSize({ width: 1400, height: 900 });
await p.setContent(`<body style="margin:0;padding:20px;background:#ddd;display:grid;grid-template-columns:repeat(4,1fr);gap:14px">${rows}</body>`);
await p.screenshot({ path: "logo-sheet.png", fullPage: true });
await b.close(); console.log(Object.keys(files).length, "logos");
