// THE CHOCOLATE BAR THAT INVENTED THE MICROWAVE — story module (PDF Step 10). Shot plan: ../PLAN.md
// 9:16 · 1389 frames (voice 46.29 s) · sets: LAB (1945 / 1947, origin) · MOL (molecule stage, x = -60) · KITCHEN (today, x = +60)
import * as THREE from "three";
import { camFromKeys, walk, idle, blinkAt, shake, smootherstep, easeOut, back, spring, clamp01, lerp, hash, noise1 } from "./motion.js";
import { planksHD, beamHD, marble, ctex, rng } from "./paint.js";
import { fxBurst, fxPuff, INK } from "./toon.js";

export const SIZE = [1080, 1920];
export const TOTAL = 1389;
export const CARD_K = 2;
const S = (id, a, b, light, set, desc) => ({ id, a, b, light, set, desc });
export const SHOTS = [
  S(1, 0, 58, "day", "lab", "MCU Percy at the radar"), S(2, 58, 108, "day", "lab", "insert: candy in pocket"),
  S(3, 108, 158, "day", "lab", "reaction CU: melted"), S(4, 158, 245, "day", "lab", "wide crane: 1945 lab"),
  S(5, 245, 310, "day", "lab", "low angle: radar cabinet"), S(6, 310, 392, "day", "lab", "MCU: sticky mess"),
  S(7, 392, 456, "day", "lab", "side tracking: walks to the horn"), S(8, 456, 542, "day", "lab", "insert: kernel bag"),
  S(9, 542, 618, "day", "lab", "bird's eye: popcorn explodes"), S(10, 618, 672, "day", "lab", "medium: raw egg"),
  S(11, 672, 750, "day", "lab", "low 3/4: coworker leans in"), S(12, 750, 818, "day", "lab", "reaction CU: egg in face"),
  S(13, 818, 905, "night", "mol", "environment move: molecules"), S(14, 905, 993, "golden", "mol", "bird's eye: heat"),
  S(15, 993, 1075, "day", "lab47", "low angle: Radarange"), { ...S(16, 1075, 1140, "day", "lab47", "side two-shot: pushing"), sun: { az: -70, el: 45 } },
  S(17, 1140, 1215, "day", "kitchen", "wide: kitchen today"), S(18, 1215, 1295, "golden", "lab", "MCU: bonus envelope"),
  S(19, 1295, 1335, "dramatic", "lab", "insert: two dollars"), S(20, 1335, 1389, "dramatic", "lab", "reaction CU: popcorn"),
];
export const FLASHES = [[158, 162], [993, 997], [1140, 1144]];
export const PLANNED = [[557, 567], [757, 767], [1113, 1123]];   // impact shakes
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// ---------------------------------------------------------------- layout
const MX = -60, KX = 60;
const P0 = [-0.75, 0, 0.1];          // Percy's spot at the radar
const PH = [-0.45, 0, -0.25];        // Percy's spot at the horn
const KETTLE = [-0.15, 0.9, -0.75];  // kettle on the little table (in front of the horn)
const CW = [0.42, 0, -0.08];         // coworker's spot by the kettle
const POP0 = [-0.3, 1.25, -0.2];     // where the kernel bag bursts
const RR0 = [-0.6, 0, 1.35];         // Radarange start (shot 16 slides it to +0.95 m)

