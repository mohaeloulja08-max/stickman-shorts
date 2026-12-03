// ENGINE TEST SCENE (not a story): a small plank bridge with railings, stone pillars, hills, a house, clouds and two
// stickmen. 3 shots x 30 frames to exercise every light preset, glides, creep, walk cycle, idle + blink, lens blur,
// a white flash and an impact shake. Used by `bash selftest.sh`. Copy the structure for a real story.js.
import * as THREE from "three";
import { camFromKeys, walk, idle, blinkAt, shake, smootherstep } from "./motion.js";
import { planksHD, beamHD, stoneHD, grassHD, roofTiles, plaster, dirt } from "./paint.js";

export const SIZE = [1080, 1920];
export const TOTAL = 90;
export const SHOTS = [
  { id: 1, a: 0, b: 30, light: "day" },
  { id: 2, a: 30, b: 60, light: "golden" },
  { id: 3, a: 60, b: 90, light: "night" },
];
export const FLASHES = [[30, 34]];          // white flash (time jump) at the cut to shot 2
export const PLANNED = [[59, 61], [70, 78]]; // hard cut 2->3, impact shake
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

const CAMS = {
  1: [{ f: 0, pos: [0.6, 1.6, 6.5], look: [0, 1.3, 0], fov: 38 }, { f: 29, dur: 22, pos: [1.6, 1.8, 5.2], look: [0, 1.3, 0], fov: 36, roll: 0 }],
  2: [{ f: 30, pos: [-7, 4.5, 9], look: [0, 1.0, -1], fov: 45 }],                                   // wide reveal, creeping
  3: [{ f: 60, pos: [2.2, 0.6, 3.2], look: [0, 1.6, 0], fov: 42, roll: 0 }, { f: 89, dur: 25, pos: [1.6, 0.7, 2.6], look: [0, 1.7, 0], fov: 40, roll: 4 }], // low angle + roll
};
export const cam = (f, shot = shotAt(f)) => camFromKeys(CAMS[shot.id], f);

export function build(ctx) {
  const { THREE: T, root, mat, tbox } = ctx;
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400), mat(grassHD(), { repeat: [60, 60] }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  const path = new T.Mesh(new T.PlaneGeometry(3, 60), mat(dirt(), { repeat: [1, 20] }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, -30); path.receiveShadow = true; root.add(path);
  // plank deck + railings (tbox = constant texel density)
  const deck = tbox(3, 0.25, 10, mat(planksHD()), 2.5); deck.position.set(0, 0.12, 0); root.add(deck);
  const wood = mat(beamHD());
  for (const x of [-1.45, 1.45]) {
    const rail = tbox(0.12, 0.12, 10, wood, 1.5); rail.position.set(x, 1.05, 0); root.add(rail);
    for (let z = -4.5; z <= 4.5; z += 1.5) { const post = tbox(0.14, 1.1, 0.14, wood, 1); post.position.set(x, 0.6, z); root.add(post); }
  }
  const stone = mat(stoneHD());
  for (const [x, z] of [[-2.4, -5.5], [2.4, -5.5]]) { const p = tbox(1.2, 4, 1.2, stone, 1.5); p.position.set(x, 2, z); root.add(p); }
  // a house: plaster walls + tiled roof
  const walls = tbox(5, 3.6, 4, mat(plaster()), 2); walls.position.set(-7, 1.8, -12); root.add(walls);
  const roof = new T.Mesh(new T.ConeGeometry(4.2, 2.2, 4, 1), mat(roofTiles(), { repeat: [2, 1] }));
  roof.rotation.y = Math.PI / 4; roof.position.set(-7, 4.7, -12); roof.castShadow = true; root.add(roof);
  // background: half-buried hills, cone mountains with snow caps, lollipop trees
  const hill = mat("#6aa144");
  for (const [x, z, r] of [[-60, -140, 50], [40, -170, 70], [120, -120, 45], [-140, -100, 40]]) { const h = new T.Mesh(new T.SphereGeometry(r, 32, 16), hill); h.position.set(x, -r * 0.55, z); root.add(h); }
  const rock = mat("#8d8aa0"), snow = mat("#f4f6fb");
  for (const [x, z, r, hgt] of [[-30, -330, 70, 120], [60, -360, 90, 150]]) {
    const m = new T.Mesh(new T.ConeGeometry(r, hgt, 7), rock); m.position.set(x, hgt / 2 - 5, z); root.add(m);
    const c = new T.Mesh(new T.ConeGeometry(r * 0.32, hgt * 0.32, 7), snow); c.position.set(x, hgt - 5 - hgt * 0.16 + 0.5, z); root.add(c);
  }
  const leaf = mat("#4f8f3a"), trunk = mat("#6b4a2b");
  for (const [x, z] of [[6, -8], [8, -14], [-12, -6], [11, -22]]) {
    const t = tbox(0.3, 2.4, 0.3, trunk, 1); t.position.set(x, 1.2, z); root.add(t);
    const c = new T.Mesh(new T.SphereGeometry(1.5, 16, 12), leaf); c.position.set(x, 3.2, z); c.castShadow = true; root.add(c);
  }
  ctx.clouds(8, 600, 150, 3);
}

export function frame(f, ctx, shot = shotAt(f)) {
  const r = {};
  // hero: standing, idle breathing + sway + blinks (never frozen)
  const ih = idle(f, 1);
  ctx.char("hero", { outfit: "hero", x: -0.55, z: 0, y: 0.25, bob: ih.bob, lean: ih.sway, view: "front", mode: "stand", expr: shot.id === 3 ? "shock" : "neutral", blink: blinkAt(f, 1), look: ih.look, seed: 3 });
  // villager: walks toward +x (facing +1) across the deck, walk phase drives the legs (no gliding)
  const w = walk(f, 0, 0.9, 0.55), iv = idle(f, 2);
  ctx.char("villager", { outfit: "villager", x: -1.0 + (w.dist % 2.4), z: 1.2, y: 0.25, bob: iv.bob, view: "side", facing: 1, mode: "march", phase: w.phase, stride: 0.7, expr: "smile", blink: blinkAt(f, 2), seed: 7 });
  if (shot.id === 1) r.dof = { cInf: 12, focus: [-0.55, 1.6, 0] };             // close-up: lens blur on the background
  if (shot.id === 2) r.dof = { cInf: 0 };                                        // wide: sharp
  if (shot.id === 3) { r.dof = { cInf: 6 }; r.shake = [shake(f, 70), shake(f + 1, 70), 0]; }  // impact shake at 70
  if (f >= 30 && f < 34) r.flash = [1, 0.75, 0.45, 0.2][f - 30];                // white flash (time jump)
  return r;
}
