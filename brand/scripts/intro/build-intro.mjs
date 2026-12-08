// Movex logo intro: renders frame by frame with Playwright, encodes MP4 with ffmpeg.
// Run from brand/scripts/intro:  node build-intro.mjs OUTDIR
// Story (3.8 s, then holds): stripes wipe in -> parcel slides in -> arrow pushes through ->
// speed lines streak out -> MOVEX revealed left to right -> "Book it. Track it. Done." rises.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = path.resolve(process.argv[2] || "out"); fs.mkdirSync(OUT, { recursive: true });
const W = JSON.parse(fs.readFileSync("../word.json"));
const FONTS = path.resolve("../../../static/fonts");
const TOTAL = 3800, FPS = 60;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:700;src:url("file://${FONTS}/inter-latin-700-normal.woff2")}
html,body{margin:0;overflow:hidden}svg{display:block}</style></head><body><svg id="v" xmlns="http://www.w3.org/2000/svg"></svg>
<script>
const P=Object.fromEntries(location.hash.slice(1).split("&").map(s=>s.split("="))),W=+P.w,H=+P.h,portrait=H>W;
const NS="http://www.w3.org/2000/svg",svg=document.getElementById("v");svg.setAttribute("width",W);svg.setAttribute("height",H);svg.setAttribute("viewBox","0 0 "+W+" "+H);
const el=(t,a={},p=svg,h)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(h)e.innerHTML=h;p.appendChild(e);return e};
const anims=[];const A=(n,k,start,dur,ease="linear",o)=>{if(o){n.style.transformBox=o.box||"fill-box";n.style.transformOrigin=o.o}const a=n.animate(k,{delay:start,duration:dur,easing:ease,fill:"both"});a.pause();anims.push(a);return a};
window.seek=t=>anims.forEach(a=>a.currentTime=t);
const OUT="cubic-bezier(.2,.9,.3,1)",SNAP="cubic-bezier(.3,1.4,.5,1)";
el("rect",{width:W,height:H,fill:"#FFC700"});
// Danfo stripes along the bottom
const sh=portrait?30:26, sg=portrait?22:18;
const s1=el("rect",{x:0,y:H-sh*2-sg,width:W,height:sh,fill:"#111"}),s2=el("rect",{x:0,y:H-sh,width:W,height:sh,fill:"#111"});
// lock-up group (symbol on 128x112 grid, word path baseline 100)
const g=el("g");const sym=el("g",{},g);
const lines=[[0,46,24],[8,62,18],[4,78,22]].map(([x,y,w])=>el("rect",{x,y,width:w,height:9,rx:4.5,fill:"#111"},sym));
const boxG=el("g",{},sym);el("defs",{},boxG,'<clipPath id="bx"><rect x="34" y="14" width="88" height="88" rx="16"/></clipPath>');
el("rect",{x:34,y:14,width:88,height:88,rx:16,fill:"#111"},boxG);
const tape=el("g",{fill:"#FFC700"},boxG,'<rect x="34" y="34" width="88" height="5"/><rect x="72" y="14" width="12" height="22"/>');
const arrowWrap=el("g",{"clip-path":"url(#bx)"},boxG);const arrow=el("path",{d:"M50 56 H86 V45 L109 64 L86 83 V72 H50 Z",fill:"#FFC700",stroke:"#FFC700","stroke-width":2,"stroke-linejoin":"round"},arrowWrap);
const wordG=el("g",{},g);el("defs",{},wordG,'<clipPath id="wc"><rect id="wcr" x="0" y="0" width="440" height="140"/></clipPath>');
const word=el("path",{d:${JSON.stringify(W.d)},fill:"#111","clip-path":"url(#wc)"},wordG);
const tag=el("text",{"text-anchor":"middle","font-family":"Inter","font-weight":700,fill:"#111"});tag.textContent="Book it. Track it. Done.";
// layout
let tagY;
if(!portrait){const s=1.9,ss=1.12*s,sy=65.6-58*1.12,wx=122*1.12+22-6,lw=(wx+415)*s,x0=(W-lw)/2,y0=H/2-65.6*s-40;
  sym.setAttribute("transform","translate(0 "+(sy*s)+") scale("+ss+")");wordG.setAttribute("transform","translate("+(wx*s)+" 0) scale("+s+")");g.setAttribute("transform","translate("+x0+" "+y0+")");
  tagY=y0+(100+64)*s+20;tag.setAttribute("font-size",44);}
else{const ss=4.4,sw=128*ss,ws=(W*0.78)/411;sym.setAttribute("transform","translate("+((W-sw)/2)+" 0) scale("+ss+")");
  wordG.setAttribute("transform","translate("+((W-411*ws)/2-4*ws)+" "+(112*ss+70-31.2*ws)+") scale("+ws+")");
  const total=112*ss+70+69*ws, y0=(H-total)/2-(H>1500?60:40);g.setAttribute("transform","translate(0 "+y0+")");tagY=y0+total+110;tag.setAttribute("font-size",46);}
tag.setAttribute("x",W/2);tag.setAttribute("y",tagY);
// timeline
A(s1,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],0,450,OUT,{o:"0 50%"});
A(s2,[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],120,450,OUT,{o:"0 50%"});
A(boxG,[{opacity:0,transform:"translateX(-40px)"},{opacity:1,transform:"none",offset:.7},{transform:"translateX(2px)",offset:.85},{transform:"none"}],350,380,OUT);
A(tape,[{opacity:0},{opacity:1}],600,150,"ease-out");
A(arrow,[{transform:"translateX(-100px)"},{transform:"none"}],700,320,SNAP);
lines.forEach((l,i)=>A(l,[{opacity:0,transform:"scaleX(0)"},{opacity:1,transform:"scaleX(1)"}],920+i*70,260,OUT,{o:"100% 50%"}));
A(document.getElementById("wcr"),[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],1250,520,OUT,{o:"0 0",box:"fill-box"});
A(tag,[{opacity:0,transform:"translateY(14px)"},{opacity:1,transform:"none"}],1950,380,OUT);
window.ready=document.fonts.ready.then(()=>true);
</script></body></html>`;
fs.writeFileSync("intro.html", html);

const b = await chromium.launch();
for (const [w, h, tag] of [[1920, 1080, "16x9"], [1080, 1350, "4x5"], [1080, 1920, "9x16"]]) {
  const dir = path.join(OUT, `frames-${tag}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(`file://${path.resolve("intro.html")}#w=${w}&h=${h}`); await p.evaluate(() => window.ready); await p.waitForTimeout(150);
  const n = Math.round(TOTAL / 1000 * FPS) + 1;
  for (let i = 0; i < n; i++) { await p.evaluate((t) => window.seek(t), i * 1000 / FPS); await p.screenshot({ path: path.join(dir, `f${String(i).padStart(4, "0")}.png`) }); }
  await p.close();
  const mp4 = path.join(OUT, `Movex_logo-intro_${tag}.mp4`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"), "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4]);
  for (const t of [0.6, 1.0, 1.5, 3.7]) execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(t), "-i", mp4, "-frames:v", "1", "-vf", "scale=480:-1", path.join(OUT, `check-${tag}-${t}.png`)]);
  fs.rmSync(dir, { recursive: true, force: true }); console.log(tag, n, "frames");
}
await b.close();