// ---------------------------------------------------------------- cameras  (f, pos, look, fov, roll; dur = glide frames)
const G = (a, b, A, B) => [{ f: a, ...A }, { f: b - 1, dur: b - 1 - a, ...B }];   // one continuous move over the shot
const rrX = (f) => RR0[0] + 0.95 * smootherstep((f - 1078) / 34);
const lean12 = (f) => lerp(0.13, -0.06, f >= 757 ? spring((f - 757) / 30, 1.6, 4) : 0);
const percyWalkX = (f) => lerp(-1.65, PH[0], smootherstep((f - 394) / 50));
const CAMS = {
  1: G(0, 58, { pos: [-0.5, 1.44, 1.8], look: [-0.74, 1.34, 0.1], fov: 40 }, { pos: [-0.56, 1.43, 1.5], look: [-0.74, 1.34, 0.1], fov: 40 }),
  2: G(58, 108, { pos: [-0.6, 1.14, 1.12], look: [-0.64, 1.07, 0.1], fov: 40 }, { pos: [-0.6, 1.12, 0.98], look: [-0.64, 1.03, 0.1], fov: 40, roll: -2 }),
  3: G(108, 158, { pos: [-0.7, 1.5, 1.08], look: [-0.75, 1.43, 0.1], fov: 40 }, { pos: [-0.71, 1.49, 0.86], look: [-0.75, 1.42, 0.1], fov: 40, roll: 3 }),
  4: G(158, 245, { pos: [2.4, 3.2, 3.7], look: [-0.5, 0.9, -1.3], fov: 52 }, { pos: [1.8, 1.9, 3.3], look: [-0.5, 1.0, -1.0], fov: 50 }),
  5: G(245, 310, { pos: [-1.55, 0.32, 2.0], look: [-0.15, 1.45, -0.45], fov: 52 }, { pos: [-1.2, 0.3, 2.3], look: [-0.2, 1.5, -0.45], fov: 50 }),
  6: G(310, 392, { pos: [-0.62, 1.36, 1.55], look: [-0.73, 1.24, 0.1], fov: 40 }, { pos: [-0.66, 1.35, 1.28], look: [-0.73, 1.24, 0.1], fov: 40 }),
  8: G(456, 542, { pos: [-0.72, 1.3, 0.95], look: [-0.15, 1.18, -0.6], fov: 42 }, { pos: [-0.66, 1.28, 0.78], look: [-0.15, 1.18, -0.6], fov: 42 }),
  9: G(542, 618, { pos: [0.5, 3.3, 2.3], look: [-0.25, 0.55, -0.45], fov: 56 }, { pos: [0.4, 3.2, 2.0], look: [-0.25, 0.55, -0.45], fov: 54 }),
  10: G(618, 672, { pos: [-0.15, 1.25, 1.95], look: [-0.3, 1.0, -0.45], fov: 42 }, { pos: [-0.42, 1.25, 1.85], look: [-0.32, 1.0, -0.45], fov: 42 }),
  11: G(672, 750, { pos: [1.35, 0.5, 1.95], look: [0.0, 1.18, -0.45], fov: 46 }, { pos: [1.18, 0.52, 1.62], look: [0.05, 1.2, -0.45], fov: 46 }),
  12: [{ f: 750, pos: [0.36, 1.48, 1.05], look: [0.3, 1.4, -0.08], fov: 40 }, { f: 756, dur: 6, pos: [0.36, 1.48, 1.03], look: [0.3, 1.4, -0.08], fov: 40 },
    { f: 772, dur: 14, pos: [0.4, 1.47, 0.92], look: [0.36, 1.4, -0.08], fov: 40, roll: 4 }],
  13: G(818, 905, { pos: [MX + 0.2, 3.1, 4.7], look: [MX, 1.75, 0], fov: 45 }, { pos: [MX + 0.3, 2.15, 1.85], look: [MX, 1.55, 0], fov: 45 }),
  14: G(905, 993, { pos: [MX + 0.35, 4.3, 1.75], look: [MX, 1.45, 0], fov: 46 }, { pos: [MX + 0.2, 3.5, 1.15], look: [MX, 1.45, 0], fov: 46 }),
  15: G(993, 1075, { pos: [-0.2, 0.3, 4.1], look: [-0.78, 1.2, 1.6], fov: 52 }, { pos: [-0.28, 0.75, 3.8], look: [-0.76, 1.7, 1.6], fov: 52 }),
  17: G(1140, 1215, { pos: [KX + 0.25, 1.4, 1.4], look: [KX + 0.25, 1.1, -2.2], fov: 48 }, { pos: [KX + 0.2, 1.55, 3.2], look: [KX + 0.25, 1.1, -2.2], fov: 48 }),
  18: G(1215, 1295, { pos: [-0.9, 1.4, 1.5], look: [-0.74, 1.3, 0.1], fov: 40 }, { pos: [-0.86, 1.4, 1.22], look: [-0.74, 1.3, 0.1], fov: 40 }),
  19: G(1295, 1335, { pos: [-0.6, 1.1, 1.0], look: [-0.63, 1.05, 0.1], fov: 40 }, { pos: [-0.6, 1.09, 0.84], look: [-0.63, 1.05, 0.1], fov: 40, roll: 4 }),
  20: G(1335, 1389, { pos: [-0.73, 1.5, 1.02], look: [-0.75, 1.43, 0.1], fov: 40 }, { pos: [-0.73, 1.48, 0.8], look: [-0.75, 1.42, 0.1], fov: 40, roll: -4 }),
};
export const cam = (f, shot = shotAt(f)) => {
  if (shot.id === 7) { const x = percyWalkX(f); return { pos: [x + 0.25, 1.22, 2.55], look: [x + 0.1, 1.05, -0.3], fov: 44, roll: 0 }; }
  if (shot.id === 12) { const hx = CW[0] - 0.012 - 1.45 * Math.sin(lean12(f)), k = smootherstep((f - 756) / 30), d = lerp(1.08, 0.92, k);
    return { pos: [hx + 0.04, 1.48, CW[2] + d], look: [hx, 1.42, CW[2]], fov: 40, roll: 4 * smootherstep((f - 758) / 14) }; }
  if (shot.id === 16) { const x = rrX(f); return { pos: [x - 0.25, 1.05, 4.6], look: [x - 0.7, 1.0, 1.6], fov: 46, roll: 0 }; }
  return camFromKeys(CAMS[shot.id], f);
};

