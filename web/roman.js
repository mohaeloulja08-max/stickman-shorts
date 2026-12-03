
// ===================== roman.js — base cast file (appended to toonbase.js by build.sh -> toon.js) =====================
// PDF Step 9: "Extend the base cast file with new outfits for your story's characters", then `bash build.sh`
// (= cat web/toonbase.js web/roman.js > web/toon.js). This file shares toonbase's module scope (Pen, bodyFront,
// bodySide, headBlob, INK, mix, shade ... are in scope here).
//
// STICKMAN STYLE (PDF): pure WHITE bean head with uneven plum/navy outline, minimal black face marks, NO nose,
// outfit = body blob in flat colour, thin BLACK stick arms/legs, black dot hands, NO shoes.
// Design canvas 600 x 1000 units, soles at y = 975, character faces screen-RIGHT in the side view
// (main.js mirrors the card when facing < 0).

export const STICK = "#1a1a2e";     // limb colour (PDF: dark #1a1a2e)
export const HEAD_WHITE = "#ffffff"; // PDF: pure stark white, never cream / skin

/** PDF outfit fields: tunic | jacket (body colour), dress (bell body), cape, helmet, crest, armor, spear, shield,
 *  tie, pocket, glasses, opts.splat (egg on face 0..1), hat (toonbase hats: "shako" | "shako_tall" | "cap" | "hair" | "bonnet" | "tophat"), hair, cap, build ("adult"|"stout"|"kid"),
 *  moustache, belt, buttons, sash, sword. */
export const OUTFITS = {
  hero: { tunic: "#b8322f", cape: "#8f2228", helmet: true, armor: true, spear: true, shield: true },
  // Add new outfits for your story's characters
  // --- The Chocolate Bar That Invented The Microwave (1945 Raytheon lab) ---
  percy: { tunic: "#e8edf0", tie: "#8c2f39", hat: "hair", hair: "#6b4a2b", pocket: true },          // lab coat + tie
  coworker: { tunic: "#7fa6c9", glasses: true, hat: "hair", hair: "#2f2620", tie: "#2f3e5c" },       // shirt, glasses
  mom: { tunic: "#d9644a", dress: "#d9644a", hat: "hair", hair: "#3b2a20" },
  dad: { tunic: "#3f8f6b", hat: "hair", hair: "#1f1a18" },
  // --- The Bear Who Joined The Army (Polish II Corps, 1943-1947) ---
  pol1: { tunic: "#8f8350", beret: "#5d4a30", buttons: "#c9b26a" },
  pol2: { tunic: "#7f7a4a", beret: "#5d4a30", moustache: "#5a3b22", buttons: "#c9b26a" },
  pol3: { tunic: "#9a8c5c", beret: "#5d4a30", build: "stout", buttons: "#c9b26a" },
  officer: { tunic: "#2b3d63", peaked: "#f3f1ea", buttons: "#e0bd55", moustache: "#3a2a20" },
  vet1: { tunic: "#7a5a44", beret: "#5d4a30", moustache: "#b9b9b9", tie: "#8c2f39" },
  vet2: { tunic: "#4f6b62", beret: "#5d4a30", build: "stout", tie: "#d0a84a" },
  villager: { tunic: "#3f6fb5", hat: "hair", hair: "#5a3b2a" },
  lady: { tunic: "#7b5ac9", dress: "#c25a7a", hat: "bonnet" },
  kid: { tunic: "#f08a2c", hat: "cap", cap: "#e2453c", build: "kid" },
};

const RB = { adult: { a: 118, torso: 1.1, legs: 1.4 }, stout: { a: 118, torso: 1.15, legs: 1.32 }, kid: { a: 112, torso: 0.85, legs: 1.0 } };

/** PDF outfit -> toonbase Outfit (white head, black stick limbs, black "no shoe" feet) */
export const toOutfit = (O) => ({
  jacket: O.tunic ?? O.jacket ?? "#888888", pants: O.pants ?? STICK, boots: STICK, limbs: O.limbs ?? STICK,
  skin: HEAD_WHITE, hat: O.helmet ? null : (O.hat ?? null), hair: O.hair, cap: O.cap, dress: O.dress, belt: O.belt ?? (O.armor ? "#c9a24a" : null),
  buttons: O.buttons, sash: O.sash, sword: O.sword, moustache: O.moustache, build: O.build ?? "adult",
});

