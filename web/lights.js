// Light presets. "day" and "golden" are the engine's tuned values (engine/lights.js, untouched).
// The PDF's shot plan also names "night" (night-blue for mystery / explanation) and "dramatic"; those two are
// derived here from the engine presets so every shot can use the four names. Tune them on test stills.
import { LIGHTS as BASE, LOOK as BASE_LOOK } from "./engine/lights.js";
import { GRADES, GRADE_STRENGTH } from "./engine/grade.js";

export const LIGHTS = {
  ...BASE,
  night: {
    ...BASE.day, az: 120, el: 35,
    lit: [0.62, 0.74, 1.15], shade: [0.1, 0.12, 0.26], lift: [0.03, 0.05, 0.12], lambert: 0.35, sideK: 0.84, term: 0.15,
    charTint: [0.72, 0.8, 1.0], charShade: 0.82, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.8, 0.85, 1.0],
    blob: [0.55, 0.58, 0.7], actorShadow: false,
    top: "#0b1533", hor: "#2d4373", skyCurve: [0.0, 0.5, 0.6], fog: "#2d4373", fogNear: 20, fogFar: 220, sunDisc: "#000000",
    sunCol: "#b7c8ff", sunI: 1.6, sky: "#3a4f88", ground: "#1d2235", hemiI: 0.4,
  },
  dramatic: {
    ...BASE.golden, az: 70, el: 14,
    lit: [1.7, 0.75, 0.32], shade: [0.1, 0.09, 0.2], lift: [0.03, 0.03, 0.1], term: 0.06,
    charTint: [1.0, 0.72, 0.55], charShade: 0.8,
    top: "#3a2140", hor: "#d9714a", fog: "#b0594a", fogNear: 30, fogFar: 260, sunDisc: "#ff9a6a",
  },
};

export const LOOK = {
  ...BASE_LOOK,
  night: {
    ...BASE_LOOK.day,
    sky: { c: ["#2d4373", "#243866", "#1b2c55", "#142244", "#0b1533"], e: [0, 3, 8, 16, 40] },
    water: { near: "#183a5e", mid: "#12304f", far: "#1d3558", crest: "#5d86b8", trough: "#0a1a30", glint: "#d8e4ff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#8d9cc4", mid: "#5f6f99", shade: "#3c4870" }, bounce: [0, 0, 0], sat: 0.9,
  },
  dramatic: {
    ...BASE_LOOK.golden,
    sky: { c: ["#d9714a", "#b8564a", "#8a3e4c", "#5a2b46", "#3a2140"], e: [0, 4, 10, 20, 40] },
    cloud: { lit: "#ff9a6a", mid: "#b85a5a", shade: "#5a3858" }, sat: 1.05,
  },
};

// colour grade per light: the two engine grades, reused (night = day grade at half strength, dramatic = golden)
GRADES.night = GRADES.day; GRADE_STRENGTH.night = 0.5;
GRADES.dramatic = GRADES.golden; GRADE_STRENGTH.dramatic = 1;