// ---------------------------------------------------------------- painted textures (story-specific)
const labWallTex = () => ctex("labwall", 1024, 512, (g, r) => {
  g.fillStyle = "#cdd6c4"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(150,165,140,${0.08 + 0.08 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 340, 40 + r() * 90, 20 + r() * 40, 0, 0, 7); g.fill(); }
  g.fillStyle = "#5f7a6a"; g.fillRect(0, 350, 1024, 162); g.fillStyle = "#3e5246"; g.fillRect(0, 346, 1024, 8);
  for (const x0 of [90, 430, 770]) {   // windows: sky + radar mast outside
    const gr = g.createLinearGradient(0, 70, 0, 300); gr.addColorStop(0, "#5f97d8"); gr.addColorStop(1, "#bcd6ef");
    g.fillStyle = gr; g.fillRect(x0, 70, 170, 230);
    g.fillStyle = "#8a9aa6"; g.fillRect(x0 + 110, 150, 6, 150); g.beginPath(); g.ellipse(x0 + 113, 150, 30, 12, -0.3, 0, 7); g.fill();
    g.strokeStyle = "#2b2f36"; g.lineWidth = 10; g.strokeRect(x0, 70, 170, 230); g.lineWidth = 6;
    g.beginPath(); g.moveTo(x0 + 85, 70); g.lineTo(x0 + 85, 300); g.moveTo(x0, 185); g.lineTo(x0 + 170, 185); g.stroke();
    g.fillStyle = "#b9b2a2"; g.fillRect(x0 - 10, 300, 190, 14);
  }
});
const kitchenWallTex = () => ctex("kitwall", 1024, 512, (g, r) => {
  g.fillStyle = "#f3e7cf"; g.fillRect(0, 0, 1024, 512);
  for (let y = 300; y < 512; y += 28) for (let x = (y / 28) % 2 ? 0 : 20; x < 1024; x += 40) { g.fillStyle = r() < 0.5 ? "#e9f0f1" : "#dfe9eb"; g.fillRect(x + 2, y + 2, 36, 24); }
  const x0 = 380; const gr = g.createLinearGradient(0, 40, 0, 250); gr.addColorStop(0, "#6aa6e6"); gr.addColorStop(1, "#cfe3f5");
  g.fillStyle = gr; g.fillRect(x0, 40, 260, 210); g.fillStyle = "#7fbf5a"; g.beginPath(); g.ellipse(x0 + 80, 250, 120, 50, 0, Math.PI, 0); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.strokeRect(x0, 40, 260, 210); g.lineWidth = 8; g.beginPath(); g.moveTo(x0 + 130, 40); g.lineTo(x0 + 130, 250); g.stroke();
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x0 - 7, 33, 274, 224);
});
const labelTex = () => ctex("radarange_label", 512, 96, (g) => {
  g.fillStyle = "#efe6cc"; g.fillRect(0, 0, 512, 96); g.strokeStyle = "#2b2f36"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 88);
  g.fillStyle = "#24324a"; g.font = "bold 58px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("RADARANGE", 256, 52);
});