/** approximate head centre / torso box (design units) for overlays; mirrors toonbase's body maths (stand pose) */
const frame = (o, seed, facing) => {
  const Bd = RB[o.build ?? "adult"], H = headBlob(seed, Bd.a, facing), HH = 2 * H.b;
  const torsoBot = 975 - Bd.legs * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b;
  return { a: H.a, b: H.b, HH, hc, chin, torsoBot, u: (2 * H.a) / 100 };
};

const helmet = (p, x, F, crest) => {
  const { a, b, hc, u } = F, top = [];
  for (let i = 0; i <= 24; i++) { const t = Math.PI + (Math.PI * i) / 24; top.push([x + 1.06 * a * Math.cos(t), hc - 0.32 * b + 0.86 * b * Math.sin(t)]); }
  if (crest) p.poly([[x - 0.55 * a, hc - 1.05 * b], [x - 0.25 * a, hc - 1.55 * b], [x + 0.25 * a, hc - 1.6 * b], [x + 0.6 * a, hc - 1.1 * b]], crest, 4 * u);
  p.poly(top, "#b9bec4", 5 * u);
  p.stroke([[x - 1.08 * a, hc - 0.32 * b], [x + 1.08 * a, hc - 0.32 * b]], 6 * u, INK);
};

/** soft military beret, flopped to one side; (x, hc) head centre, a/b head half sizes */
export const beret = (p, x, hc, a, b, u, col) => {
  const y = hc - 0.52 * b, pts = [];
  for (let i = 0; i <= 30; i++) { const t = Math.PI + (Math.PI * i) / 30, k = 1 + 0.16 * Math.max(0, Math.cos(t)); pts.push([x + 1.0 * a * k * Math.cos(t), y - (0.62 - 0.16 * Math.cos(t)) * b * Math.sin(-t)]); }
  pts.push([x + 1.12 * a, y + 0.1 * b], [x + 0.8 * a, y + 0.12 * b], [x - 0.8 * a, y + 0.12 * b]);
  p.poly(pts, col, 4.5 * u);
  p.stroke([[x - 0.9 * a, y + 0.08 * b], [x + 0.9 * a, y + 0.08 * b]], 6.5 * u, INK);
  p.dot(x - 0.36 * a, y - 0.2 * b, 6.5 * u, INK); p.dot(x - 0.36 * a, y - 0.2 * b, 4.6 * u, "#e8e4da");
};

