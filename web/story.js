// THE BEAR WHO JOINED THE ARMY — story module. 9:16 · 1206 frames
// sets (local coordinates + x offset): CAMP 0 · DOCK 60 · DESK 120 · HILL 180 · ZOO 240
import * as THREE from "three";
import { camFromKeys, walk, idle, blinkAt, shake, smootherstep, easeOut, back, spring, clamp01, lerp, hash, noise1 } from "./motion.js";
import { planksHD, beamHD, stoneHD, dirt, plaster, grassHD, ctex, rng } from "./paint.js";
import { fxBurst, fxPuff, INK, bearFront, bearSide, crate, fightCloud } from "./toon.js";

export const SIZE = [1080, 1920];
export const TOTAL = 1206;
export const CARD_K = 2;
const S = (id, a, b, light, set, desc, sun) => ({ id, a, b, light, set, desc, ...(sun ? { sun } : {}) });
export const SHOTS = [
  S(1, 0, 88, "day", "camp", "tracking: row of soldiers"), S(2, 88, 120, "day", "camp", "CU: a bear in the row"),
  S(3, 120, 173, "day", "camp", "high: cub among soldiers"), S(4, 173, 239, "day", "camp", "low MCU: cub gets a name"),
  S(5, 239, 276, "day", "camp", "MCU: beer"), S(6, 276, 306, "day", "camp", "low wide: wrestling"), S(7, 306, 356, "day", "camp", "CU: eats cigarettes"),
  S(8, 356, 410, "day", "dock", "crane: the ship"), S(9, 410, 468, "day", "dock", "medium: no pets"), S(10, 468, 522, "day", "dock", "low CU: beret drops"),
  S(11, 522, 594, "day", "desk", "bird's eye: paybook"), S(12, 594, 661, "golden", "hill", "crane: Monte Cassino"), S(13, 661, 703, "golden", "hill", "side: hauling crates"),
  S(14, 703, 757, "golden", "hill", "low front: bear walks over"), S(15, 757, 807, "golden", "hill", "side: bear carries too"),
  S(16, 807, 843, "day", "hill", "CU: corporal stripes"), S(17, 843, 902, "day", "hill", "insert: badge on the truck", { az: 150, el: 42 }),
  S(18, 902, 961, "day", "zoo", "crane: zoo"), S(19, 961, 1003, "day", "zoo", "low MCU: Scottish rain"), S(20, 1003, 1061, "day", "zoo", "low 3/4: comrades visit"),
  S(21, 1061, 1124, "day", "zoo", "two-shot: wave, then a look"), S(22, 1124, 1155, "day", "zoo", "side: over the fence"), S(23, 1155, 1206, "day", "zoo", "front: wrestle and hug"),
];
export const FLASHES = [[118, 122], [900, 904]];
export const PLANNED = [...SHOTS.slice(1).map((s) => [s.a - 1, s.a + 1]), [276, 306], [434, 444], [492, 502], [572, 582], [598, 660], [817, 824], [870, 882], [1155, 1184]];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
const DX = { camp: 0, dock: 60, desk: 120, hill: 180, zoo: 240 };

// ---------------------------------------------------------------- cameras (local coordinates)
const G = (a, b, A, B) => [{ f: a, ...A }, { f: b - 1, dur: b - 1 - a, ...B }];
const ROCK = [0, 0.75, -1.6];                       // bear's rock in the zoo
const X13 = (f) => -0.6 + 1.0 * ((f - 661) / 30);   // men hauling crates
const X15 = (f) => -0.6 + 0.85 * ((f - 757) / 30);  // the bear in the line
const CAMS = {
  2: G(88, 120, { pos: [0.1, 1.72, 2.15], look: [0, 1.62, 0], fov: 40 }, { pos: [0.05, 1.7, 1.75], look: [0, 1.62, 0], fov: 40 }),
  3: G(120, 173, { pos: [1.5, 3.0, 4.3], look: [0, 0.65, -0.3], fov: 42 }, { pos: [0.9, 2.5, 3.9], look: [0, 0.65, -0.3], fov: 40 }),
  4: G(173, 239, { pos: [-0.3, 0.42, 2.75], look: [0, 0.72, 0.25], fov: 38 }, { pos: [-0.12, 0.45, 2.4], look: [0, 0.76, 0.25], fov: 38 }),
  5: G(239, 276, { pos: [0.5, 1.5, 2.6], look: [0.05, 1.4, 0], fov: 40 }, { pos: [0.4, 1.52, 2.25], look: [0.05, 1.45, 0], fov: 40 }),
  6: G(276, 306, { pos: [-0.4, 0.5, 4.9], look: [0, 1.05, 0], fov: 46 }, { pos: [-0.2, 0.5, 4.3], look: [0, 1.05, 0], fov: 46, roll: 3 }),
  7: G(306, 356, { pos: [-0.35, 1.78, 2.1], look: [0.08, 1.6, 0], fov: 40 }, { pos: [-0.25, 1.75, 1.75], look: [0.06, 1.62, 0], fov: 40 }),
  8: G(356, 410, { pos: [4.5, 7.5, 12], look: [0.5, 2.6, -6], fov: 50 }, { pos: [3.0, 3.6, 10.5], look: [0.3, 2.9, -6], fov: 50 }),
  9: G(410, 468, { pos: [0.15, 1.3, 4.35], look: [0.03, 1.28, 0], fov: 44 }, { pos: [0.0, 1.3, 3.95], look: [0.03, 1.3, 0], fov: 44 }),
  10: G(468, 522, { pos: [0.35, 0.95, 2.3], look: [0, 1.66, 0], fov: 42 }, { pos: [0.25, 1.0, 2.0], look: [0, 1.68, 0], fov: 42 }),
  11: G(522, 594, { pos: [0.1, 2.3, 0.75], look: [0, 0, 0], fov: 40 }, { pos: [-0.02, 2.05, 0.45], look: [0, 0, 0], fov: 38, roll: -2 }),
  12: G(594, 661, { pos: [1.4, 5.2, 9.5], look: [0, 3.9, -14], fov: 50 }, { pos: [0.45, 2.2, 6.6], look: [0, 2.9, -14], fov: 50 }),
  14: G(703, 757, { pos: [0.5, 0.42, 3.0], look: [0, 1.25, -1.5], fov: 46 }, { pos: [0.35, 0.4, 2.6], look: [0, 1.4, -0.8], fov: 46 }),
  16: G(807, 843, { pos: [-0.5, 1.6, 2.75], look: [-0.14, 1.45, 0], fov: 40 }, { pos: [-0.42, 1.58, 2.3], look: [-0.16, 1.43, 0], fov: 40 }),
  17: G(843, 902, { pos: [6.3, 1.2, 4.0], look: [5.82, 1.22, 0], fov: 42 }, { pos: [6.0, 1.25, 3.0], look: [5.84, 1.2, 0], fov: 42 }),
  18: G(902, 961, { pos: [4.2, 6.2, 10.5], look: [0, 1.5, -2.5], fov: 48 }, { pos: [2.4, 3.1, 8.0], look: [0, 1.9, -2.5], fov: 48 }),
  19: G(961, 1003, { pos: [0.5, 1.7, 1.3], look: [0, 2.55, -1.6], fov: 44 }, { pos: [0.35, 1.75, 1.05], look: [0, 2.6, -1.6], fov: 44 }),
  20: G(1003, 1061, { pos: [-0.9, 0.75, 6.4], look: [0.1, 1.45, 0], fov: 46 }, { pos: [-0.6, 0.8, 5.9], look: [0.12, 1.5, 0], fov: 46 }),
  21: G(1061, 1124, { pos: [0.05, 1.5, -1.75], look: [0, 1.2, 1.9], fov: 40 }, { pos: [0, 1.48, -1.0], look: [0, 1.24, 1.9], fov: 40 }),
  22: G(1124, 1155, { pos: [6.6, 1.0, 0.5], look: [0, 1.25, 0.45], fov: 46 }, { pos: [6.2, 1.0, 0.25], look: [0, 1.25, 0.3], fov: 46 }),
  23: G(1155, 1206, { pos: [0.4, 1.2, 4.6], look: [0, 1.2, 0], fov: 42 }, { pos: [0.1, 1.35, 3.5], look: [0, 1.32, 0], fov: 42 }),
};
export const cam = (f, shot = shotAt(f)) => {
  let c;
  if (shot.id === 1) { const x = lerp(-4.35, -1.35, smootherstep((f + 8) / 100)); c = { pos: [x + 0.25, 1.4, 3.1], look: [x, 1.2, 0], fov: 40, roll: 0 }; }
  else if (shot.id === 13) { const x = X13(f); c = { pos: [x + 0.3, 1.15, 3.9], look: [x, 1.05, 0], fov: 46, roll: 0 }; }
  else if (shot.id === 15) { const x = X15(f); c = { pos: [x - 0.35, 1.0, 4.7 - 0.5 * smootherstep((f - 757) / 50)], look: [x - 0.05, 1.2, 0], fov: 46, roll: 0 }; }
  else c = camFromKeys(CAMS[shot.id], f);
  const d = DX[shot.set]; return { ...c, pos: [c.pos[0] + d, c.pos[1], c.pos[2]], look: [c.look[0] + d, c.look[1], c.look[2]] };
};