// ---------------------------------------------------------------- world
const W = {};   // animated world objects
export function build(ctx) {
  const { THREE: T, root, mat, tbox } = ctx;
  const add = (m, x, y, z, parent = root) => { m.position.set(x, y, z); parent.add(m); return m; };
  const box = (w, h, d, material, x, y, z, texel = 1.5, parent = root) => add(tbox(w, h, d, material, texel), x, y, z, parent);
  const glow = (r, g, b) => new T.MeshBasicMaterial({ color: new T.Color(r, g, b) });
  const steel = mat("#7d8790"), steelLt = mat("#a7b0b7"), dark = mat("#2b2f36"), wood = mat(beamHD()), black = mat("#1d1f24");

  // ===== LAB (1945 / 1947) =====
  const lab = W.lab = new T.Group(); root.add(lab);
  const floor = new T.Mesh(new T.PlaneGeometry(13, 10), mat(planksHD(), { repeat: [5, 4] })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.5); floor.receiveShadow = true; lab.add(floor);
  const back = new T.Mesh(new T.PlaneGeometry(13, 4), mat(labWallTex())); back.position.set(0, 2, -5.4); back.receiveShadow = true; lab.add(back);
  for (const sx of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(10, 4), mat("#cdd6c4")); w.rotation.y = -sx * Math.PI / 2; w.position.set(sx * 6.5, 2, -0.5); w.receiveShadow = true; lab.add(w); }
  const ceil = new T.Mesh(new T.PlaneGeometry(13, 10), mat("#dedbd0")); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4, -0.5); lab.add(ceil);
  for (const z of [-3.2, -0.8, 1.6]) { add(new T.Mesh(new T.CylinderGeometry(0.28, 0.36, 0.18, 16), steelLt), -1.5, 3.86, z, lab); const b = add(new T.Mesh(new T.SphereGeometry(0.16, 12, 8), glow(2.2, 2.0, 1.5)), -1.5, 3.74, z, lab); b.layers.set(ctx.NOINK); }
  // back bench with equipment + oscilloscope
  box(5, 0.08, 0.9, wood, -2.2, 0.9, -4.8, 1.5, lab);
  for (const x of [-4.5, 0.1]) box(0.08, 0.9, 0.85, wood, x, 0.45, -4.8, 1, lab);
  box(0.9, 0.6, 0.6, mat("#56705f"), -3.6, 1.24, -4.85, 1, lab); box(0.7, 0.5, 0.55, steel, -2.6, 1.19, -4.85, 1, lab);
  W.scope = add(new T.Mesh(new T.PlaneGeometry(0.4, 0.3), glow(0.25, 1.6, 0.6)), -2.6, 1.22, -4.565, lab);
  box(0.6, 0.9, 0.5, mat("#6f6250"), -1.4, 1.39, -4.85, 1, lab);
  add(new T.Mesh(new T.TorusGeometry(0.16, 0.05, 8, 20), black), -0.6, 0.99, -4.7, lab).rotation.x = Math.PI / 2;
  // shelves with jars on the left wall
  for (const y of [1.3, 1.9]) { box(0.35, 0.05, 2.4, wood, -6.3, y, -2.5, 1, lab); for (let i = 0; i < 5; i++) add(new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.22, 10), mat(["#9fc3d6", "#d8b46a", "#a7c58a"][i % 3])), -6.3, y + 0.13, -3.4 + i * 0.45, lab); }
  // the radar cabinet (magnetron set)
  const cab = W.cab = new T.Group(); cab.position.set(1.15, 0, -0.75); lab.add(cab);
  box(1.0, 1.9, 0.8, steel, 0, 0.95, 0, 1, cab); box(1.06, 0.06, 0.86, dark, 0, 1.92, 0, 1, cab);
  for (let i = 0; i < 6; i++) box(0.5, 0.025, 0.02, black, 0.1, 0.3 + i * 0.07, 0.41, 1, cab);       // vents
  for (const [x, y] of [[-0.25, 1.45], [0.15, 1.45]]) add(new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.03, 20), mat("#f1ecdf")), x, y, 0.41, cab).rotation.x = Math.PI / 2;
  for (const x of [-0.3, -0.1, 0.1, 0.3]) add(new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.05, 12), black), x, 1.1, 0.42, cab).rotation.x = Math.PI / 2;
  W.cabScreen = add(new T.Mesh(new T.PlaneGeometry(0.3, 0.18), glow(0.3, 1.4, 0.55)), 0.05, 0.82, 0.405, cab);
  W.lamp = add(new T.Mesh(new T.SphereGeometry(0.07, 12, 8), glow(3, 0.3, 0.2)), 0.3, 2.0, 0.2, cab);
  // waveguide + horn pointing -x, with the glowing mouth
  box(0.5, 0.16, 0.16, steelLt, -0.72, 1.2, 0, 1, cab);
  const horn = add(new T.Mesh(new T.CylinderGeometry(0.22, 0.09, 0.34, 4, 1, true), mat("#a7b0b7", { side: T.DoubleSide })), -1.12, 1.2, 0, cab);
  horn.rotation.order = "ZXY"; horn.rotation.z = Math.PI / 2; horn.rotation.y = Math.PI / 4; horn.castShadow = true;
  W.hornGlow = add(new T.Mesh(new T.CircleGeometry(0.15, 24), glow(3.2, 1.3, 0.4)), -1.27, 1.2, 0, cab); W.hornGlow.rotation.y = -Math.PI / 2;
  W.hornGlow.layers.set(ctx.NOINK);
  // cables from the cabinet across the floor
  const cable = new T.CatmullRomCurve3([new T.Vector3(1.6, 0.4, -1.1), new T.Vector3(2.2, 0.03, -1.6), new T.Vector3(3.5, 0.03, -2.4), new T.Vector3(4.6, 0.03, -4.0), new T.Vector3(4.8, 0.6, -5.3)]);
  add(new T.Mesh(new T.TubeGeometry(cable, 40, 0.03, 6), black), 0, 0, 0, lab);
  // little table + kettle (egg)
  box(0.6, 0.05, 0.5, wood, KETTLE[0], 0.8, KETTLE[2], 1, lab);
  for (const [dx, dz] of [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]]) box(0.04, 0.8, 0.04, wood, KETTLE[0] + dx, 0.4, KETTLE[2] + dz, 1, lab);
  W.kettle = add(new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.17, 16, 1, true), mat("#a7b0b7", { side: T.DoubleSide })), KETTLE[0], 0.91, KETTLE[2], lab);
  add(new T.Mesh(new T.CircleGeometry(0.1, 16), dark), KETTLE[0], 0.95, KETTLE[2], lab).rotation.x = -Math.PI / 2;
  // stool + crate
  box(0.4, 0.05, 0.4, wood, -2.3, 0.65, -1.4, 1, lab); for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) box(0.04, 0.65, 0.04, wood, -2.3 + dx, 0.32, -1.4 + dz, 1, lab);
  box(0.6, 0.45, 0.5, wood, 2.6, 0.225, -2.6, 1, lab);
  // the 1947 Radarange (shots 15-16 only)
  const rr = W.rr = new T.Group(); lab.add(rr); rr.visible = false;
  box(0.75, 1.8, 0.7, mat("#9aa3ab"), 0, 0.9, 0, 1, rr); box(0.8, 0.06, 0.75, dark, 0, 1.82, 0, 1, rr);
  box(0.6, 0.72, 0.03, mat("#7f8890"), 0, 0.82, 0.36, 1, rr);
  add(new T.Mesh(new T.PlaneGeometry(0.36, 0.24), new T.MeshBasicMaterial({ color: "#2a3346" })), 0, 0.9, 0.38, rr);
  add(new T.Mesh(new T.PlaneGeometry(0.62, 0.12), mat(labelTex())), 0, 1.5, 0.355, rr);
  for (const x of [-0.18, 0, 0.18]) add(new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.05, 12), black), x, 1.32, 0.37, rr).rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) box(0.5, 0.02, 0.02, black, 0, 0.18 + i * 0.05, 0.36, 1, rr);

  // ===== MOLECULE STAGE =====
  const mol = W.mol = new T.Group(); root.add(mol);
  const mfloor = new T.Mesh(new T.PlaneGeometry(40, 40), mat("#26304d")); mfloor.rotation.x = -Math.PI / 2; mfloor.position.set(MX, 0, 0); mfloor.receiveShadow = true; mol.add(mfloor);
  add(new T.Mesh(new T.CylinderGeometry(0.5, 0.7, 0.3, 24), mat("#e9dcc3")), MX, 0.15, 0, mol);
  add(new T.Mesh(new T.SphereGeometry(1.2, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat("#f1e3c9", { side: T.DoubleSide })), MX, 1.5, 0, mol).castShadow = true;
  add(new T.Mesh(new T.TorusGeometry(1.2, 0.05, 10, 48), mat("#c8553d")), MX, 1.5, 0, mol).rotation.x = Math.PI / 2;
  add(new T.Mesh(new T.CircleGeometry(1.17, 48), mat("#e38a35")), MX, 1.42, 0, mol).rotation.x = -Math.PI / 2;

  // ===== KITCHEN (today) =====
  const kit = W.kit = new T.Group(); root.add(kit);
  const kfloor = new T.Mesh(new T.PlaneGeometry(8, 7), mat(marble("#efe9dd"), { repeat: [4, 3.5] })); kfloor.rotation.x = -Math.PI / 2; kfloor.position.set(KX, 0, -0.5); kfloor.receiveShadow = true; kit.add(kfloor);
  add(new T.Mesh(new T.PlaneGeometry(8, 3.4), mat(kitchenWallTex())), KX, 1.7, -3.0, kit);
  for (const sx of [-1, 1]) add(new T.Mesh(new T.PlaneGeometry(7, 3.4), mat("#f3e7cf")), KX + sx * 4, 1.7, -0.5, kit).rotation.y = -sx * Math.PI / 2;
  const cabW = mat("#f4f1ea"), top = mat("#3b3f45");
  box(3.6, 0.88, 0.62, cabW, KX + 0.3, 0.44, -2.65, 1, kit); box(3.7, 0.05, 0.66, top, KX + 0.3, 0.905, -2.65, 1, kit);
  for (let i = 0; i < 4; i++) box(0.04, 0.6, 0.02, mat("#c9c4b8"), KX - 1.15 + i * 0.9, 0.48, -2.33, 1, kit);
  box(1.2, 0.7, 0.35, cabW, KX - 1.0, 2.25, -2.8, 1, kit); box(1.2, 0.7, 0.35, cabW, KX + 1.6, 2.25, -2.8, 1, kit);
  box(0.8, 1.95, 0.7, mat("#c9ced3"), KX - 1.95, 0.975, -2.6, 1, kit);
  const mw = W.mw = new T.Group(); mw.position.set(KX + 0.3, 0.93, -2.62); kit.add(mw);
  box(0.56, 0.32, 0.42, mat("#2a2c30"), 0, 0.16, 0, 1, mw);
  W.mwWin = add(new T.Mesh(new T.PlaneGeometry(0.32, 0.2), glow(1.5, 1.1, 0.5)), -0.07, 0.17, 0.212, mw);
  add(new T.Mesh(new T.PlaneGeometry(0.09, 0.2), glow(0.3, 1.2, 0.5)), 0.19, 0.17, 0.212, mw);
  add(new T.Mesh(new T.CylinderGeometry(0.17, 0.1, 0.12, 20), mat("#d9644a")), KX + 1.1, 0.99, -2.55, kit);
  add(new T.Mesh(new T.SphereGeometry(0.18, 14, 10), mat("#5aa04a")), KX - 0.7, 1.15, -2.7, kit);
  add(new T.Mesh(new T.CylinderGeometry(0.1, 0.08, 0.18, 12), mat("#c8553d")), KX - 0.7, 1.0, -2.7, kit);

  ctx.clouds(6, 600, 160, 5);
}