/** draw one stickman on a Pen. opts: view "front"|"side", plus toonbase opts (phase, expr, mode, blink, look, wave, ...) */
export const drawChar = (p, who, opts = {}) => {
  const O = typeof who === "string" ? OUTFITS[who] : who;
  if (!O) throw new Error("unknown outfit: " + who);
  const o = toOutfit(O), seed = opts.seed ?? 1, side = opts.view === "side";
  const F = frame(o, seed, side ? 1 : (opts.facing ?? 0)), x = side ? 304 : 300, { u, HH } = F;
  if (O.cape) {
    const sh = F.chin + 0.12 * HH, bot = F.torsoBot + 0.25 * HH, w = side ? 0.5 * F.a : 0.95 * F.a, cx = side ? x - 0.55 * F.a : x;
    p.poly([[cx - 0.6 * w, sh], [cx + 0.6 * w, sh], [cx + w, bot], [cx - w, bot]], O.cape, 5 * u);
  }
  if (O.spear) {
    const sx = side ? x + 0.9 * F.a : x + 1.35 * F.a;
    p.stroke([[sx, 975 - 10 * u], [sx, F.hc - 1.9 * F.b]], 4.5 * u, "#6b4a2b");
    p.poly([[sx - 7 * u, F.hc - 1.9 * F.b], [sx, F.hc - 2.5 * F.b], [sx + 7 * u, F.hc - 1.9 * F.b]], "#c9ced4", 3 * u);
  }
  let grip = null;   // hand position of prop "hold": the object is redrawn over the tie/pocket below
  if (opts.held && opts.prop === "hold") { const h = opts.held; opts = { ...opts, held: (q, hx, hy, hu) => { grip = () => { h(q, hx, hy, hu); q.dot(hx, hy, 5.5 * hu); }; h(q, hx, hy, hu); } }; }
  if (side) bodySide(p, o, opts); else bodyFront(p, o, opts);
  if (O.helmet) helmet(p, x, F, O.crest ?? (O.cape ?? null));
  if (O.beret) beret(p, side ? x + 4 * u : x, F.hc, F.a, F.b, u, O.beret);
  if (O.peaked) {
    const y = F.hc - 0.5 * F.b, a = F.a;
    p.poly([[x - 0.8 * a, y - 8 * u], [x - 1.12 * a, y - 0.62 * F.b], [x - 0.3 * a, y - 0.9 * F.b], [x + 0.4 * a, y - 0.9 * F.b], [x + 1.12 * a, y - 0.62 * F.b], [x + 0.8 * a, y - 8 * u]], O.peaked, 4.5 * u);
    p.poly([[x - 0.82 * a, y - 10 * u], [x + 0.82 * a, y - 10 * u], [x + 0.84 * a, y + 3 * u], [x - 0.84 * a, y + 3 * u]], "#22304f", 4 * u);
    p.poly([[x - 0.8 * a, y + 2 * u], [x + 0.8 * a, y + 2 * u], [x + 0.6 * a, y + 14 * u], [x - 0.6 * a, y + 14 * u]], "#1a1a22", 3.5 * u);
    p.dot(x, y - 4 * u, 5 * u, "#e0bd55");
  }
  if (O.tie && !side) {   // tie down the chest
    const ty = F.chin + 0.06 * HH;
    p.poly([[x - 9 * u, ty], [x + 9 * u, ty], [x + 6 * u, ty + 12 * u], [x, ty + 0.62 * HH], [x - 6 * u, ty + 12 * u]], O.tie, 3.5 * u);
  }
  if (O.pocket && !side) { p.poly([[x + 0.32 * F.a, F.chin + 0.3 * HH], [x + 0.62 * F.a, F.chin + 0.3 * HH], [x + 0.6 * F.a, F.chin + 0.5 * HH], [x + 0.34 * F.a, F.chin + 0.5 * HH]], null, 3 * u); p.stroke([[x + 0.4 * F.a, F.chin + 0.26 * HH], [x + 0.4 * F.a, F.chin + 0.36 * HH]], 3 * u, "#3b5a8c"); }
  if (grip) grip();
  const eyeY = F.hc + (opts.eyeDy ?? 0.12) * F.b, eyeDx = (opts.eyeSpread ?? 0.26) * F.a;
  if (O.glasses) {
    const gx = side ? [x + 0.45 * F.a] : [x - eyeDx, x + eyeDx], gr = 0.21 * F.a;
    gx.forEach((cx) => p.ell(cx, eyeY, gr, gr * 0.85, null, 4 * u));
    if (!side) p.stroke([[gx[0] + gr, eyeY], [gx[1] - gr, eyeY]], 4 * u);
  }
  if (opts.splat) {   // raw egg on the face: white splat + yolk + drips (opts.splat 0..1 = how much)
    const k = opts.splat, cx = x + (side ? 0.35 * F.a : 0.1 * F.a), cy = F.hc + 0.1 * F.b, pts = [];
    const lobe = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));   // one smooth outline: wobbly blob + runny drips
    for (let i = 0; i < 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      const r = (0.5 + 0.06 * Math.sin(3 * t + 0.6) + 0.05 * Math.sin(5 * t + 2)) * F.a * k, dr = (0.2 * lobe(t, 1.15, 0.2) + 0.36 * lobe(t, 1.72, 0.17) + 0.16 * lobe(t, 2.3, 0.2)) * F.a * k;
      pts.push([cx + r * Math.cos(t), cy + 0.8 * r * Math.sin(t) + dr]);
    }
    p.poly(pts, "#fffdf2", 3 * u);
    p.ell(cx + 0.08 * F.a, cy - 0.02 * F.b, 0.2 * F.a * k, 0.18 * F.a * k, "#f6b21b", 3 * u);
  }
  if (opts.extra) opts.extra(p, { ...F, x, side });   // story overlay on the body (design units; F = head/torso metrics)
  if (O.shield) {
    const scx = side ? x + 0.45 * F.a : x - 0.95 * F.a, scy = F.chin + 0.55 * F.HH;
    p.ell(scx, scy, side ? 0.32 * F.a : 0.55 * F.a, 0.62 * F.HH, O.shieldCol ?? O.cape ?? "#b8322f", 5 * u);
    p.dot(scx, scy, 7 * u, "#e8c45a");
  }
};