// ---------------------------------------------------------------- textures
const sand = () => ctex("sand", 512, 512, (g, r) => {
  g.fillStyle = "#dcb981"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? "rgba(190,145,90,.22)" : "rgba(245,218,170,.3)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 70, 6 + r() * 12, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "#b98f5c" : "#f0d9ab"; g.fillRect(r() * 512, r() * 512, 3, 2); }
});
const signTex = (key, txt, bg, fg, w = 512, h = 160, size = 84) => ctex(key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
  g.fillStyle = fg; g.font = `bold ${size}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 4);
});

// ---------------------------------------------------------------- world
const W = {};
export function build(ctx) {
  const { THREE: T, root, mat, tbox } = ctx;
  const add = (m, x, y, z, par) => { m.position.set(x, y, z); m.castShadow = m.castShadow !== false; m.receiveShadow = true; par.add(m); return m; };
  const box = (w, h, d, m, x, y, z, par, texel = 1.5) => add(tbox(w, h, d, m, texel), x, y, z, par);
  const cyl = (a, b, h, m, x, y, z, par, n = 18) => add(new T.Mesh(new T.CylinderGeometry(a, b, h, n), m), x, y, z, par);
  const ball = (r, m, x, y, z, par, sx = 1, sy = 1, sz = 1) => { const o = add(new T.Mesh(new T.SphereGeometry(r, 28, 16), m), x, y, z, par); o.scale.set(sx, sy, sz); return o; };
  const ground = (m, par, s = 140) => { const o = add(new T.Mesh(new T.PlaneGeometry(s, s), m), 0, 0, 0, par); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
  const set = (name) => { const g = new T.Group(); g.position.x = DX[name]; root.add(g); W[name] = g; return g; };
  const wood = mat(beamHD()), olive = mat("#6f7442"), oliveD = mat("#565a34"), canvasM = mat("#a99b6b"), black = mat("#24242a"), steel = mat("#8b949c"), crateM = mat("#c69a5b");
  const prism = (w, h, d, m) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return new T.Mesh(g, m); };
  const tent = (x, z, ry, par, s = 1) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); par.add(g); add(prism(3.2, 2.1, 3.6, canvasM), 0, 0, 0, g); add(prism(1.0, 1.5, 0.04, mat("#4d4630")), 0, 0, 1.81, g); for (const sx of [-1, 1]) { const r = cyl(0.015, 0.015, 1.6, black, sx * 2.0, 0.45, 1.6, g, 6); r.rotation.z = sx * 0.95; } };
  const truck = (x, z, ry, par) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; par.add(g);
    box(3.1, 0.22, 1.7, oliveD, 0.8, 0.75, 0, g); box(2.9, 0.6, 1.75, olive, 0.95, 1.1, 0, g);
    const cov = add(new T.Mesh(new T.CylinderGeometry(0.88, 0.88, 2.85, 24, 1, false, 0, Math.PI), mat("#a99b6b", { side: T.DoubleSide })), 0.95, 1.4, 0, g); cov.rotation.z = Math.PI / 2; cov.scale.set(1.05, 1, 1);
    box(1.25, 1.35, 1.65, olive, -1.25, 1.35, 0, g); box(1.0, 0.75, 1.35, olive, -2.3, 1.0, 0, g); box(0.08, 0.6, 1.2, oliveD, -2.83, 0.98, 0, g);
    for (const sz of [-1, 1]) { box(0.62, 0.45, 0.03, mat("#bcd3e2"), -1.2, 1.72, sz * 0.83, g); cyl(0.13, 0.13, 0.08, mat("#f5edcf"), -2.86, 1.2, sz * 0.5, g).rotation.z = Math.PI / 2; for (const wx of [-2.2, 0.35, 1.5]) { cyl(0.43, 0.43, 0.26, black, wx, 0.43, sz * 0.78, g).rotation.x = Math.PI / 2; cyl(0.17, 0.17, 0.28, olive, wx, 0.43, sz * 0.78, g).rotation.x = Math.PI / 2; } }
    return g;
  };
  const crateStack = (x, z, par, n = 3) => { for (let i = 0; i < n; i++) for (let k = 0; k < n - i; k++) { box(0.62, 0.36, 0.42, crateM, x + (k - (n - i - 1) / 2) * 0.66, 0.18 + i * 0.37, z, par); box(0.06, 0.37, 0.44, mat("#8a6233"), x + (k - (n - i - 1) / 2) * 0.66 - 0.2, 0.18 + i * 0.37, z, par); box(0.06, 0.37, 0.44, mat("#8a6233"), x + (k - (n - i - 1) / 2) * 0.66 + 0.2, 0.18 + i * 0.37, z, par); } };
  const tree = (x, z, par, s = 1, col = "#4f8a3f") => { cyl(0.1 * s, 0.16 * s, 1.5 * s, wood, x, 0.75 * s, z, par, 10); ball(0.95 * s, mat(col), x, 2.1 * s, z, par, 1, 0.95, 1); ball(0.6 * s, mat(col), x + 0.6 * s, 1.75 * s, z + 0.2, par); };

  // ===== CAMP (desert) =====
  const C = set("camp"); ground(mat(sand(), { repeat: [26, 26] }), C);
  for (const [x, z, r, h] of [[-18, -32, 13, 0.4], [8, -40, 17, 0.45], [28, -34, 12, 0.36], [-36, -24, 12, 0.3]]) ball(r, mat("#c9955c"), x, -0.5, z, C, 1, h, 0.6);
  for (const [x, z, r, h] of [[-8, -56, 14, 1.0], [16, -60, 17, 1.05], [-34, -54, 16, 0.9], [40, -52, 15, 0.9]]) { const m = add(new T.Mesh(new T.ConeGeometry(r, r * h, 7), mat("#a9765a")), x, r * h * 0.45, z, C); m.rotation.y = x; }
  tent(-3.9, -5.2, 0.35, C); tent(0.6, -6.4, -0.1, C); tent(5.0, -5.4, -0.45, C); truck(-7.8, -7.5, 0.5, C); crateStack(2.7, -3.0, C, 3);
  cyl(0.04, 0.05, 4.6, steel, 2.0, 2.3, -4.6, C, 8); W.flag = add(new T.Mesh(new T.PlaneGeometry(1.1, 0.7, 12, 1), new T.MeshBasicMaterial({ map: ctex("plflag", 64, 64, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 32); g.fillStyle = "#d4213d"; g.fillRect(0, 32, 64, 32); }), side: T.DoubleSide })), 2.57, 4.2, -4.6, C);

  // ===== DOCK =====
  const D = set("dock"); const pier = box(60, 0.8, 14, mat(stoneHD()), 0, -0.4, 3, D, 3);
  W.sea = ground(mat("#3f7fae"), D, 260); W.sea.position.y = -1.1;
  const hull = new T.Shape(); hull.moveTo(-13, 0); hull.lineTo(12, 0); hull.lineTo(15.5, 4.6); hull.lineTo(13, 4.3); hull.lineTo(-13.5, 4.3); hull.closePath();
  const ship = W.ship = new T.Group(); ship.position.set(0, -1.2, -9); D.add(ship);
  const hg = new T.ExtrudeGeometry(hull, { depth: 4.2, bevelEnabled: false }); add(new T.Mesh(hg, mat("#56657a")), 0, 0, -2.1, ship);
  box(27, 0.5, 4.3, mat("#a33b32"), -0.6, 0.35, 0, ship); box(26.5, 0.12, 4.4, mat("#e9e4d6"), -0.3, 4.25, 0, ship);
  box(8, 1.6, 3, mat("#eee9dc"), -1.5, 5.1, 0, ship); box(5.4, 1.3, 2.6, mat("#eee9dc"), -1.8, 6.5, 0, ship); box(3.0, 0.9, 2.2, mat("#eee9dc"), -0.9, 7.6, 0, ship);
  for (let i = 0; i < 6; i++) { const w = cyl(0.2, 0.2, 0.06, mat("#2a3548"), -4.6 + i * 1.25, 5.2, 1.52, ship); w.rotation.x = Math.PI / 2; } for (let i = 0; i < 9; i++) { const w = cyl(0.17, 0.17, 0.06, mat("#2a3548"), -9.5 + i * 2.4, 3.3, 2.12, ship); w.rotation.x = Math.PI / 2; }
  for (const x of [-3.3, -0.9]) { cyl(0.55, 0.62, 2.6, mat("#c9463b"), x, 8.2, 0, ship); cyl(0.58, 0.58, 0.45, black, x, 9.4, 0, ship); } for (const x of [8.5, -9.5]) { cyl(0.08, 0.12, 7, steel, x, 7.6, 0, ship, 8); }
  const gang = box(1.1, 0.1, 5.4, wood, 2.6, 1.55, -5.1, D); gang.rotation.x = 0.63; for (const s of [-1, 1]) { const r = box(0.05, 0.05, 5.4, steel, 2.6 + s * 0.55, 2.2, -5.1, D); r.rotation.x = 0.63; }
  crateStack(-3.6, -1.6, D, 3); crateStack(4.8, -1.2, D, 2); for (const x of [-6, -3.1, 6.5]) { cyl(0.2, 0.26, 0.5, black, x, 0.25, -3.5, D); cyl(0.3, 0.3, 0.12, black, x, 0.52, -3.5, D); }

  // ===== DESK =====
  const K = set("desk"); const dk = add(new T.Mesh(new T.PlaneGeometry(6, 6), mat(planksHD(), { repeat: [1.6, 1.6] })), 0, 0, 0, K); dk.rotation.x = -Math.PI / 2;
  cyl(0.1, 0.09, 0.14, mat("#d7dde0"), 0.42, 0.07, -0.62, K); cyl(0.085, 0.085, 0.01, mat("#4a2c1c"), 0.42, 0.142, -0.62, K); cyl(0.07, 0.07, 0.04, mat("#8c2f39"), -0.43, 0.02, 0.66, K);
  const pen = cyl(0.014, 0.014, 0.42, mat("#2b3d63"), 0.42, 0.02, 0.55, K, 8); pen.rotation.set(Math.PI / 2, 0, 0.5);

  // ===== HILL (Monte Cassino) =====
  const H = set("hill"); ground(mat(dirt(), { repeat: [30, 30] }), H);
  const hillM = mat("#8f8a52"), hillD = mat("#7c7346");
  add(new T.Mesh(new T.ConeGeometry(21, 13, 9), hillM), 0, 5.6, -42, H); ball(14, hillD, -20, -2, -36, H, 1.2, 0.55, 0.8); ball(15, hillD, 22, -2, -38, H, 1.2, 0.5, 0.8);
  const M = new T.Group(); M.position.set(0, 10.9, -42); H.add(M); const st = mat("#e6d6b4"), hole = mat("#4d4030");
  box(9, 3.2, 3.4, st, 0, 1.2, 0, M); box(2.6, 4.6, 3, st, -3.6, 2.2, 0.3, M); box(1.9, 2.2, 2.6, st, 3.6, 3.2, 0, M); box(1.1, 0.9, 2.4, st, 0.3, 3.1, 0, M); box(0.8, 1.2, 2.2, st, 1.8, 3.2, 0, M);
  for (let i = 0; i < 7; i++) box(0.5, 0.8, 0.1, hole, -3.9 + i * 1.3, 1.3, 1.82, M); for (const y of [2.6, 3.8]) box(0.5, 0.7, 0.1, hole, -3.6, y, 1.85, M);
  for (const [x, z, s] of [[-4.6, -6, 1], [5.4, -8, 1.2], [-8, -11, 1.3], [9.5, -5, 1]]) { cyl(0.07 * s, 0.17 * s, 2.6 * s, mat("#4a3a30"), x, 1.3 * s, z, H, 7); const b = cyl(0.04, 0.07, 1.1 * s, mat("#4a3a30"), x + 0.35 * s, 2.0 * s, z, H, 6); b.rotation.z = -0.9; }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) ball(0.26, mat(i % 2 ? "#b9a57a" : "#a9966c"), -5.6 + i * 0.5 + r * 0.25, 0.15 + r * 0.24, -2.4, H, 1.15, 0.6, 0.8);
  for (const [w, h, x, y] of [[0.94, 0.02, 5.95, 0.69], [0.94, 0.02, 5.95, 1.97], [0.02, 1.3, 5.48, 1.33], [0.02, 1.3, 6.42, 1.33], [0.14, 0.04, 6.3, 1.42]]) box(w, h, 0.03, oliveD, x, y, 0.01, H);
  crateStack(1.7, -1.7, H, 3); crateStack(-1.35, 0.9, H, 1); crateStack(3.6, -2.2, H, 2); truck(7.2, -0.83, 0, H); truck(-9, -6, 0.7, H);

  // ===== ZOO =====
  const Z = set("zoo"); ground(mat(grassHD(), { repeat: [26, 26] }), Z);
  const pad = add(new T.Mesh(new T.CircleGeometry(4.6, 48), mat("#cbb48a")), 0, 0.012, -2.8, Z); pad.rotation.x = -Math.PI / 2; pad.castShadow = false;
  const rk = mat("#8f8d92"), rk2 = mat("#a3a0a3"); const rock = (r, x, y, z, sx, sy, sz, m = rk) => { const o = add(new T.Mesh(new T.DodecahedronGeometry(r, 0), m), x, y, z, Z); o.scale.set(sx, sy, sz); o.rotation.y = x * 2; return o; };
  cyl(0.85, 1.15, 0.75, rk2, 0, 0.375, -1.6, Z, 9); rock(1.5, -1.9, 0.8, -4.4, 1.2, 1.1, 0.9); rock(1.7, 1.2, 1.0, -4.9, 1.3, 1.2, 0.9, rk2); rock(0.9, 2.9, 0.4, -3.2, 1, 0.9, 1); rock(0.8, -2.9, 0.3, -2.6, 1, 0.8, 1, rk2);
  const F0 = W.fence = new T.Group(), SG = W.zsign = new T.Group(), FT = W.ftrees = new T.Group(); Z.add(F0, SG, FT); SG.position.set(-0.3, -0.55, 0);
  const iron = mat("#2d4a3c"); for (const y of [0.18, 0.98]) box(13, 0.05, 0.05, iron, 0, y, 1.2, F0); for (let i = -32; i <= 32; i++) cyl(0.016, 0.016, 1.04, iron, i * 0.2, 0.52, 1.2, F0, 6); for (const x of [-6.4, -3.2, 3.2, 6.4]) { box(0.28, 1.25, 0.28, rk2, x, 0.62, 1.2, F0); ball(0.16, rk2, x, 1.34, 1.2, F0); }
  for (const x of [1.15, 2.65]) cyl(0.035, 0.035, 1.7, iron, x, 0.85, 1.75, SG, 8); box(1.8, 0.56, 0.06, iron, 1.9, 1.75, 1.78, SG, 1);
  { const o = add(new T.Mesh(new T.PlaneGeometry(1.74, 0.5), new T.MeshBasicMaterial({ map: signTex("zoosign", "EDINBURGH ZOO", "#2d5a45", "#f3ead0", 640, 200, 60) })), 1.9, 1.75, 1.815, SG); o.castShadow = false; }
  for (const [x, z, s] of [[-6.5, -7, 1.5], [6.4, -7.5, 1.7], [-9, -2, 1.4], [9.5, -1, 1.5], [4.5, -10, 1.6], [-4.4, 6.5, 1.3], [-1.2, 9, 1.6], [2.6, 7.5, 1.4], [5.5, 9, 1.7], [-7.5, 9, 1.6]]) tree(x, z, z > 3 ? FT : Z, s, (x + z) % 2 > 0.5 ? "#4f8a3f" : "#629a48");
  ball(16, mat("#6f8a5a"), -6, -3, -46, Z, 1.3, 0.8, 0.7); const cs = mat("#8d8794"); const cas = new T.Group(); cas.position.set(-6, 9.4, -44); Z.add(cas);
  box(9, 2.6, 3, cs, 0, 1, 0, cas); box(2.2, 4.4, 2.6, cs, -3.4, 2, 0, cas); box(2.8, 3.8, 2.6, cs, 2.6, 1.8, 0, cas); for (let i = 0; i < 7; i++) box(0.6, 0.5, 2.8, cs, -4.2 + i * 1.4, 2.5, 0, cas); for (let i = 0; i < 3; i++) { box(0.45, 0.5, 2.6, cs, -4.2 + i * 0.8, 4.4, 0, cas); box(0.5, 0.5, 2.6, cs, 1.5 + i * 1.05, 3.9, 0, cas); }
  ball(13, mat("#7f9a63"), 22, -4, 40, Z, 1.6, 0.7, 0.6); ball(13, mat("#7f9a63"), -18, -4, 42, Z, 1.6, 0.7, 0.6);
  ctx.clouds(8, 600, 150, 5);
}

// ---------------------------------------------------------------- 2D props
const txt = (p, s, x, y, px, col, font = "bold", align = "center") => { const g = p.g; g.save(); g.fillStyle = col; g.font = `${font} ${px}px sans-serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); g.restore(); };
const bottle = (col, label, tilt = 0) => (p, x, y) => { const g = p.g; g.save(); g.translate(x, y); g.rotate(tilt); p.poly([[-22, 40], [22, 40], [22, -32], [9, -62], [9, -96], [-9, -96], [-9, -62], [-22, -32]], col, 9); p.poly([[-21, 22], [21, 22], [21, -16], [-21, -16]], label, 4); g.restore(); };
const packet = (n) => (p, x, y) => { for (let i = 0; i < n; i++) p.poly([[x - 24 + i * 16, y - 50], [x - 14 + i * 16, y - 50], [x - 14 + i * 16, y - 88 - (i % 2) * 10], [x - 24 + i * 16, y - 88 - (i % 2) * 10]], "#fffdf5", 5); p.poly([[x - 36, y - 56], [x + 36, y - 56], [x + 36, y + 44], [x - 36, y + 44]], "#c8323a", 9); p.ell(x, y - 8, 20, 20, "#f6e7bd", 4); };
const board = (s, bg, fg, px) => (p) => { p.poly([[14, 14], [586, 14], [586, 206], [14, 206]], bg, 14); p.poly([[34, 34], [566, 34], [566, 186], [34, 186]], null, 5); txt(p, s, 300, 114, px, fg); };
const noPets = (p) => {
  p.line([[200, 590], [200, 260]], "#a5763f", 16); p.poly([[14, 14], [386, 14], [386, 300], [14, 300]], "#fdf8ea", 14);
  p.ell(200, 118, 78, 78, "#ffffff", 0); p.ell(200, 135, 30, 25, INK, 0); for (const [x, y] of [[-38, 110], [-14, 86], [14, 86], [38, 110]]) p.ell(200 + x, y, 12, 15, INK, 0);
  p.ell(200, 118, 78, 78, null, 0); p.arc(200, 118, 78, 78, 0, 360, 17, "#d4213d"); p.stroke([[146, 64], [254, 172]], 17, "#d4213d"); txt(p, "NO PETS", 200, 248, 66, "#1f1a24");
};
const paw = (p, x, y, s, col) => { p.ell(x, y + 14 * s, 30 * s, 25 * s, col, 0); for (const [dx, dy] of [[-36, -12], [-13, -32], [13, -32], [36, -12]]) p.ell(x + dx * s, y + dy * s, 11 * s, 14 * s, col, 0); };
/** paybook on an 800 x 1000 canvas; open 0..1, stamp 0..1 */
const paybook = (open, stamp) => (p) => {
  const g = p.g, rect = (x0, y0, x1, y1, c, ol) => p.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, ol);
  rect(40, 30, 770, 970, "#8a744a", 14); rect(56, 44, 756, 956, "#f7efd9", 6);
  txt(p, "PAY BOOK", 406, 108, 70, "#3a2c1c"); p.stroke([[100, 158], [712, 158]], 5, "#3a2c1c");
  rect(96, 196, 376, 526, "#bcd3e2", 9); g.save(); g.beginPath(); g.rect(102, 202, 268, 318); g.clip(); g.translate(236 - 300 * 0.82, 350 - 262 * 0.82); g.scale(0.82, 0.82); bearFront(p, { expr: "smile", beret: true }); g.restore(); rect(96, 196, 376, 526, null, 9);
  const row = (k, v, y) => { txt(p, k, 412, y, 30, "#8a744a", "bold", "left"); txt(p, v, 412, y + 50, 56, "#24324a", "bold", "left"); p.stroke([[412, y + 86], [716, y + 86]], 3, "#b7a379"); };
  row("NAME", "WOJTEK", 224); row("RANK", "PRIVATE", 372);
  txt(p, "UNIT", 100, 590, 30, "#8a744a", "bold", "left"); txt(p, "22nd ARTILLERY SUPPLY", 100, 640, 40, "#24324a", "bold", "left"); p.stroke([[100, 676], [716, 676]], 3, "#b7a379");
  txt(p, "SPECIES", 100, 722, 30, "#8a744a", "bold", "left"); txt(p, "BEAR", 100, 772, 50, "#24324a", "bold", "left"); p.stroke([[100, 808], [340, 808]], 3, "#b7a379");
  txt(p, "SIGNED", 400, 722, 30, "#8a744a", "bold", "left"); p.stroke([[400, 908], [716, 908]], 3, "#b7a379");
  if (stamp > 0) paw(p, 560, 822, 1.5 * stamp, "#8c2f39");
  if (open < 1) { const w = 730 * (1 - open), k = 60 * Math.sin(open * Math.PI); p.poly([[40, 30], [40 + w, 30 - k], [40 + w, 970 + k], [40, 970]], "#7d6a3f", 14);
    if (open < 0.7) { g.save(); g.translate(40, 0); g.scale(1 - open, 1); txt(p, "ARMY", 365, 260, 96, "#f3e6c0"); txt(p, "PAY BOOK", 365, 370, 96, "#f3e6c0"); p.ell(365, 620, 110, 110, "#f3e6c0", 0); paw(p, 365, 625, 1.5, "#7d6a3f"); g.restore(); } }
};
const shell = (p, x, y) => { p.poly([[x - 70, y - 24], [x + 40, y - 24], [x + 96, y], [x + 40, y + 24], [x - 70, y + 24]], "#d8b45a", 9); p.poly([[x - 60, y - 24], [x - 44, y - 24], [x - 44, y + 24], [x - 60, y + 24]], "#a67a30", 0); };
const badge = (p) => {
  p.ell(350, 350, 325, 325, "#f6e9c8", 18); p.ell(350, 350, 282, 282, "#b5312f", 10);
  const g = p.g; p.arc(350, 350, 205, 205, 0, 360, 22, "#f6e9c8"); for (const a of [90, 210, 330]) p.stroke([[350, 350], [350 + 205 * Math.cos(a / 57.3), 350 + 205 * Math.sin(a / 57.3)]], 20, "#f6e9c8");
  g.save(); g.translate(350 - 300 * 0.56, 350 - 570 * 0.56); g.scale(0.56, 0.56); bearSide(p, { phase: 0.2, carry: true, expr: "smile", held: (q, x, y) => { q.g.save(); q.g.translate(x + 20, y); q.g.scale(1.7, 1.7); shell(q, 0, 0); q.g.restore(); } }); g.restore();
};
const rainDraw = (t) => (p) => { for (let i = 0; i < 46; i++) { const x = 30 + hash(i, 1) * 640, y = ((hash(i, 2) * 900 + t * 34) % 900); p.stroke([[x, y], [x - 6, y + 44]], 6, "#8fc3e6"); } };
const rainCloud = (p) => { for (const [x, y, r] of [[140, 170, 85], [250, 120, 105], [390, 125, 110], [500, 175, 85], [320, 190, 120]]) p.ell(x, y, r, r * 0.78, "#7f8aa0", 12); for (const [x, y, r] of [[140, 170, 82], [250, 120, 102], [390, 125, 107], [500, 175, 82], [320, 185, 120]]) p.ell(x, y, r - 4, r * 0.78 - 4, "#7f8aa0", 0); p.ell(260, 105, 60, 28, "#a0aabd", 0); };
const crumbs = (t) => (p) => { for (let i = 0; i < 12; i++) { const a = hash(i, 4) * 6.28, d = 30 + 190 * t; p.ell(200 + d * Math.cos(a) * 0.9, 150 + d * Math.sin(a) * 0.5 + 170 * t * t, 8, 6, i % 2 ? "#fffdf5" : "#b98a4e", 4); } };
const boom = (t) => (p) => { const k = 0.45 + 0.55 * easeOut(t * 1.6), g = 1 - 0.6 * t; for (let i = 0; i < 9; i++) { const a = i * 0.698; p.ell(200 + 92 * k * Math.cos(a), 200 + 92 * k * Math.sin(a), 62 * k, 62 * k, "#f2702c", 9); } p.ell(200, 200, 112 * k, 112 * k, "#f2702c", 0); p.ell(200, 200, 100 * k * g, 100 * k * g, "#ffc53d", 0); p.ell(200, 200, 58 * k * g, 58 * k * g, "#fff6d0", 0); };
const smokeDraw = (t) => (p) => { for (let i = 0; i < 4; i++) p.ell(200 + 36 * Math.sin(i * 2.2 + t * 3), 320 - i * 62 - 40 * t, 58 + 16 * i, 48 + 13 * i, `rgba(95,85,90,${(0.6 * (1 - t)).toFixed(3)})`, 0); };