// ---------------------------------------------------------------- 2D props (Pen; card design units for held props, canvas px for fx)
const candy = (p, x, y, u, melt) => {   // bar standing up: red wrapper below, chocolate on top, drooping with melt 0..1+
  const w = 13 * u, h = 30 * u, top = y - h, sag = 10 * u * Math.min(1.4, melt), pts = [[x - w / 2, y - 0.45 * h]];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([x - w / 2 + w * t + sag * 0.6 * Math.sin(t * Math.PI), top + sag * (0.4 + 0.6 * Math.sin(t * Math.PI))]); }
  pts.push([x + w / 2, y - 0.45 * h]);
  p.poly(pts, "#5b3420", 2.2 * u);
  if (melt > 0.05) for (const [dx, L] of [[-0.3, 1], [0.15, 0.7], [0.4, 0.45]]) { const x0 = x + dx * w, y0 = y - 0.45 * h; p.line([[x0, y0], [x0, y0 + 16 * u * melt * L]], "#5b3420", 3.2 * u); }
  p.poly([[x - w / 2 - u, y - 0.48 * h], [x + w / 2 + u, y - 0.48 * h], [x + w / 2, y], [x - w / 2, y]], "#c8323a", 2.2 * u);
  p.stroke([[x - w / 2, y - 0.25 * h], [x + w / 2, y - 0.25 * h]], 2.5 * u, "#f2d05a");
};
const bag = (p, x, y, u, puff) => {
  const k = 1 + 0.45 * puff, w = 24 * u * k, h = 28 * u * (1 + 0.25 * puff), y0 = y - 4 * u, pts = [];
  for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI; pts.push([x + (w / 2) * Math.cos(a), y0 - h + (h * 0.3 + puff * 6 * u) * Math.sin(a) * 0.4]); }
  pts.push([x + w * 0.42, y0], [x - w * 0.42, y0]);
  p.poly(pts, "#c9a26b", 2.4 * u);
  p.stroke([[x - w * 0.3, y0 - h * 0.45], [x + w * 0.3, y0 - h * 0.45]], 1.5 * u, "#8a6a3c");
};
const egg = (p, x, y, u, s = 1) => p.ell(x, y - 9 * u * s, 8 * u * s, 10.5 * u * s, "#fbf6ea", 2.2 * u);
const coins = (p, x, y, u) => {
  for (const [dx, dy] of [[-7, -2], [7, -8]]) {
    p.ell(x + dx * u, y + dy * u, 10 * u, 10 * u, "#c9ced4", 2.4 * u); p.ell(x + dx * u, y + dy * u, 7 * u, 7 * u, null, 1.2 * u);
    const [tx, ty] = p.P(x + dx * u, y + dy * u + 0.5 * u);
    p.g.save(); p.g.fillStyle = "#4a5560"; p.g.font = `bold ${Math.round(9 * u)}px sans-serif`; p.g.textAlign = "center"; p.g.textBaseline = "middle"; p.g.fillText("$1", tx, ty); p.g.restore();
  }
};
const envelope = (p, x, y, u, s) => { const w = 30 * u * s, h = 20 * u * s, y0 = y - h; p.poly([[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y], [x - w / 2, y]], "#f6f1e4", 2.2 * u); p.stroke([[x - w / 2, y0], [x, y0 + h * 0.55], [x + w / 2, y0]], 1.8 * u, INK); };
const popcornDraw = (seed) => (p) => {
  const r = rng(seed), c = 64;
  for (let i = 0; i < 5; i++) { const a = i * 1.25 + r(), d = 14 + 6 * r(); p.ell(c + d * Math.cos(a), c + d * Math.sin(a), 18 + 6 * r(), 16 + 5 * r(), "#fffaf0", 4); }
  p.ell(c, c, 20, 18, "#fffaf0", 0); p.ell(c + 4, c + 6, 7, 5, "#f2c14e", 0);
};
const moleculeDraw = (p) => {
  p.ell(256 - 150, 170, 72, 72, "#f7fbff", 9); p.ell(256 + 150, 170, 72, 72, "#f7fbff", 9);
  p.ell(256, 300, 135, 130, "#4aa3df", 10); p.ell(220, 255, 28, 20, "rgba(255,255,255,.55)", 0);
};
const heatDraw = (t) => (p) => { for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k <= 20; k++) pts.push([140 + i * 115 + 24 * Math.sin(k * 0.7 + t * 6 + i), 480 - k * 22]); p.line(pts, "#ff9a3c", 14); } };
const steamDraw = (t) => (p) => { for (let i = 0; i < 4; i++) p.ell(256 + 70 * Math.sin(i * 2 + t), 330 - i * 60 - 40 * t, 70 + 20 * i, 55 + 15 * i, `rgba(255,255,255,${(0.55 * (1 - t)).toFixed(3)})`, 0); };