// ===================== the bear (Wojtek) =====================
// Same design canvas as the cast (600 x 1000, soles at y = 975), same ink, flat fur colour. Drawn through ctx.char({ draw }).
const FUR = "#a5693a", FUR_D = "#7c4a27", MUZ = "#e0b985", BELLY = "#bd8350", NOSE = "#2a1a1e";
const pawLine = (p, pts, w, col = FUR) => p.line(pts.length === 3 ? curve(pts[0], pts[1], pts[2]) : pts, col, w);
const oval = (cx, cy, a, b, o = {}) => blobPts(cx, cy, { a, b, nTop: 2, nBot: 2.15, egg: 0, asym: 0, rot: 0, noise: 0.008, seed: 5, ...o });
const solid = (p, pts, col, ow = 11) => { p.gradFill(pts, col, mul(col, SH_CLOTH), DEF_LIGHT, 0.4); p.inkRing(pts, ow, thickAngle(DEF_LIGHT)); };

/** bear head, front. R = half width; o: expr, look, blink, beret, wet, chew */
const bearHead = (p, x, y, R, o) => {
  const u = R / 50, b = 0.88 * R, F = FACE[o.expr ?? "neutral"], lid = lidOf(o.blink), lk = o.look ?? 0;
  for (const s of [-1, 1]) { p.ell(x + s * 0.74 * R, y - 0.72 * R, 0.31 * R, 0.31 * R, FUR, 4.6 * u); p.ell(x + s * 0.72 * R, y - 0.69 * R, 0.16 * R, 0.16 * R, FUR_D, 0); }
  solid(p, oval(x, y, R, b, { egg: 0.07 }), FUR, 4.8 * u);
  const my = y + 0.36 * R + (o.chew ?? 0) * 2 * u;
  p.ell(x + 2 * u * lk, my, 0.5 * R, 0.37 * R, MUZ, 0);
  const ey = y - 0.14 * R;
  for (const s of [-1, 1]) {
    const ex = x + s * 0.42 * R + 1.5 * u * lk, k = eyeKind(F.eye[s > 0 ? 1 : 0], lid);
    eye(p, k, ex, ey, u, s, lk, FUR);
    const [dI, dO] = F.brow; taper(p, [ex - s * 7 * u, ey - 16 * u + dI * u], [ex + s * 8 * u, ey - 16 * u + dO * u], 5 * u, 2.5 * u);
  }
  p.ell(x + 3 * u * lk, my - 0.2 * R, 0.17 * R, 0.12 * R, NOSE, 0); p.ell(x + 3 * u * lk - 3 * u, my - 0.24 * R, 2.4 * u, 1.5 * u, "rgba(255,255,255,.75)", 0);
  p.stroke([[x + 3 * u * lk, my - 0.1 * R], [x + 2 * u * lk, my - 0.01 * R]], 2.8 * u);
  mouth(p, F.mouth, x + 2 * u * lk, my + 0.09 * R, u, 0.9);
  if (o.beret) beret(p, x, y - (o.beretDy ?? 0), 0.82 * R, 0.95 * R, u * 0.9, "#5d4a30");
};

