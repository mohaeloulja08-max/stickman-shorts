// main.js — the frame renderer (plain three.js r160 + postprocessing, run headless by render.mjs through Playwright).
// Adapted from the engine's Bridge.tsx (composer order, bloom, lens, grade), world.ts (sky, sun, fog, light rig) and
// cast.ts (character cards). The look values all live in the untouched engine files under web/engine/.
//
// STORY CONTRACT (web/story.js, written per video):
//   export const SIZE = [1080, 1920];          // 9:16 (16:9 -> [1920,1080], 1:1 -> [1080,1080])
//   export const TOTAL = <frames>;              // round(voice duration x 30)
//   export function build(ctx)                  // once: world geometry (ctx.mat, ctx.tbox, paint.js textures, ctx.clouds)
//   export function shotAt(f)  -> { id, a, b, light: "day"|"golden"|"night"|"dramatic", sun?: {az, el} }
//   export function cam(f, shot) -> { pos:[x,y,z], look:[x,y,z], fov, roll (deg) }   (pure; use camFromKeys)
//   export function frame(f, ctx, shot) -> { dof?: { cInf, focus?:[x,y,z] }, flash?: 0..1, shake?: [dx,dy,dz] }
//        poses everything for frame f: ctx.char(...) for every character, set-piece progress, secondary motion.
//   export function layersAt(f) -> [{ shot, alpha }]   (optional: crossfades; default one layer, alpha 1)
//   export const SHOTS = [{ id, a, b, light, desc }]   (for QA / contact sheets -> work/shots.json)
//   export const FLASHES = [[a, b]], XFADES = [[a, b]], PLANNED = [[a, b]]   (planned white flashes, crossfades,
//        hard cuts / impact shakes: QA does not flag these as errors)
// Characters: ctx.char(name, { outfit, x, y, z, facing:-1|0|1, view:"front"|"side", size, bob, lean, res, ...toon opts })
//   prop: "hold" + held: (p, hx, hy, u) => draw the object in the hand (canvas design units)
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode, BlendFunction } from "postprocessing";
import { InkPass, NOINK, noInkFallback } from "./engine/ink.js";
import { LensBlur } from "./engine/lensblur.js";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./engine/grade.js";
import { TONE, CHAR, twoTone, untone } from "./engine/shade.js";
import { cardShade, blobMaterial, CARD_K } from "./engine/cardshade.js";
import { LIGHTS, LOOK } from "./lights.js";
import * as paint from "./paint.js";
import * as toon from "./toon.js";

// three r160 (the PDF's version) predates PBR Neutral tone mapping (added in r162); the engine's look and shade.ts
// untone() are built on it, so add the exact Khronos PBR Neutral function (same code as three r162) to r160.
if (!THREE.ShaderChunk.tonemapping_pars_fragment.includes("NeutralToneMapping")) {
  THREE.ShaderChunk.tonemapping_pars_fragment += `
vec3 NeutralToneMapping( vec3 color ) {
  const float StartCompression = 0.8 - 0.04; const float Desaturation = 0.15;
  color *= toneMappingExposure;
  float x = min( color.r, min( color.g, color.b ) );
  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= offset;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak < StartCompression ) return color;
  float d = 1. - StartCompression;
  float newPeak = 1. - d * d / ( peak + d - StartCompression );
  color *= newPeak / peak;
  float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
  return mix( color, vec3( newPeak ), g );
}`;
}

window.engineErrors = [];
const fail = (e) => { window.engineErrors.push(String(e && e.stack || e)); console.error(e); };
window.addEventListener("error", (e) => fail(e.error || e.message));
window.addEventListener("unhandledrejection", (e) => fail(e.reason));