// ---------------------------------------------------------------- popcorn physics (burst at 557, pieces stay on the floor in shots 9-12)
const POPS = Array.from({ length: 36 }, (_, i) => {
  const a = hash(i, 1) * Math.PI * 2, sp = 1.2 + 1.6 * hash(i, 2);
  return { v: [Math.cos(a) * sp, 2.2 + 2.0 * hash(i, 3), Math.sin(a) * sp * 0.8], spin: (hash(i, 4) - 0.5) * 8, s: 0.11 + 0.05 * hash(i, 5) };
});
const popAt = (k, f) => {
  const P = POPS[k], t = Math.max(0, (f - 557) / 30), g = 9.8, y0 = POP0[1];
  const tl = (P.v[1] + Math.sqrt(P.v[1] ** 2 + 2 * g * (y0 - 0.06))) / g, tt = Math.min(t, tl);
  return [POP0[0] + P.v[0] * tt, Math.max(0.06, y0 + P.v[1] * tt - 0.5 * g * tt * tt), POP0[2] + P.v[2] * tt, P.spin * tt];
};

// ---------------------------------------------------------------- per frame
export function frame(f, ctx, shot = shotAt(f)) {
  const id = shot.id, r = {}, set = shot.set;
  W.lab.visible = set === "lab" || set === "lab47"; W.mol.visible = set === "mol"; W.kit.visible = set === "kitchen"; W.rr.visible = set === "lab47";
  // secondary motion: magnetron glow pulse, blinking lamp, screen flicker, microwave light
  const pulse = 0.75 + 0.25 * Math.sin(f * 0.9) + 0.1 * noise1(f * 0.4, 3);
  W.hornGlow.scale.setScalar(0.85 + 0.25 * pulse); W.hornGlow.material.color.setRGB(3.2 * pulse, 1.3 * pulse, 0.4 * pulse);
  W.lamp.material.color.setRGB(Math.floor(f / 15) % 2 ? 3 : 0.4, 0.25, 0.2);
  W.scope.material.color.setRGB(0.25, 1.4 + 0.3 * Math.sin(f * 0.7), 0.6); W.cabScreen.material.color.setRGB(0.3, 1.2 + 0.3 * Math.sin(f * 1.3 + 1), 0.55);
  W.mwWin.material.color.setRGB(1.5 + 0.2 * Math.sin(f * 0.5), 1.1, 0.5);
  if (id === 16) W.rr.position.set(rrX(f), f >= 1113 && f < 1115 ? -0.035 : 0, RR0[2]); else W.rr.position.set(-0.45, 0, RR0[2]);

  const ip = idle(f, 1), ic = idle(f, 2);
  const percy = (o) => ctx.char("percy", { outfit: "percy", seed: 3, blink: blinkAt(f, 3), mode: "stand", ...o, bob: ip.bob, lean: ip.sway + (o.lean ?? 0), look: o.look ?? ip.look });
  const cowork = (o) => ctx.char("coworker", { outfit: "coworker", seed: 7, blink: blinkAt(f, 7), mode: "stand", ...o, bob: ic.bob, lean: ic.sway + (o.lean ?? 0), look: o.look ?? ic.look });
  const pocketCandy = (melt) => (p, F) => candy(p, F.x + 0.47 * F.a, F.chin + 0.32 * F.HH, F.u, melt);
  if (id >= 9 && id <= 12 && f >= 557) POPS.forEach((P, k) => { const [x, y, z, rot] = popAt(k, f); ctx.fx("pop" + k, { draw: popcornDraw(k + 1), cw: 128, ch: 128, x, y, z, w: P.s, h: P.s, rot }); });

  switch (id) {
    case 1: percy({ x: P0[0], z: P0[2], expr: "neutral", look: f > 25 && f < 45 ? 1 : 0.2, extra: pocketCandy(0), res: 3 }); r.dof = { cInf: 13, focus: [-0.75, 1.45, 0.1] }; break;
    case 2: percy({ x: P0[0], z: P0[2], expr: "neutral", extra: pocketCandy(clamp01((f - 86) / 22)), res: 4.5 }); r.dof = { cInf: 15, focus: [-0.63, 1.05, 0.12] }; break;
    case 3: percy({ x: P0[0], z: P0[2], expr: f < 106 ? "neutral" : f < 128 ? "shock" : "nervous", look: -0.6, extra: pocketCandy(1), res: 3.5 }); r.dof = { cInf: 13, focus: [-0.75, 1.45, 0.1] }; break;
    case 4: percy({ x: P0[0], z: P0[2], expr: "neutral", look: 1 }); cowork({ x: -3.2, z: -3.9, expr: "neutral", look: -1 }); r.dof = { cInf: 0 }; break;
    case 5: percy({ x: P0[0], z: P0[2], expr: f < 292 ? "neutral" : "shock", look: f < 292 ? 1 : -0.5, extra: pocketCandy(1) }); r.dof = { cInf: 6 }; break;
    case 6: percy({ x: P0[0], z: P0[2], expr: f < 350 ? "nervous" : "pained", prop: "hold", held: (p, hx, hy, u) => candy(p, hx, hy - 3 * u, 1.7 * u, 1 + 0.4 * clamp01((f - 330) / 50)), res: 3 }); r.dof = { cInf: 12, focus: [-0.62, 1.15, 0.12] }; break;
    case 7: { const x = percyWalkX(f), moving = f < 440, w = walk(f, 394, 1.1, 0.42);
      percy({ x, z: PH[2], view: "side", facing: 1, mode: moving ? "march" : "stand", phase: moving ? w.phase : 0, stride: 0.55, expr: "smile", look: 1 });
      cowork({ x: -3.2, z: -3.9, expr: "neutral" }); r.dof = { cInf: 7, focus: [x, 1.2, PH[2]] }; break; }
    case 8: { const puff = clamp01((f - 513) / 26), sk = f > 513 ? 0.004 * Math.sin(f * 2.1) * puff : 0;
      percy({ x: PH[0] + sk, z: PH[2], expr: "grin", prop: "hold", held: (p, hx, hy, u) => bag(p, hx, hy, 1.5 * u, puff), res: 3.5, look: 1 });
      r.dof = { cInf: 15, focus: [-0.32, 1.18, -0.22] }; break; }
    case 9: { const after = f >= 557;
      percy({ x: PH[0], z: PH[2], expr: after ? "shock" : "grin", prop: after ? null : "hold", held: (p, hx, hy, u) => bag(p, hx, hy, 1.5 * u, 1), wave: after ? 1 : undefined });
      if (f >= 557 && f < 567) ctx.fx("burst", { draw: (p) => fxBurst(p, (f - 557) / 10, "#fff6d8", 12), cw: 500, ch: 500, x: POP0[0], y: POP0[1], z: POP0[2] + 0.05, w: 1.2, h: 1.2 });
      r.shake = [shake(f, 557, 0.05), shake(f + 1, 557, 0.04), 0]; r.dof = { cInf: 0 }; break; }
    case 10: { const held = f < 646, pop = f >= 649 ? back(clamp01((f - 649) / 8)) : 0;
      percy({ x: PH[0], z: PH[2], expr: "grin", prop: held ? "hold" : null, held: (p, hx, hy, u) => egg(p, hx, hy, 1.7 * u), look: 1 });
      if (!held && pop > 0) ctx.fx("egg", { draw: (p) => egg(p, 64, 118, 4.4, 1), cw: 128, ch: 128, x: KETTLE[0], y: 1.04, z: KETTLE[2] + 0.02, w: 0.13 * pop, h: 0.13 * pop });
      r.dof = { cInf: 9, focus: [PH[0], 1.3, PH[2]] }; break; }
    case 11: { const walking = f < 712, w = walk(f, 674, 1.2, 0.45);
      const cx = walking ? lerp(1.9, CW[0], smootherstep((f - 674) / 38)) : CW[0], lean = walking ? 0 : 0.13 * smootherstep((f - 712) / 24);
      cowork(walking ? { x: cx, z: CW[2], view: "side", facing: -1, mode: "march", phase: w.phase, stride: 0.6, expr: "stern" } : { x: cx - 0.05 * lean, z: CW[2], expr: "stern", lean, look: -1 });
      percy({ x: PH[0], z: PH[2], expr: "grin", look: 1 });
      const wob = f >= 738 ? 0.25 * Math.sin((f - 738) * 1.9) * clamp01((f - 738) / 8) : 0;
      ctx.fx("egg", { draw: (p) => egg(p, 64, 118, 4.4, 1), cw: 128, ch: 128, x: KETTLE[0], y: 1.04, z: KETTLE[2] + 0.02, w: 0.13, h: 0.13, rot: wob });
      r.dof = { cInf: 6, focus: [CW[0], 1.4, CW[2]] }; break; }
    case 12: { const hit = f >= 757, rec = hit ? spring((f - 757) / 30, 1.6, 4) : 0;
      cowork({ x: CW[0] - 0.012, z: CW[2], expr: hit ? "shock" : "stern", lean: lean12(f), splat: hit ? easeOut((f - 757) / 6) : 0, look: hit ? 0 : -1, res: 3.5 });
      if (f >= 755 && f < 768) ctx.fx("eggburst", { draw: (p) => fxBurst(p, (f - 755) / 13, "#fff4c4", 10), cw: 500, ch: 500, x: 0.18, y: 1.38, z: 0.06, w: 0.55, h: 0.55 });
      r.shake = [shake(f, 757, 0.025), shake(f + 1, 757, 0.02), 0]; r.dof = { cInf: 13, focus: [CW[0], 1.45, CW[2]] }; break; }
    case 13: case 14: {
      const fast = id === 14, amp = fast ? 0.05 : 0.008 + 0.03 * smootherstep((f - 842) / 60);
      for (let k = 0; k < 12; k++) {
        const a = k * 2.39996, rr = 0.25 + 0.7 * Math.sqrt((k + 0.5) / 12), j = fast ? ((f + k) % 2 ? 1 : -1) * amp : amp * Math.sin(f * 0.35 + k);
        ctx.fx("mol" + k, { draw: moleculeDraw, cw: 512, ch: 512, x: MX + rr * Math.cos(a) + j, y: 1.55 + 0.22 * hash(k, 9) + (fast ? -j * 0.5 : 0), z: rr * Math.sin(a) * 0.8, w: 0.36, h: 0.36, rot: (hash(k, 7) - 0.5) + (fast ? j * 4 : 0) });
      }
      if (fast && f >= 960) for (let k = 0; k < 3; k++) { const t = ((f - 960) / 30 + k / 3) % 1;
        ctx.fx("heat" + k, { draw: heatDraw(f / 30 + k), cw: 512, ch: 512, x: MX - 0.5 + 0.5 * k, y: 2.0 + 0.6 * t, z: 0.1, w: 0.6, h: 0.6 });
        ctx.fx("steam" + k, { draw: steamDraw(t), cw: 512, ch: 512, soft: true, x: MX - 0.4 + 0.45 * k, y: 1.9 + 0.8 * t, z: -0.2, w: 0.9, h: 0.9 }); }
      r.dof = { cInf: fast ? 0 : 5, focus: [MX, 1.6, 0] }; break; }
    case 15: percy({ x: -0.95, z: 2.0, expr: f < 1050 ? "neutral" : "grin", look: 1 }); r.dof = { cInf: 0 }; break;
    case 16: { const x = rrX(f), pushing = f < 1112, w = walk(f, 1078, 0.85, 0.4), strain = pushing ? -0.2 : -0.05;
      percy({ x: x - 0.8, z: RR0[2] + 0.8, view: "side", facing: 1, mode: pushing ? "march" : "stand", phase: w.phase, stride: 0.45, expr: f < 1113 ? "pained" : "dazed", lean: strain });
      cowork({ x: x - 1.35, z: RR0[2] + 0.85, view: "side", facing: 1, mode: pushing ? "march" : "stand", phase: (w.phase + 0.3) % 1, stride: 0.45, expr: "pained", lean: strain - 0.03 });
      if (f >= 1113 && f < 1138) for (const [k, dx] of [[0, -0.35], [1, 0.35]]) ctx.fx("dust" + k, { draw: (p) => fxPuff(p, (f - 1113) / 25), cw: 300, ch: 260, soft: true, x: x + dx, y: 0.12, z: RR0[2] + 0.4, w: 0.7, h: 0.6 });
      r.shake = [shake(f, 1113, 0.04), shake(f + 1, 1113, 0.03), 0]; r.dof = { cInf: 5, focus: [x - 0.6, 1.2, RR0[2]] }; break; }
    case 17: { const im = idle(f, 4), id2 = idle(f, 5);
      ctx.char("mom", { outfit: "mom", seed: 11, x: KX - 0.3, z: -1.5, mode: "stand", expr: "smile", blink: blinkAt(f, 11), bob: im.bob, lean: im.sway, look: 1 });
      ctx.char("dad", { outfit: "dad", seed: 12, x: KX + 0.8, z: -1.4, mode: "stand", expr: f < 1188 ? "smile" : "laugh", blink: blinkAt(f, 12), bob: id2.bob, lean: id2.sway, look: -1 });
      r.dof = { cInf: 0 }; break; }
    case 18: { const env = f >= 1269 ? back(clamp01((f - 1269) / 9)) : 0;
      percy({ x: P0[0], z: P0[2], expr: f < 1262 ? "smile" : "grin", prop: f >= 1269 ? "hold" : null, held: (p, hx, hy, u) => envelope(p, hx, hy, u, Math.max(0.05, env)), res: 3 });
      r.dof = { cInf: 12, focus: [-0.75, 1.42, 0.1] }; break; }
    case 19: percy({ x: P0[0], z: P0[2], expr: "dazed", prop: "hold", held: (p, hx, hy, u) => coins(p, hx, hy - 4 * u, u), res: 4.5 }); r.dof = { cInf: 15, focus: [-0.63, 1.05, 0.12] }; break;
    case 20: { percy({ x: P0[0], z: P0[2], expr: f < 1350 ? "dazed" : "nervous", look: 0, res: 3.5 });
      const t = (f - 1346) / 34; if (t >= 0 && t <= 1) ctx.fx("lastpop", { draw: popcornDraw(99), cw: 128, ch: 128, x: -0.70, y: 1.70 - 0.5 * t, z: 0.45, w: 0.09, h: 0.09, rot: t * 5 });
      r.dof = { cInf: 13, focus: [-0.75, 1.45, 0.1] }; break; }
  }
  for (const [a, b] of FLASHES) if (f >= a && f < b) r.flash = [1, 0.75, 0.45, 0.2][f - a];
  return r;
}
