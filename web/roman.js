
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
