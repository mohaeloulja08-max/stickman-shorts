// Character test sheet: node render.mjs stills/chars "0,1,2,3"  with STORY=story_chars.js
import { bearFront, bearSide, crate, fightCloud } from "./toon.js";
export const SIZE = [1080, 1920];
export const TOTAL = 4;
export const SHOTS = [0, 1, 2, 3].map((i) => ({ id: i + 1, a: i, b: i + 1, light: "day" }));
export const shotAt = (f) => SHOTS[Math.min(3, Math.max(0, f))];
export const cam = () => ({ pos: [0, 1.2, 5.6], look: [0, 1.15, 0], fov: 38, roll: 0 });
export function build(ctx) {
  const { THREE: T, root, mat } = ctx;
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), mat("#d9d2c3")); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const wall = new T.Mesh(new T.PlaneGeometry(60, 20), mat("#b9c9d6")); wall.position.set(0, 10, -6); root.add(wall);
}
const carry = { view: "side", mode: "march", phase: 0.2, carry: true, expr: "pained", extra: (p, F) => { crate(p, F.x + 1.0 * F.a, F.chin + 0.5 * F.HH, 1.25 * F.a, 0.5 * F.HH, 8); p.dot(F.x + 0.62 * F.HH, F.chin + 0.6 * F.HH, 5.5 * F.u); } };
const P = [
  [{ draw: (p) => bearFront(p, { expr: "grin", beret: true, R: "salute", stripes: 1 }) }, { outfit: "pol1" }],
  [{ draw: (p) => bearSide(p, { phase: 0.2, carry: true, expr: "smile", beret: true, held: (q, x, y) => crate(q, x + 10, y, 170, 110) }) }, { outfit: "pol2", ...carry }],
  [{ draw: (p) => bearFront(p, { kind: "cub", pose: "sit", expr: "smile", L: "lap", R: "hold" }), size: 0.5 }, { outfit: "officer", expr: "stern" }],
  [{ draw: (p) => bearFront(p, { pose: "sit", expr: "shock", L: "hang", R: "mouth" }) }, { outfit: "vet2", expr: "laugh", wave: 0.5 }],
];
export function frame(f, ctx) {
  P[f].forEach((o, i) => ctx.char("c" + i, { x: i ? 0.55 : -0.5, z: 0, view: "front", mode: "stand", seed: 3 + i, size: i ? 1 : 1.15, ...o }));
  if (f === 3) ctx.fx("fc", { draw: (p) => fightCloud(p, 4, 1), cw: 700, ch: 600, x: 0.1, y: 2.4, z: -1, w: 1.4, h: 1.2 });
  return { dof: { cInf: 0 } };
}