try {
  const q = new URLSearchParams(location.search);
  const scale = +(q.get("scale") || 1), usePost = q.get("post") !== "0", MSAA = +(q.get("msaa") ?? 4);
  // NOTE: keep MSAA = 4 (engine default). With MSAA 0 the lens blur silently does nothing (verified 2026-12-01).
  const story = await import("./" + (q.get("story") || "story.js") + "?v=" + Date.now());
  const [W, H] = story.SIZE || [1080, 1920];
  const RW = Math.round(W * scale), RH = Math.round(H * scale);

  // ---------------- renderer, scene, camera ----------------
  const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1); renderer.setSize(RW, RH, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), root = new THREE.Group();
  scene.add(root);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.2, 1500);
  camera.layers.enable(NOINK);

  // ---------------- sky dome, sun, fog, clouds (world.ts) ----------------
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
      void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
        vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
        c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), skyMat);
  sky.renderOrder = -1; sky.frustumCulled = false; sky.layers.set(NOINK); scene.add(sky);
  const sunTex = paint.ctex("_sundisc", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(0.55, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, color: new THREE.Color(6, 4.4, 2.4), fog: false, depthWrite: false }));
  sunDisc.layers.set(NOINK); sunDisc.frustumCulled = false; scene.add(sunDisc);
  const hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
  const sun = new THREE.DirectionalLight("#fff0d6", 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  scene.add(hemi, sun, sun.target);
  const fog = new THREE.Fog("#bccbec", 25, 420);
  const clouds = [];
  const addClouds = (n = 8, radius = 600, height = 140, seed = 1) => {
    const r = paint.rng(seed);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.1, 1.1, 1.1) }));
      const a = (i / n) * Math.PI * 2 + r() * 0.5, s = 120 + r() * 90;
      m.position.set(Math.cos(a) * radius, height + r() * 80, Math.sin(a) * radius); m.scale.set(s, s / 2, 1);
      m.layers.set(NOINK); m.userData.k = i % 4; scene.add(m); clouds.push(m);
    }
  };

  // ---------------- materials / world helpers ----------------
  /** two-tone lit material (engine shade.ts). src: texture | css colour; repeat: [x,y] for textures */
  const mat = (src, { repeat, color, liftK = 1, side } = {}) => {
    const o = {};
    if (src && src.isTexture) { o.map = repeat ? paint.rep(src, repeat[0], repeat[1]) : src; if (color) o.color = new THREE.Color(color); }
    else o.color = new THREE.Color(src ?? "#cccccc");
    if (side) o.side = side;
    return twoTone(new THREE.MeshLambertMaterial(o), liftK);
  };

  // ---------------- character cards (cast.ts) ----------------
  const SU = 0.00216, K = story.CARD_K ?? 1.2; // metres per design unit; canvas px per design unit (story.CARD_K: sharper close-ups)
  const BODY = new THREE.PlaneGeometry(600 * SU, 1000 * SU); BODY.translate(0, (975 - 500) * SU, 0);
  const blobTex = paint.ctex("_blob", 128, 64, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 64); const gr = g.createRadialGradient(64, 32, 0, 64, 32, 60); gr.addColorStop(0, "rgba(90,80,90,1)"); gr.addColorStop(0.6, "rgba(160,150,160,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.setTransform(1, 0, 0, 0.5, 0, 16); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  blobTex.generateMipmaps = false; blobTex.minFilter = THREE.LinearFilter;
  const actors = new Map();
  class Actor {
    constructor() {
      this.cv = document.createElement("canvas"); this.cv.width = 600 * K; this.cv.height = 1000 * K;
      this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
      this.mat = cardShade(new THREE.MeshLambertMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide }));
      this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide });
      this.mesh = new THREE.Mesh(BODY, this.mat); this.mesh.customDepthMaterial = this.dmat;
      this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
      this.mesh.receiveShadow = true; this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
      this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMaterial(blobTex)); this.blob.rotation.x = -Math.PI / 2; this.blob.layers.set(NOINK); this.blob.renderOrder = 0.5;
      root.add(this.mesh, this.blob); this.hide();
    }
    hide() { this.mesh.visible = this.blob.visible = false; }
  }
  /** draw + place one character for this frame */
  const char = (name, o) => {
    let a = actors.get(name);
    if (!a) { a = new Actor(); actors.set(name, a); a.k = K; }
    const k = o.res ?? K;   // o.res: canvas px per design unit for this frame (close-ups / inserts: 3-4)
    if (a.k !== k) { a.cv.width = Math.round(600 * k); a.cv.height = Math.round(1000 * k); a.tex.dispose(); a.k = k; }
    const g = a.cv.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, a.cv.width, a.cv.height); g.setTransform(k, 0, 0, k, 0, 0);
    const p = new toon.Pen(g);
    if (o.draw) o.draw(p); else toon.drawChar(p, o.outfit, o);
    a.tex.needsUpdate = true;
    const s = o.size ?? 1;
    a.mesh.position.set(o.x ?? 0, (o.y ?? 0) + (o.bob ?? 0), o.z ?? 0); a.mesh.scale.set((o.view === "side" && (o.facing ?? 1) < 0) ? -s : s, s, s);
    a.lean = o.lean ?? 0; a.mesh.visible = true;
    a.blob.position.set(o.x ?? 0, (o.y ?? 0) + 0.01, o.z ?? 0); a.blob.scale.set(0.9 * s, 0.45 * s, 1); a.blob.visible = o.blob !== false;
    return a;
  };
  /** unlit effect card (dust puff, sign, burst ...) drawn with a Pen on a cw x ch canvas (design units = px, or dw x dh), w x h metres */
  const fxs = new Map();
  const fx = (name, o) => {
    let e = fxs.get(name);
    if (!e) {
      const cv = document.createElement("canvas"); cv.width = o.cw ?? 512; cv.height = o.ch ?? 512;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.soft, alphaTest: o.soft ? 0 : 0.5, depthWrite: !o.soft, side: THREE.DoubleSide }));
      m.layers.set(NOINK); root.add(m); e = { cv, tex, m }; fxs.set(name, e);
    }
    const g = e.cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.cv.width, e.cv.height); g.setTransform(e.cv.width / (o.dw ?? e.cv.width), 0, 0, e.cv.height / (o.dh ?? e.cv.height), 0, 0); // design units = canvas px unless dw/dh given
    o.draw(new toon.Pen(g)); e.tex.needsUpdate = true;
    e.m.position.set(o.x, o.y, o.z); e.m.scale.set(o.w, o.h, 1); e.m.material.opacity = o.opacity ?? 1; e.m.visible = true; e.billboard = o.flat ? null : true; e.rot = o.rot ?? 0;
    return e.m;
  };

  const ctx = { THREE, scene, root, camera, renderer, W, H, NOINK, mat, tbox: paint.tbox, paint, toon, char, fx, clouds: addClouds, untone, LIGHTS, LOOK };
  await story.build(ctx);
  noInkFallback(root);

  // ---------------- post chain (Bridge.tsx): ink -> lens pre -> lens main -> bloom -> NEUTRAL tone map -> grade ----------------
  const composer = new EffectComposer(renderer, { multisampling: MSAA, frameBufferType: THREE.HalfFloatType });
  const ink = new InkPass(scene, camera), lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
  // full-screen quads of the ink pass never need depth
  for (const m of [ink.copyMat, ink.compMat, ink.maskMat]) if (m) { m.depthWrite = false; m.depthTest = false; }
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  { const mip = bloom.mipmapBlurPass, set = mip.setSize.bind(mip); mip.setSize = (w, h) => set(Math.round((H * w) / Math.max(h, 1)), H); }
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const grade = new GradeEffect(GRADES.day, GRADE_STRENGTH.day);
  composer.addPass(new RenderPass(scene, camera));
  if (usePost) { if (q.get("ink") !== "0") composer.addPass(ink); composer.addPass(new EffectPass(camera, lens.pre)); composer.addPass(new EffectPass(camera, lens.main)); composer.addPass(new EffectPass(camera, bloom, tone, grade)); }
  else composer.addPass(new EffectPass(camera, tone));
  composer.setSize(RW, RH);

  // ---------------- per-frame light rig (world.ts update) ----------------
  const sunCache = new Map(), fwd = new THREE.Vector3(), V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const setCam = (c, shake) => {
    camera.position.set(...c.pos); if (shake) camera.position.add(V(shake)); camera.up.set(0, 1, 0); camera.lookAt(...c.look);
    camera.rotateZ(THREE.MathUtils.degToRad(c.roll ?? 0)); camera.fov = c.fov ?? 40; camera.aspect = W / H; camera.near = 0.2; camera.far = 1500;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  /** sun direction: camera-relative, frozen per shot (computed from the shot's FIRST frame camera -> deterministic) */
  const shotSun = (shot, L) => {
    const key = shot.id + "|" + shot.light;
    if (sunCache.has(key)) return sunCache.get(key);
    const c0 = story.cam(shot.a, shot), fx0 = c0.look[0] - c0.pos[0], fz0 = c0.look[2] - c0.pos[2], l = Math.hypot(fx0, fz0) || 1;
    const az = THREE.MathUtils.degToRad(shot.sun?.az ?? L.az), el = THREE.MathUtils.degToRad(shot.sun?.el ?? L.el);
    const fx = fx0 / l, fz = fz0 / l, hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    const v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    sunCache.set(key, v); return v;
  };
  const applyLight = (shot, look) => {
    const L = LIGHTS[shot.light], Kl = LOOK[shot.light];
    if (!L) throw new Error("unknown light preset: " + shot.light);
    const sunDir = shotSun(shot, L), focus = V(look), dist = camera.position.distanceTo(focus);
    hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemiI;
    sun.color.set(L.sunCol); sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95); if (shot.light === "golden" || shot.light === "dramatic") Rr = Math.max(Rr, 30);
    sun.position.copy(focus).addScaledVector(sunDir, 220); sun.target.position.copy(focus);
    const sc = sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    sun.shadow.bias = L.bias; sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...Kl.bounce); TONE.uSat.value = Kl.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    Kl.sky.c.forEach((h, i) => untone(h, skyMat.uniforms["c" + i].value));
    const e = Kl.sky.e.map((d) => THREE.MathUtils.degToRad(d)); skyMat.uniforms.e.value.set(e[1], e[2], e[3], e[4]);
    sky.position.copy(camera.position);
    untone(L.fog, fog.color); fog.near = L.fogNear; fog.far = L.fogFar; scene.fog = fog; scene.background = null;
    const showSun = L.sunDisc !== "#000000";
    sunDisc.visible = showSun;
    if (showSun) { sunDisc.position.copy(camera.position).addScaledVector(sunDir, 900); sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7))); }
    clouds.forEach((m) => { m.lookAt(camera.position.x, m.position.y, camera.position.z); m.material.map = paint.cloudHD(m.userData.k, Kl.cloud); });
    for (const a of actors.values()) { a.mesh.castShadow = !!L.actorShadow && a.mesh.visible; a.blob.visible = a.blob.visible && a.mesh.visible; }
    return { focus, light: shot.light };
  };

  const out = document.createElement("canvas"); out.width = RW; out.height = RH;
  const og = out.getContext("2d");
  const renderLayer = (f, shot) => {
    for (const a of actors.values()) a.hide();
    for (const e of fxs.values()) e.m.visible = false;
    const c = story.cam(f, shot);
    const r = story.frame(f, ctx, shot) || {};
    setCam(c, r.shake);
    for (const a of actors.values()) if (a.mesh.visible) { a.mesh.rotation.set(0, Math.atan2(camera.position.x - a.mesh.position.x, camera.position.z - a.mesh.position.z), a.lean || 0); }
    for (const e of fxs.values()) if (e.m.visible && e.billboard) { e.m.quaternion.copy(camera.quaternion); e.m.rotateZ(e.rot); }
    const { focus } = applyLight(shot, c.look);
    camera.getWorldDirection(fwd);
    const d = r.dof || { cInf: 0 }, fp = d.focus ? V(d.focus) : focus;
    lens.focus = Math.max(0.3, fp.sub(camera.position).dot(fwd)); lens.cInf = d.cInf ?? 0;
    gradeFor(grade, shot.light);
    composer.render();
    return r;
  };
  window.renderFrame = async (f, quality = 0.92) => {
    const layers = story.layersAt ? story.layersAt(f) : [{ shot: story.shotAt(f), alpha: 1 }];
    og.globalAlpha = 1; og.fillStyle = "#000"; og.fillRect(0, 0, RW, RH);
    let flash = 0;
    for (const l of layers) { const r = renderLayer(f, l.shot); og.globalAlpha = l.alpha; og.drawImage(renderer.domElement, 0, 0); flash = Math.max(flash, r.flash || 0); }
    if (flash > 0) { og.globalAlpha = flash; og.fillStyle = "#fff"; og.fillRect(0, 0, RW, RH); }
    og.globalAlpha = 1;
    return out.toDataURL("image/jpeg", quality);
  };
  window.__dbg = { composer, ink, lens, renderer, scene, camera };
  window.engineInfo = { W, H, RW, RH, TOTAL: story.TOTAL, SHOTS: (story.SHOTS || []).map(({ id, a, b, light, desc }) => ({ id, a, b, light, desc })), FLASHES: story.FLASHES || [], XFADES: story.XFADES || [], PLANNED: story.PLANNED || [], gl: renderer.getContext().getParameter(renderer.getContext().VERSION) };
  window.engineReady = true;
} catch (e) { fail(e); }