const bearMetrics = { adult: { hy: 262, R: 128, ty: 610, ta: 178, tb: 272, leg: 800, sh: 455, w: 64 }, cub: { hy: 430, R: 172, ty: 760, ta: 150, tb: 178, leg: 850, sh: 665, w: 54 } };
/** arm end points for named poses (design units, right side; mirrored for the left) */
const bearArm = (M, name) => {
  const X = M.ta, S = [X * 0.78, M.sh];
  return { hang: [S, [X + 42, M.sh + 120], [X + 18, M.sh + 235]], up: [S, [X + 70, M.sh - 30], [X + 62, M.sh - 190]], salute: [S, [X + 75, M.sh - 40], [M.R * 0.92, M.hy - 0.52 * M.R]],
    hold: [S, [X + 38, M.sh + 120], [X * 0.32, M.sh + 105]], mouth: [S, [X + 60, M.sh + 60], [M.R * 0.42, M.hy + 0.78 * M.R]], hug: [S, [X + 60, M.sh + 80], [12, M.sh + 120]], lap: [S, [X + 36, M.sh + 130], [X * 0.55, M.sh + 215]] }[name];
};
/** upright bear, front view. o: kind "adult"|"cub", pose "stand"|"sit", L/R arm pose names, phase (walk), part "all"|"arms",
 *  beret, stripes 0..1, held(p, hx, hy) (right paw), tilt (deg, head) + bearHead opts */
export const bearFront = (p, o = {}) => {
  const M = bearMetrics[o.kind ?? "adult"], x = 300, sit = o.pose === "sit", w = M.w;
  const pose = (n) => Array.isArray(n) ? bearArm(M, n[0]).map((q, i) => lerp2(q, bearArm(M, n[1])[i], n[2])) : bearArm(M, n ?? "hang");
  const arm = (s, name) => { const A = pose(name).map(([ax, ay]) => [x + s * ax, ay]); pawLine(p, A, w); p.dot(A[2][0], A[2][1], w * 0.64); p.dot(A[2][0], A[2][1], w * 0.5, FUR_D); return A[2]; };
  const drawArms = () => {
    const l = arm(-1, o.L), r = arm(1, o.R);
    if (o.held) { o.held(p, r[0], r[1]); for (const d of [-14, 0, 14]) p.stroke([[r[0] + d - 6, r[1] - 6], [r[0] + d - 9, r[1] + 10]], 15, FUR_D); }
    if (o.stripes) { const k = o.stripes, sx = x - M.ta * 1.07, sy = M.sh + 74; for (let i = 0; i < 2; i++) p.poly([[-40, 0], [0, 22], [40, 0], [40, 17], [0, 39], [-40, 17]].map(([a, b]) => [sx + a * k, sy + (b + i * 30 - 18) * k]), "#f2d05a", 6); }
    return [l, r];
  };
  p.rot = null;
  if (o.part === "arms") { drawArms(); return; }
  if (!sit) for (const s of [-1, 1]) {
    const up = o.phase === undefined ? 0 : Math.max(0, Math.sin(2 * Math.PI * (o.phase + (s > 0 ? 0.5 : 0)))) * 46;
    pawLine(p, [[x + s * M.ta * 0.5, M.leg], [x + s * M.ta * 0.56, 930 - up]], w * 1.2); p.ell(x + s * M.ta * 0.62, 945 - up, w * 0.86, 27, FUR_D, 10);
  }
  solid(p, oval(x, M.ty, M.ta, M.tb, { egg: 0.16 }), FUR);
  p.ell(x, M.ty + M.tb * 0.2, M.ta * 0.62, M.tb * 0.58, BELLY, 0);
  if (sit) for (const s of [-1, 1]) { const fx = x + s * M.ta * 0.95, fy = 900; pawLine(p, [[x + s * M.ta * 0.6, 855], [fx, fy]], w * 1.3); p.ell(fx, fy, w * 0.86, w * 0.95, FUR, 10); p.ell(fx, fy + 10, w * 0.4, w * 0.36, MUZ, 0); for (const d of [-1, 0, 1]) p.dot(fx + d * w * 0.36, fy - w * 0.42 + Math.abs(d) * 7, w * 0.13, MUZ); }
  const under = ["hold", "lap", "hang"], nm = (n) => Array.isArray(n) ? (n[2] > 0.5 ? n[1] : n[0]) : n ?? "hang";
  const head = () => { p.rot = o.tilt ? [rad(o.tilt), x, M.hy + M.R * 0.8] : null; bearHead(p, x, M.hy, M.R, o); p.rot = null; };
  if (under.includes(nm(o.L)) && under.includes(nm(o.R))) { if (o.part !== "noarms") drawArms(); head(); } else { head(); if (o.part !== "noarms") drawArms(); }
  if (o.extra) o.extra(p, { x, ...M });
};