// ---------------------------------------------------------------- per frame
const BS = 1.15;   // adult bear card size
export function frame(f, ctx, shot = shotAt(f)) {
  const id = shot.id, r = {}, d = DX[shot.set];
  for (const s of Object.keys(DX)) W[s].visible = s === shot.set;
  { const pos = W.flag.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 0.55; pos.setZ(i, 0.14 * x * Math.sin(f * 0.22 - x * 5)); } pos.needsUpdate = true; }
  W.fence.visible = id !== 23; W.zsign.visible = id === 18; W.ftrees.visible = id === 21;
  W.ship.position.y = -1.2 + 0.06 * Math.sin(f * 0.07);
  const man = (name, outfit, seed, o) => { const i = idle(f, seed); return ctx.char(name, { outfit, seed, blink: blinkAt(f, seed), mode: "stand", ...o, x: d + o.x, bob: i.bob, lean: i.sway * 0.7 + (o.lean ?? 0), look: o.look ?? i.look }); };
  const bear = (o, at, side) => { const i = idle(f, 5), b = { blink: blinkAt(f, 5), look: i.look, ...o }; return ctx.char(at.name ?? "bear", { draw: (p) => (side ? bearSide : bearFront)(p, b), size: BS, ...at, x: d + at.x, view: side ? "side" : "front", facing: at.facing ?? 1, bob: i.bob * 0.8 + (at.bob ?? 0), lean: i.sway * 0.4 + (at.lean ?? 0) }); };
  const fx = (name, o) => ctx.fx(name, { ...o, x: d + o.x });
  const puffs = (f0, pts, n = 24, w = 0.7) => { if (f >= f0 && f < f0 + n) pts.forEach(([x, y, z], k) => fx("puff" + k, { draw: (p) => fxPuff(p, (f - f0) / n), cw: 300, ch: 260, soft: true, x, y, z, w, h: w * 0.87 })); };
  const burst = (name, f0, n, x, y, z, w, col = "#fff3b0") => { if (f >= f0 && f < f0 + n) fx(name, { draw: (p) => fxBurst(p, (f - f0) / n, col, 12), cw: 500, ch: 500, x, y, z, w, h: w }); };
  const hauler = (name, outfit, seed, x, z, o = {}) => { const w = walk(f, 590, o.speed ?? 1.0, 0.44); const sz = [1.25, 0.5];
    man(name, outfit, seed, { x, z, view: "side", facing: 1, mode: "march", phase: (w.phase + seed * 0.23) % 1, stride: 0.55, carry: true, expr: "pained", lean: 0.03, ...o,
      extra: (p, F) => { crate(p, F.x + 1.0 * F.a, F.chin + 0.5 * F.HH, sz[0] * F.a, sz[1] * F.HH, 8); p.dot(F.x + 0.62 * F.HH, F.chin + 0.6 * F.HH, 5.5 * F.u); } }); };

  switch (id) {
    case 1: {
      const row = [["pol2", 2], ["pol1", 3], ["pol3", 4], ["pol1", 6]];
      row.forEach(([o, s], k) => { const last = k === 3, see = last && f > 62; man("s" + k, o, s, { x: -4.35 + k * 1.02, z: 0, expr: see ? "nervous" : "stern", look: see ? 1 : 0, res: 2.6 }); });
      r.dof = { cInf: 8, focus: [cam(f, shot).look[0] - d, 1.35, 0] }; break; }
    case 2: { const s = f >= 94 ? back(clamp01((f - 94) / 9)) : 0;
      bear({ expr: f < 93 ? "neutral" : "grin", beret: true, look: 0, blink: f < 95 ? 0 : blinkAt(f, 5), R: ["hang", "salute", s] }, { x: 0, z: 0, res: 3 });
      man("s3", "pol1", 6, { x: -1.29, z: 0, expr: "nervous", look: 1, res: 2.6 }); man("s4", "pol2", 8, { x: 1.2, z: 0.05, expr: "nervous", look: -1 });
      r.dof = { cInf: 10, focus: [0, 1.7, 0] }; break; }
    case 3: {
      bear({ kind: "cub", pose: "sit", expr: "smile", L: "lap", R: "lap", look: 0.8 * Math.sin(f * 0.09), tilt: 6 * Math.sin(f * 0.1) }, { x: 0, z: 0.35, size: 0.56 });
      man("a", "pol1", 3, { x: -0.72, z: -0.15, expr: f < 148 ? "smile" : "grin", lean: -0.09, look: 1 }); man("b", "pol3", 4, { x: 0.76, z: -0.1, expr: "grin", lean: 0.09, look: -1 });
      man("c", "pol2", 2, { x: 0.05, z: -0.95, expr: f < 158 ? "smile" : "laugh", look: 0 }); r.dof = { cInf: 4, focus: [0, 0.7, 0.2] }; break; }
    case 4: { const pop = f >= 210 ? back(clamp01((f - 210) / 9)) : 0, sip = smootherstep((f - 180) / 10) * (1 - smootherstep((f - 202) / 8));
      bear({ kind: "cub", pose: "sit", expr: sip > 0.5 ? "relief" : f < 212 ? "smile" : "laugh", L: "lap", R: ["hold", "mouth", sip], tilt: -7 * sip, held: bottle("#f7f4ec", "#7fb4dc", -0.3 - 1.0 * sip) }, { x: 0, z: 0.25, size: 0.56, res: 3.5 });
      if (pop) fx("name", { draw: board("WOJTEK", "#d9a860", "#3a2416", 118), cw: 600, ch: 220, x: 0, y: 1.17 + 0.008 * Math.sin(f * 0.2), z: 0.3, w: 0.66 * Math.max(0.05, pop), h: 0.242 * Math.max(0.05, pop), rot: 0.05 + 0.03 * Math.sin(f * 0.16) });
      burst("bn", 209, 9, 0, 1.17, 0.15, 0.95); man("a", "pol1", 3, { x: -0.8, z: -0.9, expr: "grin", look: 1 }); man("b", "pol3", 4, { x: 0.82, z: -1.0, expr: "grin", look: -1 });
      r.dof = { cInf: 11, focus: [0, 0.6, 0.25] }; break; }
    case 5: { const sip = smootherstep((f - 243) / 8) * (1 - smootherstep((f - 263) / 7));
      bear({ pose: "sit", expr: sip > 0.4 ? "relief" : f < 250 ? "smile" : "grin", L: "lap", R: ["hold", "mouth", sip], tilt: -9 * sip, blink: 0, held: bottle("#7a4a1c", "#f2d05a", -0.2 - 1.15 * sip) }, { x: 0, z: 0, res: 3 });
      man("a", "pol1", 3, { x: 0.95, z: -1.1, expr: f < 258 ? "smile" : "laugh", look: -1 }); r.dof = { cInf: 10, focus: [0, 1.6, 0] }; break; }
    case 6: { const k = Math.min(1, 0.75 + (f - 276) / 24);
      fx("fight", { draw: (p) => fightCloud(p, f - 276, k), cw: 700, ch: 600, x: 0.14 * Math.sin(f * 0.5), y: 0.95 + 0.05 * Math.sin(f * 1.1), z: 0.1, w: 1.75, h: 1.5, rot: 0.06 * Math.sin(f * 0.7) });
      man("a", "pol3", 4, { x: -1.12, z: -1.9, expr: "laugh", wave: Math.sin(f * 0.7) }); man("b", "pol2", 2, { x: 1.2, z: -2.0, expr: "laugh", wave: Math.sin(f * 0.6 + 2) });
      puffs(276, [[-0.9, 0.15, 0.4], [0.9, 0.15, 0.4]], 30, 0.9); r.shake = [0.018 * ((f % 2) * 2 - 1), 0.012 * ((f % 3) - 1), 0]; r.dof = { cInf: 0 }; break; }
    case 7: { const up = smootherstep((f - 312) / 9) * (1 - smootherstep((f - 331) / 8)), ch = f > 326 ? Math.sin((f - 326) * 0.95) : 0, done = f >= 345;
      bear({ expr: f < 324 ? "smile" : done ? "grin" : "smile", L: "hang", R: ["hold", "mouth", up], chew: done ? 0 : 1.6 * ch, look: done ? 0.4 : 0, held: packet(f < 324 ? 4 : 1), blink: 0 }, { x: 0, z: 0, res: 3 });
      if (f >= 326 && f < 344) fx("crumbs", { draw: crumbs((f - 326) / 18), cw: 400, ch: 400, x: 0.02, y: 1.5, z: 0.25, w: 0.6, h: 0.6 });
      man("a", "pol1", 3, { x: 0.74, z: -0.75, expr: f < 324 ? "neutral" : "shock", look: -1, res: 2.6 }); r.dof = { cInf: 9, focus: [0, 1.65, 0] }; break; }
    case 8: {
      for (let k = 0; k < 5; k++) { const w = walk(f, 340, 0.8, 0.42), z = 3.2 - k * 1.15 - 0.8 * ((f - 356) / 30), x = 2.6 + 0.17 * Math.max(0, z + 2.9), up = Math.max(0, -2.9 - z) * 0.72; man("q" + k, ["pol1", "pol3", "pol2", "pol1", "pol2"][k], 3 + k, { x, z, y: up, mode: "march", phase: (w.phase + k * 0.2) % 1, lift: 30, expr: "smile", blob: up < 0.05 }); }
      bear({ expr: "smile", beret: false, look: 0.5, phase: undefined }, { x: 0.75, z: 2.6 }); man("a", "pol2", 12, { x: -0.5, z: 2.7, expr: "smile", look: 1 });
      r.dof = { cInf: 0 }; break; }
    case 9: { const pop = f >= 430 ? back(clamp01((f - 430) / 8)) : 0;
      man("off", "officer", 9, { x: -0.5, z: 0.1, expr: "stern", look: 0.6, wave: pop > 0 ? 0 : undefined, res: 2.6 });
      bear({ expr: f < 437 ? "smile" : "nervous", look: -1, L: f < 437 ? "hang" : "lap", R: f < 437 ? "hang" : "lap" }, { x: 0.52, z: -0.35, size: 1.12 });
      if (pop) fx("nopets", { draw: noPets, cw: 400, ch: 600, x: -0.13, y: 1.43 + 0.3 * pop, z: 0.14, w: 0.62 * pop, h: 0.93 * pop, rot: 0.04 * (1 - spring((f - 436) / 30, 3, 5)) - 0.03 });
      r.shake = [0, shake(f, 437, 0.02), 0]; r.dof = { cInf: 6, focus: [0, 1.3, 0] }; break; }
    case 10: { const t = clamp01((f - 483) / 11), land = f >= 494, s = f >= 502 ? back(clamp01((f - 502) / 8)) : 0, sq = land ? 0.03 * (1 - spring((f - 494) / 30, 3, 6)) : 0;
      bear({ expr: f < 484 ? "nervous" : f < 501 ? "shock" : "grin", look: 0, beret: f >= 483, beretDy: land ? 0 : 420 * (1 - t * t), R: ["hang", "salute", s], blink: 0 }, { x: 0, z: 0, res: 3, bob: -sq });
      burst("bb", 494, 8, 0, 2.15, -0.12, 1.1); r.shake = [0, shake(f, 494, 0.02), 0]; r.dof = { cInf: 9, focus: [0, 1.7, 0] }; break; }
    case 11: { const open = smootherstep((f - 549) / 13), st = f >= 573 ? lerp(1.7, 1, easeOut((f - 573) / 5)) : 0;
      fx("bsh", { draw: (p) => p.poly([[40, 40], [760, 40], [760, 960], [40, 960]], "rgba(60,30,20,.38)", 0), cw: 800, ch: 1000, soft: true, x: 0.025, y: 0.17, z: 0.03, w: 0.72, h: 0.9, rot: -0.05 + 0.02 * smootherstep((f - 522) / 60) });
      fx("book", { draw: paybook(open, st), cw: 800, ch: 1000, x: 0, y: 0.2, z: 0, w: 0.72, h: 0.9, rot: -0.05 + 0.02 * smootherstep((f - 522) / 60) });
      r.shake = [shake(f, 575, 0.012), 0, shake(f + 1, 575, 0.012)]; r.dof = { cInf: 0 }; break; }
    case 12: {
      const ex = [[600, -5, 12.2], [614, 4.5, 11], [628, -1.5, 13.5], [641, 6, 13.2], [650, -6.5, 10.5]];
      ex.forEach(([f0, x, y], k) => { if (f >= f0 && f < f0 + 12) fx("ex" + k, { draw: boom((f - f0) / 12), cw: 400, ch: 400, x, y, z: -37, w: 7, h: 7 }); if (f >= f0 + 4 && f < f0 + 44) fx("sm" + k, { draw: smokeDraw((f - f0 - 4) / 40), cw: 400, ch: 400, soft: true, x, y: y + 1.5, z: -37.5, w: 6, h: 6 }); });
      const x = -3.2 + 1.0 * ((f - 594) / 30); hauler("h0", "pol1", 3, x + 2.4, 0.4); hauler("h1", "pol3", 4, x + 1.3, 0.45); hauler("h2", "pol2", 2, x + 0.1, 0.4);
      bear({ pose: "sit", expr: "neutral", beret: true, look: clamp01((f - 634) / 10) * 1.2 - 0.3, L: "lap", R: "lap", tilt: 5 * smootherstep((f - 634) / 14) }, { x: -0.2, z: 2.3 }); r.dof = { cInf: 0 }; break; }
    case 13: { const x = X13(f); hauler("h0", "pol1", 3, x + 0.95, 0); hauler("h1", "pol3", 4, x - 0.12, 0.05); hauler("h2", "pol2", 2, x - 1.2, 0); r.dof = { cInf: 4, focus: [x, 1.2, 0] }; break; }
    case 14: { const go = f >= 723, z = -2.6 + 1.9 * clamp01((f - 723) / 34) , ph = (f - 723) / 24;
      bear({ expr: f < 712 ? "neutral" : "smile", beret: true, look: go ? 0 : 0.9, phase: go ? ph : undefined, L: go ? ["hang", "lap", 0.4 + 0.4 * Math.sin(ph * 6.28)] : "hang", R: go ? ["hang", "lap", 0.4 - 0.4 * Math.sin(ph * 6.28)] : "hang" }, { x: 0, z, lean: go ? 0.05 * Math.sin(ph * 6.28) : 0, bob: go ? 0.03 * Math.abs(Math.sin(ph * 6.28)) : 0 });
      for (const f0 of [735, 747]) puffs(f0, [[0.25, 0.1, z + 0.2]], 10, 0.5); r.shake = [0, shake(f, 735, 0.012, 5) + shake(f, 747, 0.018, 5), 0]; r.dof = { cInf: 5, focus: [0, 1.5, z] }; break; }
    case 15: { const x = X15(f), ph = (x + 3) / 0.84;
      bear({ phase: ((ph % 1) + 1) % 1, carry: true, expr: "smile", beret: true, held: (p, hx, hy) => { crate(p, hx + 6, hy + 14, 168, 104); crate(p, hx + 2, hy - 90, 168, 104); } }, { x, z: 0.1, bob: 0.02 * Math.abs(Math.sin(ph * 6.28)) }, true);
      hauler("h1", "pol1", 3, x - 1.02, 0, { speed: 0.85, expr: f < 776 ? "pained" : "shock" }); hauler("h0", "pol2", 2, x + 1.25, -0.1, { speed: 0.85 });
      r.dof = { cInf: 4, focus: [x, 1.2, 0] }; break; }
    case 16: { const k = f >= 816 ? back(clamp01((f - 816) / 8)) : 0;
      bear({ expr: f < 818 ? "smile" : "grin", beret: true, look: f < 818 ? -0.8 : 0, R: "salute", stripes: Math.max(0, k) * 1.25, blink: 0 }, { x: 0, z: 0, res: 3 }); burst("bs", 817, 9, -0.48, 1.12, 0.12, 0.8);
      man("a", "pol3", 4, { x: 0.95, z: -0.9, expr: "grin", look: -1 }); r.dof = { cInf: 10, focus: [0, 1.6, 0] }; break; }
    case 17: { const t = clamp01((f - 864) / 8), k = f < 872 ? lerp(2.6, 1, t * t) : 1 + 0.05 * (1 - spring((f - 872) / 30, 4, 7));
      if (f >= 864) fx("badge", { draw: badge, cw: 700, ch: 700, x: 5.95, y: 1.12, z: f < 872 ? lerp(0.9, 0.06, t * t) : 0.06, w: 0.78 * k, h: 0.78 * k, rot: f < 872 ? 0.5 * (1 - t) : 0 });
      burst("bd", 872, 9, 5.95, 1.12, 0.03, 1.5); man("a", "pol1", 3, { x: 5.18, z: 0.3, expr: f < 872 ? "smile" : "laugh", look: 1, res: 2.6 });
      r.shake = [shake(f, 872, 0.03), shake(f + 1, 872, 0.025), 0]; r.dof = { cInf: 4, focus: [5.95, 1.3, 0.05] }; break; }
    case 18: bear({ pose: "sit", expr: "relief", L: "lap", R: "lap", tilt: 3 * Math.sin(f * 0.07) }, { x: ROCK[0], y: ROCK[1], z: ROCK[2], blob: false }); r.dof = { cInf: 0 }; break;
    case 19: { const k = smootherstep((f - 963) / 13), rain = f >= 973;
      bear({ pose: "sit", expr: f < 973 ? "relief" : f < 979 ? "shock" : "stern", look: 0, L: "lap", R: "lap", blink: f > 988 && f < 992 ? 1 : 0 }, { x: ROCK[0], y: ROCK[1], z: ROCK[2], blob: false, res: 2.6 });
      fx("rcloud", { draw: rainCloud, cw: 640, ch: 320, x: lerp(2.6, 0, k), y: 3.42 + 0.02 * Math.sin(f * 0.2), z: -1.45, w: 1.5, h: 0.75 }); if (rain) fx("rain", { draw: rainDraw(f - 973), cw: 700, ch: 900, soft: true, x: 0, y: 2.25, z: -1.2, w: 1.25, h: 1.95, opacity: 0.9 });
      r.dof = { cInf: 4, focus: [0, 2.5, -1.6] }; break; }
    case 20: { const wk = clamp01((f - 1003) / 40), x = lerp(2.1, 0.12, smootherstep(wk * 0.9 + 0.05)), w = walk(f, 1003, 1.35, 0.46), mv = wk < 0.97;
      for (const [n, o, s, dx, dz] of [["v1", "vet1", 2, 0, 0.1], ["v2", "vet2", 4, 0.62, -0.05]]) man(n, o, s, { x: x + dx, z: 2.1 + dz, view: "side", facing: -1, mode: mv ? "march" : "stand", phase: (w.phase + s * 0.2) % 1, stride: 0.57, expr: "smile" });
      const see = f >= 1024; bear({ pose: see ? "stand" : "sit", expr: f < 1024 ? "dazed" : f < 1036 ? "shock" : "laugh", look: 0.8, L: see && f >= 1036 ? "up" : "lap", R: see && f >= 1036 ? "up" : "lap" }, { x: ROCK[0] - 0.3, y: ROCK[1] + (see ? 0.12 * Math.abs(Math.sin((f - 1024) * 0.3)) : 0), z: ROCK[2], blob: false });
      r.dof = { cInf: 3, focus: [0.3, 1.4, 1.5] }; break; }
    case 21: { const wv = f < 1088, side = f >= 1092 && f < 1112, end = f >= 1112;
      man("v1", "vet1", 2, { x: 0.34, z: 2.05, expr: end ? "grin" : wv ? "smile" : "neutral", wave: wv ? Math.sin(f * 0.55) : undefined, look: side ? 1.8 : 0, res: 2.6 });
      man("v2", "vet2", 4, { x: -0.34, z: 2.05, expr: end ? "grin" : wv ? "smile" : "neutral", wave: wv ? Math.sin(f * 0.5 + 1.5) : undefined, look: side ? -1.8 : 0, res: 2.6 }); r.dof = { cInf: 7, focus: [0, 1.4, 2.05] }; break; }
    case 22: {
      for (const [n, o, s, f0, x] of [["v1", "vet1", 2, 1125, 0.5], ["v2", "vet2", 4, 1134, -0.35]]) { const t = clamp01((f - f0) / 18), z = lerp(1.65, -0.35, t), y = 1.15 * Math.sin(Math.PI * t); man(n, o, s, { x, z, y, view: "side", facing: 1, mode: "march", phase: (0.1 + 0.5 * t) % 1, stride: 0.95, expr: t > 0 ? "grin" : "smile", lean: -0.45 * Math.sin(Math.PI * t), blob: y < 0.1 }); }
      bear({ expr: "laugh", beret: false, L: "up", R: "up" }, { x: -2.2, z: -0.75, bob: 0.08 * Math.abs(Math.sin(f * 0.4)) });
      puffs(1143, [[0.6, 0.12, -0.35]], 12, 0.6); r.shake = [0, shake(f, 1143, 0.02, 5), 0]; r.dof = { cInf: 0 }; break; }
    case 23: { const fight = f < 1180, pop = f >= 1178 ? back(clamp01((f - 1178) / 9)) : 0;
      if (fight) { const k = f < 1174 ? 1 : 1 - (f - 1174) / 12; fx("fight", { draw: (p) => fightCloud(p, f - 1155, k), cw: 700, ch: 600, x: 0.12 * Math.sin(f * 0.5), y: 1.05 + 0.05 * Math.sin(f * 1.1), z: 0.1, w: 1.95, h: 1.67, rot: 0.06 * Math.sin(f * 0.7) }); r.shake = [0.015 * ((f % 2) * 2 - 1), 0.01 * ((f % 3) - 1), 0]; }
      if (pop) { const s = 0.75 + 0.25 * pop, j = 0.02 * Math.sin((f - 1178) * 0.45), b = { expr: "laugh", L: "hug", R: "hug", look: 0 };
        bear({ ...b, part: "noarms" }, { x: 0, z: -0.1, size: BS * s, bob: j, res: 2.6 }); for (const [n, o, sd, x] of [["v1", "vet1", 2, -0.4], ["v2", "vet2", 4, 0.4]]) man(n, o, sd, { x, z: 0.1, y: 0.3 + j, size: 0.86 * s, expr: "laugh", lean: -x * 0.2, blob: false });
        bear({ ...b, part: "arms" }, { name: "arms", x: 0, z: 0.2, size: BS * s * 0.95, bob: j + 0.04, blob: false, res: 2.6 }); puffs(1178, [[-0.8, 0.2, 0.3], [0.8, 0.2, 0.3], [0, 0.12, 0.4]], 22, 1.0); }
      r.dof = { cInf: 5, focus: [0, 1.4, 0.1] }; break; }
  }
  if (r.dof?.focus) r.dof.focus = [r.dof.focus[0] + d, r.dof.focus[1], r.dof.focus[2]];
  for (const [a, b] of FLASHES) if (f >= a && f < b) r.flash = [1, 0.75, 0.45, 0.2][f - a];
  return r;
}
