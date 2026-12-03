// render.mjs — renders frames of web/story.js headless (Playwright + Chromium, WebGL via SwiftShader/ANGLE).
// Usage:
//   node render.mjs stills/check "5,40,90,120"        look-check stills (PDF Step 11)
//   node render.mjs frames "0-1799"                   full render (PDF Step 12), one JPEG per frame: frames/00000.jpg ...
//   node render.mjs stills/thumb "300,812,1500"       thumbnails (PDF Step 16)
// Env: RESUME=1 (skip frames already on disk) · STORY=story.js · SCALE=1 (0.5 = fast half-res stills)
//      QUALITY=95 (jpeg) · POST=0 (no ink/lens/grade, debug) · INK=0 (no ink, debug) · MSAA=4 (keep 4: 0 disables lens blur) · GPU=1 (try the host GPU instead of SwiftShader)
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(HERE, "web");
const [outArg, spec] = process.argv.slice(2);
if (!outArg || !spec) { console.error('usage: node render.mjs <outDir> "<f,f,a-b,...>"'); process.exit(2); }
const out = path.resolve(HERE, outArg);
const frames = [];
for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
  const m = part.match(/^(\d+)-(\d+)$/);
  if (m) for (let f = +m[1]; f <= +m[2]; f++) frames.push(f); else frames.push(+part);
}
if (frames.some((f) => !Number.isInteger(f) || f < 0)) { console.error("bad frame list:", spec); process.exit(2); }
const env = process.env, RESUME = env.RESUME === "1", STORY = env.STORY || "story.js", SCALE = env.SCALE || "1";
const QUALITY = (+(env.QUALITY || 95)) / 100, POST = env.POST === "0" ? "0" : "1", MSAA = env.MSAA || "4";
fs.mkdirSync(out, { recursive: true });
const name = (f) => path.join(out, String(f).padStart(5, "0") + ".jpg");
const todo = RESUME ? frames.filter((f) => !fs.existsSync(name(f))) : frames;
if (!todo.length) { console.log("nothing to render (all frames exist)"); process.exit(0); }

// static file server for web/ (ES modules need http, not file://)
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json" };
const server = http.createServer((req, res) => {
  const p = path.normalize(path.join(WEB, decodeURIComponent(req.url.split("?")[0])));
  if (!p.startsWith(WEB) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream", "cache-control": "no-store" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const args = env.GPU === "1" ? ["--use-gl=angle", "--use-angle=gl", "--ignore-gpu-blocklist"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const browser = await chromium.launch({ args: [...args, "--disable-dev-shm-usage"] });
let errors = 0;
const done = async (code) => { await browser.close().catch(() => {}); server.close(); process.exit(code); };
try {
  const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") { const t = m.text(); if (!/GPU stall|ReadPixels|Automatic fallback to software WebGL/.test(t)) console.log(`[browser ${m.type()}]`, t.slice(0, 400)); } });
  page.on("pageerror", (e) => { errors++; console.log("[page error]", e.message); });
  const url = `http://127.0.0.1:${port}/index.html?story=${encodeURIComponent(STORY)}&scale=${SCALE}&post=${POST}&msaa=${MSAA}&ink=${env.INK === "0" ? "0" : "1"}`;
  await page.goto(url);
  await page.waitForFunction(() => window.engineReady || (window.engineErrors && window.engineErrors.length), null, { timeout: 300000 });
  const errs = await page.evaluate(() => window.engineErrors);
  if (errs.length) { console.error("ENGINE FAILED TO START:\n" + errs.join("\n")); await done(1); }
  const info = await page.evaluate(() => window.engineInfo);
  // work/shots.json for sheet.py / qa.py (format of the engine's short_qa.py)
  fs.mkdirSync(path.join(HERE, "work"), { recursive: true });
  const fl = info.FLASHES;
  fs.writeFileSync(path.join(HERE, "work", "shots.json"), JSON.stringify({ shots: info.SHOTS, flash: fl[0] || undefined, xfade: info.XFADES, planned: [...info.PLANNED, ...fl.slice(1)] }, null, 1));
  console.log(`engine ready: ${info.RW}x${info.RH} (story ${info.W}x${info.H}, TOTAL ${info.TOTAL}) — ${todo.length} frame(s) -> ${path.relative(HERE, out) || "."}`);
  const t0 = Date.now();
  for (let i = 0; i < todo.length; i++) {
    const f = todo[i], t1 = Date.now();
    const url64 = await page.evaluate(([f, q]) => window.renderFrame(f, q), [f, QUALITY]);
    const after = await page.evaluate(() => window.engineErrors.length);
    if (after) { console.error(`frame ${f} FAILED:\n` + (await page.evaluate(() => window.engineErrors.join("\n")))); await done(1); }
    fs.writeFileSync(name(f), Buffer.from(url64.split(",")[1], "base64"));
    const el = (Date.now() - t0) / 1000, per = el / (i + 1), eta = per * (todo.length - i - 1);
    if (todo.length <= 20 || i % 10 === 0 || i === todo.length - 1)
      console.log(`frame ${f}  ${((Date.now() - t1) / 1000).toFixed(1)}s   [${i + 1}/${todo.length}]  avg ${per.toFixed(1)}s/f  ETA ${(eta / 60).toFixed(1)} min`);
  }
  console.log(`done: ${todo.length} frames in ${((Date.now() - t0) / 60000).toFixed(1)} min${errors ? `, ${errors} page errors` : ""}`);
  await done(errors ? 1 : 0);
} catch (e) { console.error("RENDER FAILED:", e.message); await done(1); }