/** bear head in profile, facing right */
const bearHeadSide = (p, x, y, R, o) => {
  const u = R / 50, F = FACE[o.expr ?? "neutral"], lid = lidOf(o.blink);
  const ea = o.beret ? -0.72 : -0.3, eb = o.beret ? -0.56 : -0.84;
  p.ell(x + ea * R, y + eb * R, 0.3 * R, 0.31 * R, FUR, 4.6 * u); p.ell(x + (ea + 0.02) * R, y + (eb + 0.04) * R, 0.15 * R, 0.16 * R, FUR_D, 0);
  solid(p, oval(x + 0.82 * R, y + 0.26 * R, 0.5 * R, 0.33 * R, { rot: 0.08 }), MUZ, 4.6 * u);
  solid(p, oval(x, y, R * 0.94, 0.87 * R), FUR, 4.8 * u);
  p.ell(x + 0.72 * R, y + 0.28 * R, 0.5 * R, 0.29 * R, MUZ, 0, 0, 360, 4);
  const ex = x + 0.44 * R, ey = y - 0.16 * R; eye(p, eyeKind(F.eye[1], lid), ex, ey, u, 1, 0.6, FUR); taper(p, [ex + 9 * u, ey - 16 * u + F.brow[0] * u], [ex - 7 * u, ey - 16 * u + F.brow[1] * u], 5 * u, 2.5 * u);
  p.ell(x + 1.24 * R, y + 0.1 * R, 0.14 * R, 0.12 * R, NOSE, 0);
  mouth(p, F.mouth, x + 0.86 * R, y + 0.42 * R, u, 0.6);
  if (o.beret) beret(p, x - 0.04 * R, y, 0.8 * R, 0.95 * R, u * 0.9, "#5d4a30");
};
/** upright bear walking right, seen from the side. o: phase, carry (true: arms forward), held(p, x, y) drawn between the paws */
export const bearSide = (p, o = {}) => {
  const x = 265, ph = o.phase ?? 0, w = 66, hip = [x - 4, 790]; p.rot = null;
  const leg = (q, col) => { const c = ((ph + q) % 1 + 1) % 1, st = c < 0.5, s = st ? c / 0.5 : (c - 0.5) / 0.5, d = o.phase === undefined ? (q ? -18 : 22) : st ? 85 - 170 * s : -85 + 170 * s, h = o.phase === undefined || st ? 0 : 52 * Math.sin(Math.PI * s); pawLine(p, [hip, [hip[0] + d * 0.6 + 16, 862 - h * 0.6], [hip[0] + d, 925 - h]], w * 1.15, col); p.ell(hip[0] + d + 18, 944 - h, w * 0.9, 27, FUR_D, 10); };
  const sw = o.phase === undefined ? 0 : Math.sin(2 * Math.PI * ph);
  const arm = (far) => { const S = [x + 34, 470]; const A = o.carry ? [S, [x + 70, 610 + (far ? -14 : 0)], [x + 205, 602 + (far ? -14 : 0)]] : [S, [x + 40 + 26 * sw * (far ? 1 : -1), 590], [x + 52 + 85 * sw * (far ? 1 : -1), 690]]; pawLine(p, A, w, far ? FUR_D : FUR); p.dot(A[2][0], A[2][1], w * 0.62); p.dot(A[2][0], A[2][1], w * 0.48, FUR_D); };
  leg(0.5, FUR_D); arm(true);
  p.ell(x - 168, 770, 30, 28, FUR, 10);
  leg(0, FUR);
  solid(p, oval(x, 610, 162, 262, { egg: 0.14, rot: 0.05 }), FUR);
  p.ell(x + 74, 660, 62, 150, BELLY, 0, 0, 360, 3);
  bearHeadSide(p, x + 34, 268, 122, o);
  if (o.held) o.held(p, x + 205, 570);
  arm(false);
};

