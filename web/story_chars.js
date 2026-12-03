// Character test sheet (PDF Step 9): plain studio floor, two characters per frame, close framing.
// node render.mjs stills/chars "0,1,2,3"  with STORY=story_chars.js
import { idle } from "./motion.js";
export const SIZE = [1080, 1920];
export const TOTAL = 4;
export const SHOTS = [0, 1, 2, 3].map((i) => ({ id: i + 1, a: i, b: i + 1, light: "day" }));
export const shotAt = (f) => SHOTS[Math.min(3, Math.max(0, f))];
export const cam = () => ({ pos: [0, 1.2, 4.8], look: [0, 1.15, 0], fov: 38, roll: 0 });
export function build(ctx) {
  const { THREE: T, root, mat } = ctx;
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), mat("#d9d2c3")); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const wall = new T.Mesh(new T.PlaneGeometry(60, 20), mat("#b9c9d6")); wall.position.set(0, 10, -6); root.add(wall);
}
const PAIRS = [
  [["percy", { expr: "neutral" }], ["percy", { expr: "shock" }]],
  [["percy", { expr: "grin" }], ["percy", { view: "side", mode: "march", phase: 0.25, expr: "smile" }]],
  [["coworker", { expr: "stern" }], ["coworker", { expr: "shock", splat: 1 }]],
  [["mom", { expr: "smile" }], ["dad", { expr: "laugh" }]],
];
export function frame(f, ctx) {
  PAIRS[f].forEach(([who, o], i) => ctx.char("c" + i, { outfit: who, x: i ? 0.42 : -0.42, z: 0, view: "front", mode: "stand", seed: 3 + i, bob: idle(f, i).bob, ...o }));
  return { dof: { cInf: 0 } };
}
