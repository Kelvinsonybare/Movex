// Builds the Movex brand guidelines: brand/guidelines.html -> brand/Movex-Brand-Guidelines.pdf + page PNGs.
// Run from brand/scripts:  node build-guidelines.mjs   (needs Playwright; fonts come from static/fonts)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { symbolInner } from "./symbol.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const BRAND = path.resolve("..");
const FONTS = path.resolve("../../static/fonts");
const W = JSON.parse(fs.readFileSync("word.json"));
const logo = (n) => fs.readFileSync(path.join(BRAND, "logo", n + ".svg"), "utf8");
const sym = (ink = "#111111", arrow = "#FFC700", size = 120, opt) => `<svg viewBox="0 0 128 112" width="${size}" height="${size * 112 / 128}">${symbolInner(ink, arrow, opt)}</svg>`;
const word = (fill = "#111111", w = 300) => `<svg viewBox="4 29 411 73" width="${w}" height="${w * 73 / 411}"><path d="${W.d}" fill="${fill}"/></svg>`;
const shot = (n) => `assets/${n}.jpg`;

/* colour maths */
const hex2 = (h) => h.slice(1).match(/../g).map((x) => parseInt(x, 16));
const lum = (h) => { const c = hex2(h).map((v) => v / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const cmyk = (h) => { const [r, g, b] = hex2(h).map((v) => v / 255); const k = 1 - Math.max(r, g, b); return k === 1 ? "0 0 0 100" : [r, g, b].map((v) => Math.round((1 - v - k) / (1 - k) * 100)).concat(Math.round(k * 100)).join(" "); };
const COLS = [
  ["Danfo Yellow", "#FFC700", "The brand. Backgrounds, fills, highlights", true],
  ["Asphalt", "#111111", "Type, the symbol, buttons, stripes", true],
  ["Chalk", "#FAFAF7", "Paper and page backgrounds", true],
  ["Go Green", "#16A34A", "Delivered, and only delivered"],
  ["Kerb Yellow", "#FFF4C2", "Soft fills, booked state"],
  ["Tar", "#2A2A2A", "Dark surfaces"],
  ["Road Grey", "#5C5C5C", "Secondary text"],
  ["Line", "#E7E4DA", "Borders and dividers"],
];

let n = 0; const pages = [];
const page = (title, body, { kicker = "", cls = "", bg = "" } = {}) => {
  n++;
  pages.push(`<section class="page ${cls}"${bg ? ` style="background:${bg}"` : ""}>${kicker ? `<p class="k">${kicker}</p>` : ""}${title ? `<h2 class="t">${title}</h2>` : ""}${body}<footer class="pf"><span>Movex Brand Guidelines · v1.0 · 2026</span><span>${String(n).padStart(2, "0")}</span></footer></section>`);
};

/* 1 Cover */
page("", `<div class="cover"><div class="cv-top">${logo("movex-logo-horizontal-on-yellow").replace("<svg ", '<svg width="520" ')}</div>
  <h1>Brand<br>Guidelines</h1><p class="cv-sub">Book it. Track it. Done.<br>Version 1.0 · 2026</p>
  <div class="cv-sym">${sym("#111111", null, 420)}</div><div class="stripes big"></div></div>`, { cls: "y nopad" });

/* 2 Contents */
const toc = [["01", "Brand", "Story, values, personality"], ["02", "Logo", "Symbol, versions, space, misuse"], ["03", "Colour", "Palette and accessible pairs"], ["04", "Type", "Archivo Black and Inter"], ["05", "Graphic language", "Stripes, speed lines, routes, status"], ["06", "Product", "Components, website, app"], ["07", "In the world", "Van, packaging, rider kit, campaigns"], ["08", "Voice & motion", "How Movex talks and moves"]];
page("Contents", `<ol class="toc">${toc.map(([a, b, c]) => `<li><span>${a}</span><b>${b}</b><em>${c}</em></li>`).join("")}</ol>`, { kicker: "Inside" });

/* 3 Story */
page("Moving Lagos<br>forward.", `<div class="two"><div class="prose">
  <p class="big">Movex makes sending a parcel across Lagos feel as easy as sending a message: book it, track it, done.</p>
  <p>Lagos never stops moving, and neither do the things people send: documents, gifts, orders, the charger someone forgot. Too often that means phone calls, guesswork and waiting.</p>
  <p>The identity borrows its confidence from the city itself. Danfo Yellow and black come straight from the buses that keep Lagos moving: loud, familiar, impossible to miss. The parcel and arrow say exactly what Movex does.</p>
  <p>Bold on the outside, simple on the inside. Every screen asks one thing and shows one clear status.</p></div>
  <div class="story-art">${sym("#111111", null, 420)}</div></div>`, { kicker: "01 · Brand", cls: "y" });

/* 4 Values */
const values = [["Direct", "Say it once, say it plainly. No forms that ask twice."], ["Upbeat", "Energy without noise. Confident, never pushy."], ["Reliable", "Every status is true. If we don't know, we say so."], ["Local", "Made for Lagos streets, Lagos names, Lagos time."], ["Simple", "One action per screen. Three steps to book."]];
page("What we stand for", `<div class="mv"><div class="card y"><p class="lbl">Mission</p><p class="mvt">Make sending anything across the city quick, clear and stress-free.</p></div><div class="card ink"><p class="lbl">Promise</p><p class="mvt">Book it. Track it. Done.</p></div></div>
  <div class="vals">${values.map(([a, b]) => `<div class="val"><b>${a}</b><p>${b}</p></div>`).join("")}</div>`, { kicker: "01 · Brand" });

/* 5 Logo */
page("The logo", `<div class="two"><div class="stage chalk lg">${logo("movex-logo-horizontal-full")}</div><div class="prose">
  <p class="big">A parcel that's already on its way.</p>
  <p>The <b>symbol</b> is a parcel box carrying a forward arrow, with three speed lines behind it. The tape on the lid makes it a parcel; the arrow makes it a delivery; the speed lines make it Movex.</p>
  <p>The <b>wordmark</b> is MOVEX set in Archivo Black capitals, outlined and spaced for the logo. Always use the supplied files; never retype it.</p></div></div>`, { kicker: "02 · Logo" });

/* 6 Anatomy */
page("Anatomy &amp; construction", `<div class="two"><div class="stage grid anat"><div class="anat-wrap">${sym("#111111", "#FFC700", 520)}
  <span class="tag" style="left:6%;top:56%">1</span><span class="tag" style="left:58%;top:6%">2</span><span class="tag" style="left:46%;top:52%">3</span><span class="tag" style="left:88%;top:84%">4</span></div></div>
  <div class="prose"><ol class="ann"><li><b>Speed lines.</b> Three rounded bars, staggered like a blur. They always sit to the left: Movex only moves forward.</li><li><b>Parcel tape.</b> The lid crease and centre tape turn a black square into a box.</li><li><b>Forward arrow.</b> Cut out of the box, pointing right, built from the same 9-unit stroke as the tape.</li><li><b>Soft corners.</b> 16-unit radius on an 88-unit box: friendly, not cute.</li></ol>
  <p class="note">Grid: 128 × 112 units. Speed lines 9 units tall, 4.5-unit radius. Box 88 × 88 at (34, 14).</p></div></div>`, { kicker: "02 · Logo" });

/* 7 Versions */
page("Logo versions", `<div class="vers"><figure class="w2"><div class="stage chalk">${logo("movex-logo-horizontal-full")}</div><figcaption><b>Horizontal (primary)</b>Headers, documents, the van.</figcaption></figure>
  <figure><div class="stage chalk">${logo("movex-logo-stacked-full")}</div><figcaption><b>Stacked</b>Square spaces, packaging, merch.</figcaption></figure>
  <figure><div class="stage chalk">${word("#111111", 300)}</div><figcaption><b>Wordmark</b>When the symbol is already nearby.</figcaption></figure>
  <figure><div class="stage chalk">${sym("#111111", "#FFC700", 170)}</div><figcaption><b>Symbol</b>Avatars, stickers, small spaces.</figcaption></figure>
  <figure><div class="stage chalk">${logo("movex-app-icon").replace("<svg ", '<svg width="170" ')}</div><figcaption><b>App icon</b>Home screens and favicons.</figcaption></figure></div>`, { kicker: "02 · Logo" });

/* 8 Colour versions */
const cv = [["movex-logo-horizontal-full", "#FAFAF7", "Full colour", "On Chalk or white"], ["movex-logo-horizontal-on-yellow", "#FFC700", "On Danfo Yellow", "The signature"], ["movex-logo-horizontal-reverse", "#111111", "Reverse", "On Asphalt"], ["movex-logo-horizontal-black", "#FFFFFF", "Black", "One-colour print"], ["movex-logo-horizontal-white", "#16A34A", "White", "On photos or colour"], ["movex-logo-horizontal-black", "#FFF4C2", "Black on Kerb Yellow", "Soft backgrounds"]];
page("Colour versions", `<div class="cvs">${cv.map(([f, bg, a, b]) => `<figure><div class="stage" style="background:${bg}">${logo(f)}</div><figcaption><b>${a}</b>${b}</figcaption></figure>`).join("")}</div>`, { kicker: "02 · Logo" });

/* 9 Clear space */
page("Clear space &amp; minimum size", `<div class="two"><div class="stage chalk cs"><div class="cs-box"><div class="cs-in">${logo("movex-logo-horizontal-full")}</div><i class="x xt">x</i><i class="x xb">x</i><i class="x xl">x</i><i class="x xr">x</i></div></div>
  <div class="prose"><p>Keep clear space of at least <b>x</b>, the height of the letter M, on every side.</p><h3 class="sub">Minimum sizes</h3>
  <div class="mins"><div><div style="width:220px">${logo("movex-logo-horizontal-full")}</div><span>Horizontal<br><b>100 px · 25 mm</b></span></div><div><div style="width:44px">${sym("#111111", "#FFC700", 44)}</div><span>Symbol<br><b>24 px · 7 mm</b></span></div></div>
  <p class="note">Below 24 px, drop the speed lines and use the box and arrow alone.</p></div></div>`, { kicker: "02 · Logo" });

/* 10 Misuse */
const mis = [["Don't stretch", `<div style="transform:scaleX(1.45)">${logo("movex-logo-horizontal-full")}</div>`], ["Don't recolour", `<div style="filter:hue-rotate(150deg)">${logo("movex-logo-horizontal-full")}</div>`], ["Don't flip the arrow", `<div style="transform:scaleX(-1)">${sym("#111111", "#FFC700", 150)}</div>`], ["Don't add effects", `<div style="filter:drop-shadow(6px 6px 3px rgba(0,0,0,.5))">${logo("movex-logo-horizontal-full")}</div>`], ["No yellow on white", `<div>${logo("movex-logo-horizontal-reverse").replace(/#FAFAF7/g, "#FFC700")}</div>`], ["Don't retype it", `<div class="retype">Movex</div>`], ["Don't rearrange", `<div style="display:flex;align-items:center;gap:14px">${word("#111111", 220)}${sym("#111111", "#FFC700", 80)}</div>`], ["Don't place on busy images", `<div style="background:repeating-linear-gradient(45deg,#FFC700 0 14px,#16A34A 14px 28px);padding:18px;border-radius:12px">${logo("movex-logo-horizontal-full")}</div>`]];
page("Logo misuse", `<div class="mis">${mis.map(([t, h]) => `<figure><div class="stage chalk m">${h}<span class="no">✕</span></div><figcaption>${t}</figcaption></figure>`).join("")}</div>`, { kicker: "02 · Logo" });

/* 11 Palette */
const sw = ([nm, hx, use, big]) => { const dark = lum(hx) < .3; return `<div class="sw ${big ? "big" : ""}" style="background:${hx};color:${dark ? "#FAFAF7" : "#111111"}"><div><b>${nm}</b><span>${use}</span></div><dl><dt>HEX</dt><dd>${hx}</dd><dt>RGB</dt><dd>${hex2(hx).join(" ")}</dd><dt>CMYK</dt><dd>${cmyk(hx)}</dd></dl></div>`; };
page("Colour palette", `<div class="pal">${COLS.filter((c) => c[3]).map(sw).join("")}</div><div class="pal2">${COLS.filter((c) => !c[3]).map(sw).join("")}</div>
  <div class="ratio"><i style="flex:50;background:#FFC700"></i><i style="flex:30;background:#111"></i><i style="flex:15;background:#FAFAF7"></i><i style="flex:5;background:#16A34A"></i></div><p class="note">Roughly 50 Yellow · 30 Asphalt · 15 Chalk · 5 Go Green. Yellow leads; Go Green appears only when something is delivered.</p>`, { kicker: "03 · Colour" });

/* 12 Accessibility */
const pairs = [["#111111", "#FFC700"], ["#111111", "#FAFAF7"], ["#FFC700", "#111111"], ["#FAFAF7", "#111111"], ["#5C5C5C", "#FAFAF7"], ["#14532D", "#DCFCE7"], ["#111111", "#FFF4C2"], ["#FAFAF7", "#16A34A"]];
const bad = [["#FFC700", "#FAFAF7"], ["#FFC700", "#FFFFFF"], ["#16A34A", "#FFC700"]];
const pc = ([f, b], ok = true) => { const r = ratio(f, b); const g = r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large" : "Fail"; return `<div class="pair" style="background:${b};color:${f}"><b>Aa</b><span>${r.toFixed(1)}:1</span><em class="${ok ? "" : "f"}">${g}</em></div>`; };
page("Accessible colour", `<div class="two top"><div><h3 class="sub">Use these for text</h3><div class="pairs">${pairs.map((p) => pc(p)).join("")}</div><h3 class="sub" style="margin-top:30px">Never for text</h3><div class="pairs">${bad.map((p) => pc(p, false)).join("")}</div></div>
  <div class="prose"><p><b>Black on Danfo Yellow is our loudest and most legible pairing</b> (12.6:1). Use it for headlines, buttons and signage.</p><p>Yellow is a background, never text on white. On light pages, yellow appears as fills, highlights and the arrow in the symbol.</p><p>Status is never colour alone: every state has a word, and the progress bar fills step by step.</p><p>Keyboard focus is a thick Asphalt outline on light, and yellow on dark.</p></div></div>`, { kicker: "03 · Colour" });

/* 13 Typography */
page("Typography", `<div class="types"><div class="tf"><p class="lbl">Display · Archivo Black</p><p class="spec" style="font-family:'Archivo Black'">BOOK IT.</p><p class="gl" style="font-family:'Archivo Black'">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz 0123456789</p><p>Heavy, wide, unmissable. Headlines in capitals, tracking IDs, big numbers. One weight only.</p></div>
  <div class="tf"><p class="lbl">Text · Inter</p><p class="spec" style="font-family:Inter;font-weight:700">Track it.</p><p class="gl" style="font-family:Inter">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz 0123456789</p><p>Clear on any screen, at any size. Body, labels, forms and buttons. Regular 400, Medium 500, SemiBold 600, Bold 700.</p></div></div>`, { kicker: "04 · Type" });

/* 14 Type scale */
const sc = [["Display", "Archivo Black · caps · 104/96", "BOOK IT. TRACK IT.", "'Archivo Black'", 400, 74], ["Heading", "Archivo Black · caps · 56/56", "THREE STEPS.", "'Archivo Black'", 400, 50], ["Tracking ID", "Archivo Black · 28", "MX-1042", "'Archivo Black'", 400, 34], ["Lead", "Inter Medium · 20/32", "Send a parcel across Lagos without the back-and-forth.", "Inter", 500, 21], ["Body", "Inter Regular · 16/26", "Add the pickup, the drop-off and who is receiving it.", "Inter", 400, 17], ["Label", "Inter Bold · 12 · caps · +16%", "MOVING LAGOS FORWARD", "Inter", 700, 13]];
page("Type scale", `<table class="scale">${sc.map(([a, b, c, f, w, s]) => `<tr><td class="scm"><b>${a}</b><span>${b}</span></td><td style="font-family:${f};font-weight:${w};font-size:${s}px;line-height:1.1;${a === "Label" ? "letter-spacing:.16em" : ""}">${c}</td></tr>`).join("")}</table>`, { kicker: "04 · Type" });

/* 15 Graphic devices */
page("Graphic language", `<div class="devs">
  <div class="dev"><div class="dv y"><div class="stripes"></div><div class="stripes" style="top:auto;bottom:20px"></div></div><b>Danfo stripes</b><p>Two black bands, 12 and 12 with a 10 gap. Edges of yellow sections, packaging tape, the van.</p></div>
  <div class="dev"><div class="dv chalk"><div class="spd"><i style="width:70%"></i><i style="width:50%;margin-left:18%"></i><i style="width:60%;margin-left:8%"></i></div></div><b>Speed lines</b><p>Rounded bars from the symbol, used large and faint behind headlines. Always pointing right.</p></div>
  <div class="dev"><div class="dv chalk"><svg viewBox="0 0 300 160"><path d="M20 130 C 90 130, 90 40, 160 50 S 250 110, 280 30" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/><circle cx="20" cy="130" r="10" fill="#111"/><circle cx="280" cy="30" r="12" fill="#FFC700" stroke="#111" stroke-width="5"/></svg></div><b>Route line</b><p>A dotted road from a black dot (pickup) to a yellow dot (drop-off). Maps, tickets, empty states.</p></div>
  <div class="dev"><div class="dv chalk"><div class="hard">Hard shadow</div></div><b>Hard shadows</b><p>Solid black offset shadows, 6 to 10 px, on cards and buttons that can be pressed. No blur.</p></div></div>`, { kicker: "05 · Graphic language" });

/* 16 Status system */
const st = [["Booked", "#FFF4C2", "#111111", "Booking received"], ["Picked up", "#111111", "#FFC700", "Rider has the parcel"], ["On the move", "#111111", "#FFC700", "On the road"], ["Delivered", "#DCFCE7", "#14532D", "Handed over"]];
page("The status system", `<div class="stat">${st.map(([a, b, c, d], i) => `<div class="stc"><div class="bar">${[0, 1, 2, 3].map((j) => `<i class="${j <= i ? (i === 3 ? "g" : "on") : ""}"></i>`).join("")}</div><span class="pill" style="background:${b};color:${c}"><i style="background:${i === 3 ? "#16A34A" : c}"></i>${a}</span><p>${d}</p></div>`).join("")}</div>
  <div class="two top" style="margin-top:44px"><div class="prose"><p class="big">Four words. One bar. No guessing.</p><p>Every Movex parcel is always in exactly one of four states, shown the same way everywhere: a pill with a word and a four-step bar. Green is earned: it only appears at Delivered.</p></div>
  <div class="ticket-mini"><div class="tm-h"><div><small>Tracking ID</small><b>MX-1042</b></div><span class="pill" style="background:#111;color:#FFC700"><i style="background:#FFC700"></i>On the move</span></div><svg viewBox="0 0 400 140"><path d="M30 110 C 110 110, 110 40, 200 50 S 320 100, 370 30" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12"/><circle cx="30" cy="110" r="9" fill="#111"/><circle cx="370" cy="30" r="11" fill="#FFC700" stroke="#111" stroke-width="4"/><rect x="186" y="28" width="40" height="40" rx="11" fill="#FFC700" stroke="#111" stroke-width="3"/></svg></div></div>`, { kicker: "05 · Graphic language" });

/* 17 UI components */
page("UI components", `<div class="ui"><div><p class="lbl">Buttons</p><div class="btns"><span class="b">Book a delivery →</span><span class="b y">Let's move →</span><span class="b gh">Track a parcel</span></div>
  <p class="lbl" style="margin-top:34px">Inputs</p><div class="inp">Enter a tracking ID, e.g. MX-1042</div><div class="inp focus">MX-1042<span class="caret"></span></div>
  <p class="lbl" style="margin-top:34px">Parcel size</p><div class="sizes"><div class="sz on"><b>Small</b>Fits in a bag</div><div class="sz"><b>Medium</b>Shoebox</div><div class="sz"><b>Large</b>Up to a carton</div></div></div>
  <div><p class="lbl">Cards</p><div class="ucard"><span class="ico">${sym("#111111", null, 40, { lines: false })}</span><h4>EVERYDAY SENDS</h4><p>Documents, gifts, a forgotten charger. Book a pickup from your door.</p></div>
  <p class="lbl" style="margin-top:34px">Confirmation</p><div class="conf"><div class="tick">✓</div><b>BOOKED. IT'S ON THE LIST.</b><span class="ref">MX-8426</span></div></div></div>`, { kicker: "06 · Product" });

/* 18 Website */
page("The website", `<div class="web"><div class="browser"><div class="bb"><i></i><i></i><i></i><span>movexupdate.vercel.app</span></div><img src="${shot("screen-home")}"></div>
  <div class="web-side"><div class="browser sm"><div class="bb"><i></i><i></i><i></i></div><img src="${shot("screen-track")}"></div><p class="note" style="margin:0">Home and tracking. Live at movexupdate.vercel.app.</p></div></div>`, { kicker: "06 · Product", bg: "#F2F0E8" });

/* 19 App */
page("The dashboard", `<div class="web"><div class="browser"><div class="bb"><i></i><i></i><i></i><span>Dashboard</span></div><img src="${shot("screen-dash")}"></div>
  <div class="phones"><div class="ph"><img src="${shot("screen-m-home")}"></div><div class="ph"><img src="${shot("screen-m-track")}"></div></div></div>`, { kicker: "06 · Product", bg: "#F2F0E8" });

/* 20 Van */
const van = `<svg viewBox="0 0 900 420" class="van"><ellipse cx="450" cy="392" rx="400" ry="16" fill="#000" opacity=".12"/>
  <path d="M60 80 Q60 50 90 50 H560 V340 H60 Z" fill="#FFC700" stroke="#111" stroke-width="6"/>
  <path d="M560 120 H700 Q730 120 750 150 L820 240 Q840 262 840 290 V340 H560 Z" fill="#FFC700" stroke="#111" stroke-width="6"/>
  <path d="M590 145 H690 Q708 145 720 162 L775 240 H590 Z" fill="#1d2a33" stroke="#111" stroke-width="5"/>
  <rect x="60" y="250" width="780" height="22" fill="#111"/><rect x="60" y="286" width="780" height="22" fill="#111"/>
  <g transform="translate(110 92) scale(1.05)">${symbolInner("#111111", null)}</g><path transform="translate(260 64) scale(.62)" d="${W.d}" fill="#111"/>
  <text x="270" y="188" font-family="Inter" font-weight="700" font-size="25" fill="#111">Book it. Track it. Done.</text><text x="110" y="234" font-family="Inter" font-weight="600" font-size="22" fill="#111">movexupdate.vercel.app</text>
  <circle cx="200" cy="345" r="50" fill="#111"/><circle cx="200" cy="345" r="20" fill="#FAFAF7"/><circle cx="700" cy="345" r="50" fill="#111"/><circle cx="700" cy="345" r="20" fill="#FAFAF7"/>
  <rect x="820" y="270" width="26" height="16" rx="4" fill="#FAFAF7" stroke="#111" stroke-width="4"/></svg>`;
page("On the road", `<div class="vanwrap">${van}</div><p class="note" style="text-align:center">Van livery: Danfo Yellow body, Danfo stripes at wheel height, the symbol large on the side, the promise and web address beneath.</p>`, { kicker: "07 · In the world" });

/* 21 Packaging */
const box = `<svg viewBox="0 0 420 360"><path d="M60 110 L210 50 L360 110 L210 170 Z" fill="#E9C99A" stroke="#111" stroke-width="5" stroke-linejoin="round"/><path d="M60 110 V270 L210 330 V170 Z" fill="#D8B27A" stroke="#111" stroke-width="5" stroke-linejoin="round"/><path d="M360 110 V270 L210 330 V170 Z" fill="#C9A06A" stroke="#111" stroke-width="5" stroke-linejoin="round"/>
  <path d="M135 80 L285 140 L285 165 L135 105 Z" fill="#FFC700" stroke="#111" stroke-width="3"/><path d="M285 140 V300" stroke="#FFC700" stroke-width="22"/><path d="M285 140 V300" stroke="#111" stroke-width="3" stroke-dasharray="0" opacity=".0"/>
  <g transform="translate(232 196) skewY(-22) scale(.55)">${symbolInner("#111111", null)}</g><g transform="translate(84 190) skewY(22) scale(.3)"><path d="${W.d}" fill="#111"/></g></svg>`;
const label = `<div class="label"><div class="lb-top">${logo("movex-logo-horizontal-full")}<span>MEDIUM</span></div><div class="lb-id">MX-1042</div><div class="lb-row"><div><small>FROM</small><b>Yaba</b></div><div class="arr">→</div><div><small>TO</small><b>Lekki Phase 1</b></div></div><div class="lb-bar">▌▌▍▌▌▌▍▍▌▌▍▌▌▌▍▌▍▌▌</div><div class="lb-st"></div></div>`;
const tape = `<div class="tape"><div class="tp">${Array(4).fill(`<span>${sym("#111111", null, 54, { lines: false })}<b>MOVEX</b><em>HANDLE WITH CARE · BOOK IT. TRACK IT. DONE.</em></span>`).join("")}</div></div>`;
page("Packaging", `<div class="pack"><div class="boxart">${box}</div><div>${label}${tape}</div></div>`, { kicker: "07 · In the world", bg: "#F2F0E8" });

/* 22 Rider kit */
const tee = (fill, ink) => `<svg viewBox="0 0 300 300" width="330"><path d="M95 30 L60 40 L10 90 L45 130 L70 110 L70 285 L230 285 L230 110 L255 130 L290 90 L240 40 L205 30 C195 55 105 55 95 30 Z" fill="${fill}" stroke="#111" stroke-width="4" stroke-linejoin="round"/><rect x="70" y="230" width="160" height="9" fill="${ink}"/><rect x="70" y="246" width="160" height="9" fill="${ink}"/><g transform="translate(110 80) scale(.62)">${symbolInner(ink, null)}</g><path transform="translate(97 140) scale(.26)" d="${W.d}" fill="${ink}"/></svg>`;
const bag = `<svg viewBox="0 0 300 300" width="300"><rect x="40" y="70" width="220" height="200" rx="18" fill="#FFC700" stroke="#111" stroke-width="5"/><rect x="40" y="70" width="220" height="40" rx="18" fill="#111"/><path d="M100 70 V40 Q100 26 114 26 H186 Q200 26 200 40 V70" fill="none" stroke="#111" stroke-width="9"/><rect x="40" y="226" width="220" height="10" fill="#111"/><rect x="40" y="244" width="220" height="10" fill="#111"/><g transform="translate(86 120) scale(1)">${symbolInner("#111111", null)}</g></svg>`;
const cap = `<svg viewBox="0 0 300 220" width="290"><path d="M40 150 Q40 50 150 50 Q260 50 260 150 Z" fill="#111" stroke="#111" stroke-width="4"/><path d="M30 150 H290 Q300 168 280 176 H40 Q20 170 30 150 Z" fill="#111"/><path d="M40 150 H260" stroke="#FFC700" stroke-width="7"/><g transform="translate(108 76) scale(.68)">${symbolInner("#FFC700", null)}</g></svg>`;
page("Rider kit", `<div class="kit"><figure>${tee("#FFC700", "#111111")}<figcaption>Rider T-shirt</figcaption></figure><figure>${bag}<figcaption>Delivery bag</figcaption></figure><figure>${cap}<figcaption>Cap</figcaption></figure><figure>${tee("#111111", "#FFC700")}<figcaption>Team T-shirt</figcaption></figure></div>`, { kicker: "07 · In the world" });

/* 23 Campaign */
page("Campaigns", `<div class="camp"><div class="bill"><div class="bl-l"><h3>NO WAHALA.<br>JUST MOVEX.</h3><p>Book a pickup in a minute. movexupdate.vercel.app</p></div><div class="bl-r">${sym("#111111", null, 260)}</div><div class="stripes" style="top:auto;bottom:22px"></div></div>
  <div class="posts"><div class="post py"><h4>BOOK IT.<br>TRACK IT.<br>DONE.</h4><div class="pl">${logo("movex-logo-horizontal-on-yellow")}</div></div>
  <div class="post pk"><small>WHERE'S MY PARCEL?</small><h4 style="color:#FFC700">MX-1042</h4><span class="pill" style="background:#FFC700;color:#111"><i style="background:#111"></i>On the move</span><div class="pl">${logo("movex-logo-horizontal-reverse")}</div></div>
  <div class="post pc"><h4 style="font-size:38px">SMALL<br>PARCELS.<br>BIG DAYS.</h4><div class="bigsym">${sym("#111111", "#FFC700", 120)}</div><div class="pl">${logo("movex-logo-horizontal-full")}</div></div></div></div>`, { kicker: "07 · In the world" });

/* 24 Voice */
const voice = [["Booking done", "Booked. It's on the list.", "Your request has been successfully submitted to our system."], ["Status", "On the move. Arriving 4:30 pm.", "Shipment status: IN_TRANSIT (updated)."], ["Error", "Pickup and drop-off can't be the same area.", "Invalid input. Please try again."], ["Not found", "No delivery found for MX-0000. Check the ID.", "ERROR 404: Resource not found."]];
page("Voice &amp; tone", `<div class="vt">${["Direct", "Upbeat", "Honest", "Local"].map((v, i) => `<div><b>${v}</b><span>${["Lead with the answer.", "Short, warm, a little swagger.", "Only say what's true right now.", "Lagos places, Lagos names, a little pidgin where it fits (no wahala)."][i]}</span></div>`).join("")}</div>
  <table class="voice">${voice.map(([a, y, n]) => `<tr><th>${a}</th><td class="vyes">✓ ${y}</td><td class="vno">✕ ${n}</td></tr>`).join("")}</table>`, { kicker: "08 · Voice & motion" });

/* 25 Motion */
page("Motion", `<div class="mo">${[["Drive", "The van travels the route line and stops where the parcel is. 1.8 s, ease-out, once."], ["Press", "Buttons lift 2 px into their hard shadow on hover and settle on press. 200 ms."], ["Land", "Confirmations pop in: scale .6 → 1.06 → 1 with a slight tilt. 450 ms."]].map(([a, b]) => `<div class="mc"><div class="ms"><span class="mb"></span><div class="spd sm"><i></i><i></i></div></div><b>${a}</b><p>${b}</p></div>`).join("")}</div>
  <ul class="rules"><li>Motion always moves forward, left to right.</li><li>One thing moves at a time; nothing loops.</li><li>Reduced motion: everything appears in place, nothing travels.</li></ul>`, { kicker: "08 · Voice & motion" });

/* 26 Back */
page("", `<div class="back">${logo("movex-logo-stacked-on-yellow").replace("<svg ", '<svg width="560" ')}<p>Book it. Track it. Done.</p><span>Brand identity &amp; product design · Kelvin Sonybare · 2026</span><div class="stripes big"></div></div>`, { cls: "y nopad" });

/* ---------- CSS ---------- */
const ff = (f, w, file) => `@font-face{font-family:${f};font-weight:${w};src:url("file://${FONTS}/${file}")}`;
const css = `${ff("'Archivo Black'", 400, "archivo-black-latin-400-normal.woff2")}${[400, 500, 600, 700].map((w) => ff("Inter", w, `inter-latin-${w}-normal.woff2`)).join("")}
@page{size:1920px 1080px;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Inter;color:#111;font-size:24px;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#ccc}
.page{width:1920px;height:1080px;position:relative;overflow:hidden;background:#FAFAF7;padding:90px 120px 110px;break-after:page}
.page.y{background:#FFC700}.nopad{padding:0}
.k{font-weight:700;font-size:20px;letter-spacing:.16em;text-transform:uppercase;display:flex;align-items:center;gap:14px}
.k::before{content:"";width:34px;height:12px;background:linear-gradient(#111 0 0) 0 0/100% 4px no-repeat,linear-gradient(#111 0 0) 0 8px/100% 4px no-repeat}
.t{font-family:'Archivo Black';font-weight:400;font-size:80px;line-height:.98;text-transform:uppercase;margin:14px 0 44px}
.pf{position:absolute;left:120px;right:120px;bottom:42px;display:flex;justify-content:space-between;font-size:17px;color:#5C5C5C;border-top:2px solid rgba(17,17,17,.15);padding-top:14px}
.pf span:last-child{font-family:'Archivo Black';color:#111;font-size:20px}
.y .pf{color:#111}
.stripes{position:absolute;left:0;right:0;top:auto;bottom:0;height:34px;background:linear-gradient(#111 0 0) 0 0/100% 12px no-repeat,linear-gradient(#111 0 0) 0 22px/100% 12px no-repeat}
.stripes.big{height:60px;background-size:100% 22px,100% 22px;background-position:0 0,0 38px}
.two{display:grid;grid-template-columns:1.1fr 1fr;gap:80px;align-items:center}.two.top{align-items:start}
.prose p{margin-bottom:18px;max-width:780px}.big{font-family:'Archivo Black';font-size:38px;line-height:1.15;text-transform:none}
.sub{font-family:'Archivo Black';font-weight:400;font-size:30px;margin-bottom:16px}
.lbl{font-weight:700;font-size:18px;letter-spacing:.14em;text-transform:uppercase;color:#5C5C5C;margin-bottom:12px}
.note{font-size:19px;color:#5C5C5C;margin-top:18px}
.stage{border-radius:26px;display:grid;place-items:center;padding:50px;position:relative;border:2px solid #111}
.stage svg{max-width:100%;height:auto}.chalk{background:#fff}.stage.lg{height:600px;padding:80px}.grid{background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cpath d='M40 0H0V40' fill='none' stroke='%23111' stroke-opacity='.08'/%3E%3C/svg%3E")}
/* cover */
.cover{height:100%;padding:110px 130px;position:relative}
.cover h1{font-family:'Archivo Black';font-weight:400;font-size:160px;line-height:.88;text-transform:uppercase;margin-top:130px}
.cv-sub{font-size:32px;font-weight:600;margin-top:40px}
.cv-sym{position:absolute;right:110px;top:500px}
.y.nopad .pf{left:130px;right:130px;bottom:90px}
/* toc */
.toc{list-style:none;display:grid;grid-template-columns:repeat(4,1fr);gap:24px}
.toc li{border:2px solid #111;border-radius:22px;padding:28px;min-height:220px;background:#fff;box-shadow:8px 8px 0 #111}
.toc span{font-family:'Archivo Black';font-size:52px;color:#FFC700;-webkit-text-stroke:2px #111;display:block;line-height:1}
.toc b{display:block;font-family:'Archivo Black';font-weight:400;font-size:30px;text-transform:uppercase;margin-top:16px}
.toc em{font-style:normal;color:#5C5C5C;font-size:19px}
.story-art{position:relative;display:grid;place-items:center;height:700px}
/* values */
.mv{display:grid;grid-template-columns:1fr 1fr;gap:30px}
.card{border:2px solid #111;border-radius:26px;padding:40px;box-shadow:8px 8px 0 #111}.card.y{background:#FFC700}.card.ink{background:#111;color:#FAFAF7}.card.ink .lbl{color:#FFC700}
.mvt{font-family:'Archivo Black';font-size:44px;line-height:1.1}
.vals{display:grid;grid-template-columns:repeat(5,1fr);gap:20px;margin-top:40px}
.val{border-top:6px solid #111;padding-top:18px}.val b{font-family:'Archivo Black';font-weight:400;font-size:32px;text-transform:uppercase}.val p{font-size:20px;color:#5C5C5C;margin-top:8px}
/* anatomy */
.anat{height:700px}.anat-wrap{position:relative}
.tag{position:absolute;width:54px;height:54px;border-radius:50%;background:#FFC700;border:3px solid #111;display:grid;place-items:center;font-family:'Archivo Black';font-size:26px}
.ann{padding-left:0;list-style:none;counter-reset:a}.ann li{margin-bottom:20px;padding-left:64px;position:relative;counter-increment:a}
.ann li::before{content:counter(a);position:absolute;left:0;top:0;width:44px;height:44px;border-radius:50%;background:#FFC700;border:3px solid #111;display:grid;place-items:center;font-family:'Archivo Black';font-size:20px}
/* versions */
.vers{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}.vers .w2{grid-column:span 2}
.vers .stage{height:280px}.vers .w2 .stage svg{width:720px}.vers figure:nth-child(2) .stage svg{width:260px}
figcaption{font-size:19px;color:#5C5C5C;margin-top:12px}figcaption b{display:block;font-family:'Archivo Black';font-weight:400;font-size:24px;color:#111;text-transform:uppercase}
.cvs{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}.cvs .stage{height:270px}.cvs .stage svg{width:440px}
.cs{height:680px}.cs-box{position:relative;border:3px dashed #111;padding:100px;border-radius:14px}.cs-in{width:560px;background:#fff}
.x{position:absolute;font-family:'Archivo Black';font-style:normal;font-size:30px}.xt{top:30px;left:50%}.xb{bottom:30px;left:50%}.xl{left:36px;top:44%}.xr{right:36px;top:44%}
.mins{display:flex;gap:60px;align-items:flex-end;margin:16px 0}.mins>div{display:flex;flex-direction:column;gap:14px}.mins span{font-size:19px;color:#5C5C5C}.mins b{color:#111}
.mis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px}.m{height:270px;padding:36px;overflow:hidden}.m>div{width:300px}.m>div svg{width:100%}
.no{position:absolute;top:14px;right:14px;width:44px;height:44px;border-radius:50%;background:#C2410C;color:#fff;display:grid;place-items:center;font-weight:700}
.retype{font-family:Georgia,serif;font-style:italic;font-size:76px;color:#E0AE00;width:auto!important}
/* palette */
.pal{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}.pal2{display:grid;grid-template-columns:repeat(5,1fr);gap:18px;margin-top:22px}
.sw{border-radius:24px;padding:24px;height:200px;display:flex;flex-direction:column;justify-content:space-between;border:2px solid #111}
.sw.big{height:330px;padding:32px}.sw b{display:block;font-family:'Archivo Black';font-weight:400;font-size:24px}.sw.big b{font-size:40px}
.sw span{font-size:16px;opacity:.85;display:block}.sw.big span{font-size:20px}.sw dl{display:grid;grid-template-columns:auto 1fr;gap:0 12px;font-size:15px}.sw.big dl{font-size:20px}.sw dt{font-weight:700;opacity:.7}
.ratio{display:flex;height:40px;border:2px solid #111;border-radius:12px;overflow:hidden;margin-top:26px}.ratio i{display:block}
.pairs{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.pair{border-radius:18px;padding:18px;height:150px;display:flex;flex-direction:column;justify-content:space-between;border:2px solid #111}
.pair b{font-family:'Archivo Black';font-weight:400;font-size:46px;line-height:1}.pair span{font-weight:700;font-size:17px}
.pair em{font-style:normal;font-size:14px;font-weight:700;background:#fff;color:#14532D;border-radius:999px;padding:2px 10px;align-self:flex-start;border:1px solid #111}.pair em.f{color:#C2410C}
/* type */
.types{display:grid;grid-template-columns:1fr 1fr;gap:40px}.tf{border:2px solid #111;border-radius:26px;padding:44px;background:#fff}
.spec{font-size:150px;line-height:1;margin:6px 0 20px;white-space:nowrap}.gl{font-size:28px;line-height:1.4;margin-bottom:22px}.tf p:last-child{color:#5C5C5C;font-size:21px}
.scale{width:100%;border-collapse:collapse}.scale td{padding:16px 0;border-bottom:2px solid #E7E4DA;vertical-align:middle}.scale .scm{width:420px}
.scale .scm b{display:block;font-family:'Archivo Black';font-weight:400;font-size:24px}.scale .scm span{font-size:17px;color:#5C5C5C}
/* devices */
.devs{display:grid;grid-template-columns:repeat(4,1fr);gap:26px}.dev b{display:block;font-family:'Archivo Black';font-weight:400;font-size:26px;text-transform:uppercase;margin-top:18px}.dev p{font-size:19px;color:#5C5C5C;margin-top:6px}
.dv{height:330px;border-radius:22px;border:2px solid #111;position:relative;overflow:hidden;display:grid;place-items:center;padding:24px}.dv.y{background:#FFC700}.dv.chalk{background:#fff}
.dv .stripes{bottom:auto;top:30px}
.spd{width:100%;display:grid;gap:22px}.spd i{display:block;height:26px;border-radius:13px;background:#111}
.hard{background:#FFC700;border:3px solid #111;border-radius:16px;padding:26px 30px;font-family:'Archivo Black';font-size:28px;box-shadow:10px 10px 0 #111}
/* status */
.stat{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}.stc{border:2px solid #111;border-radius:22px;padding:26px;background:#fff}
.bar{display:flex;gap:6px;margin-bottom:22px}.bar i{flex:1;height:10px;border-radius:5px;background:#E7E4DA}.bar i.on{background:#111}.bar i.g{background:#16A34A}
.pill{display:inline-flex;align-items:center;gap:10px;font-weight:700;font-size:20px;padding:8px 18px;border-radius:999px}.pill i{width:12px;height:12px;border-radius:50%}
.stc p{color:#5C5C5C;margin-top:12px;font-size:19px}
.ticket-mini{border:3px solid #111;border-radius:26px;padding:26px;background:#fff;box-shadow:10px 10px 0 #111}.tm-h{display:flex;justify-content:space-between;align-items:center}
.tm-h small{font-weight:700;letter-spacing:.14em;color:#5C5C5C;font-size:15px}.tm-h b{display:block;font-family:'Archivo Black';font-size:38px;font-weight:400}.ticket-mini svg{width:100%;margin-top:12px;background:#F1EFE6;border-radius:16px}
/* ui */
.ui{display:grid;grid-template-columns:1fr 1fr;gap:70px}.btns{display:flex;gap:18px;flex-wrap:wrap}
.b{font-weight:700;font-size:22px;padding:20px 28px;border-radius:16px;border:3px solid #111;background:#111;color:#FFC700;box-shadow:6px 6px 0 #111}.b.y{background:#FFC700;color:#111}.b.gh{background:transparent;color:#111;box-shadow:none}
.inp{border:3px solid #111;border-radius:14px;padding:18px 20px;font-size:21px;color:#8A8A8A;background:#fff;margin-bottom:14px}.inp.focus{color:#111;font-weight:700;box-shadow:0 0 0 5px #FFC700}
.caret{display:inline-block;width:3px;height:24px;background:#111;margin-left:4px;vertical-align:middle}
.sizes{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.sz{border:3px solid #111;border-radius:16px;padding:16px;font-size:17px;color:#5C5C5C;background:#fff}.sz b{display:block;font-family:'Archivo Black';font-weight:400;font-size:24px;color:#111}.sz.on{background:#FFC700;color:#111;box-shadow:6px 6px 0 #111}
.ucard{border:3px solid #111;border-radius:22px;padding:30px;background:#fff;box-shadow:8px 8px 0 #111;max-width:560px}.ucard .ico{display:grid;place-items:center;width:72px;height:72px;border-radius:18px;background:#FFC700;border:3px solid #111}
.ucard h4{font-family:'Archivo Black';font-weight:400;font-size:32px;margin:18px 0 8px}.ucard p{color:#5C5C5C;font-size:20px}
.conf{border:3px solid #111;border-radius:22px;padding:30px;background:#FAFAF7;text-align:center;max-width:560px;box-shadow:8px 8px 0 #111}
.conf .tick{width:84px;height:84px;margin:0 auto 14px;border-radius:22px;background:#FFC700;border:3px solid #111;display:grid;place-items:center;font-size:44px;font-weight:700}
.conf b{display:block;font-family:'Archivo Black';font-weight:400;font-size:28px}.conf .ref{display:inline-block;margin-top:14px;font-family:'Archivo Black';font-size:34px;background:#111;color:#FFC700;border-radius:12px;padding:8px 18px}
/* web */
.web{display:grid;grid-template-columns:1.45fr 1fr;gap:44px;align-items:center}
.browser{border:3px solid #111;border-radius:20px;overflow:hidden;background:#fff;box-shadow:12px 12px 0 #111}.browser img{display:block;width:100%}
.bb{height:46px;background:#111;display:flex;align-items:center;gap:9px;padding:0 18px}.bb i{width:13px;height:13px;border-radius:50%;background:#FFC700}.bb span{margin-left:14px;color:#FAFAF7;font-size:17px;font-weight:600}
.web-side{display:grid;gap:26px}.browser.sm{box-shadow:8px 8px 0 #111}
.phones{display:flex;gap:26px;justify-content:center}.ph{width:300px;border-radius:44px;background:#111;padding:11px;box-shadow:10px 10px 0 rgba(17,17,17,.25)}.ph img{display:block;width:100%;border-radius:34px}
/* van, packaging, kit */
.vanwrap{display:grid;place-items:center;height:640px}.van{width:1500px;height:auto}
.pack{display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center}.boxart svg{width:640px}
.label{background:#fff;border:3px solid #111;border-radius:16px;padding:26px;width:600px;box-shadow:8px 8px 0 #111}
.lb-top{display:flex;justify-content:space-between;align-items:center}.lb-top svg{width:220px;height:auto}.lb-top span{font-family:'Archivo Black';background:#111;color:#FFC700;padding:6px 14px;border-radius:8px;font-size:20px}
.lb-id{font-family:'Archivo Black';font-size:76px;margin:16px 0 10px;letter-spacing:.02em}
.lb-row{display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:center;border-top:2px solid #111;border-bottom:2px solid #111;padding:14px 0}
.lb-row small{font-weight:700;letter-spacing:.14em;font-size:14px;color:#5C5C5C;display:block}.lb-row b{font-size:26px}.lb-row .arr{font-size:40px;font-weight:700}
.lb-bar{font-size:50px;letter-spacing:-6px;margin-top:14px;line-height:1}
.tape{margin-top:40px;background:#FFC700;border-top:3px solid #111;border-bottom:3px solid #111;padding:14px 0;width:760px;overflow:hidden;transform:rotate(-3deg)}
.tp{display:flex;gap:40px;white-space:nowrap}.tp span{display:flex;align-items:center;gap:14px}.tp b{font-family:'Archivo Black';font-weight:400;font-size:30px}.tp em{font-style:normal;font-weight:700;font-size:15px;letter-spacing:.1em}
.kit{display:grid;grid-template-columns:repeat(4,1fr);gap:24px;align-items:end;margin-top:60px}.kit figure{text-align:center;display:grid;justify-items:center}
/* campaigns */
.camp{display:grid;gap:30px}.bill{height:360px;background:#FFC700;border:3px solid #111;border-radius:24px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;padding:0 80px}
.bill h3{font-family:'Archivo Black';font-weight:400;font-size:84px;line-height:.92}.bill p{font-size:24px;font-weight:600;margin-top:18px}
.posts{display:grid;grid-template-columns:repeat(3,1fr);gap:26px}.post{height:290px;border:3px solid #111;border-radius:22px;padding:30px;position:relative;overflow:hidden}
.post h4{font-family:'Archivo Black';font-weight:400;font-size:46px;line-height:.95}.post.py{background:#FFC700}.post.pk{background:#111;color:#FAFAF7}.post.pc{background:#FAFAF7}
.post small{font-weight:700;letter-spacing:.14em;font-size:15px;color:#BDBDBD}.post.pk h4{font-size:54px;margin:8px 0 14px;white-space:nowrap}.post .pill{white-space:nowrap}
.pl{position:absolute;left:30px;bottom:24px;width:200px}.bigsym{position:absolute;right:26px;top:30px}
/* voice + motion */
.vt{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-bottom:34px}.vt div{border-top:6px solid #111;padding-top:14px}.vt b{display:block;font-family:'Archivo Black';font-weight:400;font-size:30px;text-transform:uppercase}.vt span{font-size:19px;color:#5C5C5C}
.voice{width:100%;border-collapse:separate;border-spacing:0 12px}.voice th{text-align:left;font-family:'Archivo Black';font-weight:400;font-size:22px;width:220px}
.voice td{padding:18px 24px;font-size:22px;width:42%}.voice .vyes{background:#FFC700;border:2px solid #111;border-radius:16px 0 0 16px;font-weight:600}.voice .vno{background:#fff;border:2px solid #111;border-left:0;border-radius:0 16px 16px 0;color:#5C5C5C}
.mo{display:grid;grid-template-columns:repeat(3,1fr);gap:30px}.mc{border:2px solid #111;border-radius:22px;padding:28px;background:#fff}
.ms{height:220px;background:#F1EFE6;border-radius:16px;position:relative;display:grid;place-items:center;margin-bottom:20px;overflow:hidden}
.mb{width:90px;height:90px;border-radius:22px;background:#FFC700;border:3px solid #111;box-shadow:8px 8px 0 #111}.spd.sm{position:absolute;left:30px;width:110px;gap:12px}.spd.sm i{height:12px;opacity:.35}
.mc b{font-family:'Archivo Black';font-weight:400;font-size:30px;text-transform:uppercase}.mc p{color:#5C5C5C;font-size:20px;margin-top:6px}
.rules{margin-top:36px;list-style:none;display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.rules li{border-top:6px solid #111;padding-top:12px;font-weight:600}
.back{height:100%;display:grid;place-items:center;align-content:center;gap:30px;text-align:center;position:relative}.back p{font-family:'Archivo Black';font-size:48px}.back span{font-size:22px;font-weight:600}
`;
const html = `<!doctype html><html><head><meta charset="utf-8"><title>Movex Brand Guidelines</title><style>${css}</style></head><body>${pages.join("\n")}</body></html>`;
fs.writeFileSync(path.join(BRAND, "guidelines.html"), html);

const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto("file://" + path.join(BRAND, "guidelines.html"), { waitUntil: "load" });
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
const out = path.join(BRAND, "guidelines-pages"); fs.mkdirSync(out, { recursive: true });
const els = await p.$$("section.page");
for (let i = 0; i < els.length; i++) await els[i].screenshot({ path: path.join(out, `page-${String(i + 1).padStart(2, "0")}.png`) });
await p.emulateMedia({ media: "print" });
await p.pdf({ path: path.join(BRAND, "Movex-Brand-Guidelines.pdf"), width: "1920px", height: "1080px", printBackground: true, preferCSSPageSize: true });
await b.close(); console.log("built", els.length, "pages");
