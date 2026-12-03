// Motion helpers (PDF Step 10). All functions are pure functions of the frame number -> deterministic renders.
export const FPS = 30;
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const smoothstep = (x) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const smootherstep = (x) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
export const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;
export const easeIn = (x) => clamp01(x) ** 3;
/** 0..1 progress of frame f over [f0, f0+dur], with an easing (default smootherstep) */
export const prog = (f, f0, dur, ease = smootherstep) => ease((f - f0) / dur);

/** deterministic hash noise in [0,1) and smooth 1D value noise in [-1,1] */
export const hash = (x, seed = 0) => { const s = Math.sin(x * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise1 = (t, seed = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return 2 * lerp(hash(i, seed), hash(i + 1, seed), u) - 1; };

// ---------------- actions: anticipation -> action (back overshoot) -> settle (spring) ----------------
/** wind-up: dips to -k before travelling to 1 (use for the first ~30 % of a big move) */
export const anticip = (x, k = 0.18) => { const u = clamp01(x); return u < 0.35 ? -k * Math.sin((u / 0.35) * Math.PI / 2) : lerp(-k, 1, smootherstep((u - 0.35) / 0.65)); };
/** ease-out with overshoot past 1 (s = 1.70158 is ~10 % overshoot) */
export const back = (x, s = 1.70158) => { const u = clamp01(x) - 1; return 1 + (s + 1) * u ** 3 + s * u ** 2; };
/** damped spring settling on 1 */
export const spring = (x, freq = 2.5, damp = 6) => { const u = Math.max(0, x); return 1 - Math.exp(-damp * u) * Math.cos(2 * Math.PI * freq * u); };
/** stamp / landing: 2-frame dip (returns vertical squash 0..1) */
export const stampDip = (f, f0) => (f >= f0 && f < f0 + 2 ? 1 : f >= f0 + 2 && f < f0 + 5 ? 1 - (f - f0 - 1) / 4 : 0);

// ---------------- characters ----------------
/** Walk from frame f0 at `speed` m/s with step length `stride` m. Returns the distance walked and the leg phase for
 *  toonbase bodySide/bodyFront (`phase`: one cycle = two steps, footfalls at 0 and 0.5). Use phase as the `step`. */
export const walk = (f, f0, speed = 1.4, stride = 0.8) => {
  const t = Math.max(0, (f - f0) / FPS), dist = speed * t;
  return { dist, phase: ((dist / (2 * stride)) % 1 + 1) % 1, moving: f >= f0 && speed !== 0 };
};
/** idle life for every on-screen character: breathing bob (m), small sway (rad), and a tiny look drift */
export const idle = (f, seed = 1) => {
  const t = f / FPS;
  return { bob: 0.012 * Math.sin(2 * Math.PI * (t / 3.6) + seed * 1.7), sway: 0.018 * noise1(t * 0.6, seed), look: 0.35 * noise1(t * 0.25, seed + 9) };
};
/** natural blinks: every 0.5-2.3 s, 4 frames long. Returns lid closure 0..1 for toonbase `blink` */
export const blinkAt = (f, seed = 1) => {
  let t = Math.floor(hash(seed, 3) * 30), k = 0;
  while (t <= f) {
    const len = 4;
    if (f < t + len) return [0.6, 1, 1, 0.5][f - t];
    t += len + Math.round(FPS * (0.5 + 1.8 * hash(k++, seed)));
  }
  return 0;
};
/** facing from horizontal velocity (PDF rule 1: characters ALWAYS face their movement direction) */
export const facingOf = (vx, prev = 1) => (vx > 1e-4 ? 1 : vx < -1e-4 ? -1 : prev);

// ---------------- camera ----------------
/** impact shake: flips sign every frame, decays over `dur` frames (7 by default); returns an offset multiplier */
export const shake = (f, f0, amp = 0.06, dur = 7) => (f < f0 || f >= f0 + dur ? 0 : amp * (1 - (f - f0) / dur) * ((f - f0) % 2 ? -1 : 1));
/** Camera from keys. keys: [{ f, pos:[x,y,z], look:[x,y,z], fov?, roll? (deg), dur? (glide frames, 18-45), cut? }]
 *  Between keys the camera glides with smootherstep over `dur` frames ending at key.f (or cuts if cut:true).
 *  During holds it always creeps: pushes in toward `look` by `creep` (fraction per frame, default 0.0025). */
export const camFromKeys = (keys, f, creep = 0.0025) => {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].f <= f) i++;
  const k = keys[i], n = keys[i + 1];
  const get = (key) => ({ pos: key.pos, look: key.look, fov: key.fov ?? 40, roll: key.roll ?? 0 });
  let c = get(k), held = f - k.f;
  if (n && !n.cut) {
    const dur = n.dur ?? 30, s = n.f - dur;
    if (f >= s) {
      // glide starts from where the creep had got to, so there is no jump
      const u = smootherstep((f - s) / dur), A = get(k), B = get(n);
      const Ap = lerp3(A.pos, A.look, Math.min(0.35, creep * Math.max(0, s - k.f)));
      return { pos: lerp3(Ap, B.pos, u), look: lerp3(A.look, B.look, u), fov: lerp(A.fov, B.fov, u), roll: lerp(A.roll, B.roll, u) };
    }
  }
  const push = Math.min(0.35, creep * Math.max(0, held));
  return { pos: lerp3(c.pos, c.look, push), look: c.look, fov: c.fov, roll: c.roll };
};