/** wooden ammunition crate centred on (x, y) */
export const crate = (p, x, y, w, h, ol = 9) => {
  p.poly([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], "#c69a5b", ol);
  for (const t of [-0.17, 0.17]) p.stroke([[x - w / 2, y + t * h], [x + w / 2, y + t * h]], ol * 0.4, "#8a6233");
  for (const s of [-1, 1]) p.poly([[x + s * w * 0.34 - w * 0.05, y - h / 2], [x + s * w * 0.34 + w * 0.05, y - h / 2], [x + s * w * 0.34 + w * 0.05, y + h / 2], [x + s * w * 0.34 - w * 0.05, y + h / 2]], "#a67a40", ol * 0.5);
  p.poly([[x - w * 0.16, y + h * 0.1], [x - w * 0.16, y - h * 0.04], [x + w * 0.08, y - h * 0.04], [x + w * 0.18, y + h * 0.03], [x + w * 0.08, y + h * 0.1]], "#4a3a22", 0);
};
/** cartoon fight cloud on a 700 x 600 canvas; t = running time (frames), k = size 0..1; bits: [[kind, colour]] limbs that stick out */
export const fightCloud = (p, t, k = 1) => {
  const c = [350, 320], st = Math.floor(t / 3);
  for (let i = 0; i < 7; i++) {
    const a = rnd(st, i) * 6.28, r = 235 * k, x = c[0] + r * Math.cos(a), y = c[1] + 0.75 * r * Math.sin(a), x1 = c[0] + (r + 70) * Math.cos(a), y1 = c[1] + 0.75 * (r + 80) * Math.sin(a);
    if (i % 3 === 0) { p.line([[c[0], c[1]], [x1, y1]], FUR, 44 * k); p.dot(x1, y1, 22 * k, FUR_D); } else { p.stroke([[c[0], c[1]], [x1, y1]], 17 * k, STICK); p.dot(x1, y1, 17 * k, STICK); }
  }
  // heads that pop out of the cloud
  const bx = c[0] - 130 * k + 10 * Math.sin(t * 0.7), by = c[1] - (205 + 18 * Math.sin(t * 0.55)) * k; bearHead(p, bx, by, 82 * k, { expr: "laugh" });
  const mx = c[0] + 165 * k + 10 * Math.sin(t * 0.8), my = c[1] - (165 + 20 * Math.sin(t * 0.6 + 2)) * k, hp = blobPts(mx, my, headBlob(4, 66 * k)); p.poly(hp, WHITE, 8 * k); faceFront(p, mx, my, 132 * k, "dazed", 0, 0, 0, false, WHITE);
  const lobes = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.25 * Math.sin(t * 0.5 + i), r = (165 + 34 * Math.sin(t * 0.9 + i * 2.1)) * k; lobes.push([c[0] + 1.15 * r * Math.cos(a), c[1] + 0.85 * r * Math.sin(a), (74 + 16 * rnd(i, 3)) * k]); }
  for (const [x, y, r] of lobes) p.ell(x, y, r, r * 0.92, "#f4e8cf", 9);
  for (const [x, y, r] of lobes) p.ell(x, y, r - 5, r * 0.92 - 5, "#f4e8cf", 0);
  p.ell(c[0], c[1], 190 * k, 145 * k, "#f4e8cf", 0);
  for (let i = 0; i < 4; i++) { const a = t * 0.35 + i * 1.57; p.arc(c[0] + 95 * k * Math.cos(a), c[1] + 70 * k * Math.sin(a), 42 * k, 34 * k, 20 + i * 90, 200 + i * 90, 8 * k, "#b59f78"); }
};
