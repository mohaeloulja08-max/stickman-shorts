// Painted canvas textures. Everything from the engine's paint.ts (grass, cobble, stone, planks, beam, water, bed, roof,
// brick, facade, *HD variants, cloudHD ...) plus the extra names the PDF workflow uses: dirt(), plaster(),
// roofTiles(), marble(), and tbox() (box with constant texel density).
import * as THREE from "three";
import { ctex, rng, jit } from "./engine/paint.js";
export * from "./engine/paint.js";

const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

export const dirt = () => ctex("dirt", 512, 512, (g, r) => {
  g.fillStyle = "#a3805a"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.fillStyle = pick(r, ["rgba(120,90,60,.30)", "rgba(190,160,120,.28)"]); g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 10 + r() * 25, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = pick(r, ["#7d5f40", "#c4a37a", "#8f6e4b"]); g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 2); }
});

export const plaster = (col = "#e8d7b5") => ctex("plaster" + col, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = jit(r, col, 0.07, 3, 0.1) + "66"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 70, 20 + r() * 40, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(90,70,50,.18)"; g.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + r() * 30); g.stroke(); }
});

export const roofTiles = (col = "#c0553a") => ctex("roofTiles" + col, 512, 512, (g, r) => {
  g.fillStyle = "#5a2a1e"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 12; row++) for (let i = 0; i < 9; i++) {
    const x = i * 60 + (row % 2) * 30 - 30, y = row * 44;
    g.fillStyle = jit(r, col, 0.1, 4, 0.12); g.beginPath(); g.ellipse(x + 30, y + 34, 28, 30, 0, Math.PI, 0); g.lineTo(x + 58, y + 44); g.lineTo(x + 2, y + 44); g.fill();
    g.strokeStyle = "rgba(50,20,15,.8)"; g.lineWidth = 3; g.stroke();
  }
});

export const marble = (col = "#ece8e0") => ctex("marble" + col, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    g.strokeStyle = pick(r, ["rgba(140,140,150,.35)", "rgba(170,160,150,.3)", "rgba(120,120,135,.25)"]); g.lineWidth = 1 + r() * 2.5;
    let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += (r() - 0.3) * 70; y += (r() - 0.5) * 50; g.lineTo(x, y); }
    g.stroke();
  }
  g.strokeStyle = "rgba(60,50,50,.5)"; g.lineWidth = 3; for (const v of [0, 256]) { g.strokeRect(v, 0, 256, 512); }
});

/** BoxGeometry whose UVs repeat every `texel` metres on every face (constant texel density). */
export const tboxGeo = (w, h, d, texel = 2) => {
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z ; 4 verts each; face (u,v) spans = (d,h) (d,h) (w,d) (w,d) (w,h) (w,h)
  const span = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * span[f][0] / texel, uv.getY(i) * span[f][1] / texel); }
  uv.needsUpdate = true;
  return geo;
};
/** mesh helper: tbox(w,h,d, material, texel) -> THREE.Mesh (casts + receives shadows) */
export const tbox = (w, h, d, material, texel = 2) => {
  const m = new THREE.Mesh(tboxGeo(w, h, d, texel), material);
  m.castShadow = m.receiveShadow = true;
  return m;
};
export { rng };
