import * as THREE from "three";
import { flat, metal } from "../lib/materials.js";
import { damp, seededRandom } from "../lib/math.js";

const WHITE_COUNT = 21;
const WHITE_WIDTH = 0.04;
const SECTION_NAMES = ["left", "mid", "right"];

export const KEYBOARD_SECTIONS = SECTION_NAMES;

/**
 * A three-octave synth on a stand.
 * Keys are individual meshes so they can be pressed one by one.
 */
export function createKeyboard() {
  const group = new THREE.Group();

  const consoleGroup = new THREE.Group();
  consoleGroup.rotation.x = 0.1;
  group.add(consoleGroup);

  const caseMat = flat(0x232630);
  const keyWhiteMat = flat(0xe9e3d4, { roughness: 0.55 });
  const keyBlackMat = flat(0x1a1c22, { roughness: 0.45 });
  const panelMat = flat(0x2f333d);

  const width = WHITE_COUNT * WHITE_WIDTH;

  const shell = new THREE.Mesh(new THREE.BoxGeometry(width + 0.09, 0.075, 0.285), caseMat);
  shell.position.y = -0.04;
  consoleGroup.add(shell);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.07, 0.014, 0.07), panelMat);
  panel.position.set(0, 0.004, -0.105);
  consoleGroup.add(panel);

  // little knobs on the panel
  for (let i = 0; i < 4; i++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 6), metal(0xc4c9cf));
    knob.position.set(-0.28 + i * 0.05, 0.016, -0.105);
    consoleGroup.add(knob);
  }

  const whiteGeo = new THREE.BoxGeometry(WHITE_WIDTH - 0.003, 0.02, 0.15);
  const blackGeo = new THREE.BoxGeometry(0.023, 0.03, 0.092);

  const keys = [];
  for (let i = 0; i < WHITE_COUNT; i++) {
    const x = -width / 2 + WHITE_WIDTH / 2 + i * WHITE_WIDTH;
    const mesh = new THREE.Mesh(whiteGeo, keyWhiteMat);
    const baseY = 0.01;
    mesh.position.set(x, baseY, 0.032);
    consoleGroup.add(mesh);
    keys.push({ mesh, baseY, section: sectionForX(x), press: 0 });

    // five black keys per octave
    const octave = i % 7;
    if ([0, 1, 3, 4, 5].includes(octave) && i < WHITE_COUNT - 1) {
      const bx = x + WHITE_WIDTH / 2;
      const black = new THREE.Mesh(blackGeo, keyBlackMat);
      const bBase = 0.029;
      black.position.set(bx, bBase, 0.012);
      consoleGroup.add(black);
      keys.push({ mesh: black, baseY: bBase, section: sectionForX(bx), press: 0 });
    }
  }

  /* ---------------- stand ---------------- */
  const standMat = metal(0x3a3f48, { roughness: 0.5 });
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1, 6), standMat);
    leg.scale.y = 0.91;
    leg.position.set(side * 0.36, -0.495, 0);
    group.add(leg);
  }
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.022, 0.022), standMat);
  brace.position.set(0, -0.56, 0);
  group.add(brace);

  const rng = seededRandom(7);

  group.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return {
    group,
    console: consoleGroup,
    keys,

    /** Press a handful of keys inside one section. */
    pressSection(name) {
      const pool = keys.filter((key) => key.section === name && key.mesh.geometry === whiteGeo);
      const count = 2 + Math.floor(rng() * 2);
      const start = Math.floor(rng() * Math.max(1, pool.length - count));
      for (let i = 0; i < count; i++) {
        const key = pool[start + i];
        if (key) key.press = 1;
      }
    },

    update(dt) {
      for (const key of keys) {
        if (key.press > 0.001) {
          key.press = damp(key.press, 0, 13, dt);
          key.mesh.position.y = key.baseY - key.press * 0.012;
        }
      }
    },

    reset() {
      for (const key of keys) {
        key.press = 0;
        key.mesh.position.y = key.baseY;
      }
    },

    /** Hand anchor in console space, at the centre of a section. */
    sectionAnchor(name) {
      const x = name === "left" ? -0.285 : name === "right" ? 0.285 : 0;
      return new THREE.Vector3(x, 0.135, 0.03);
    },
  };
}

function sectionForX(x) {
  if (x < -0.14) return "left";
  if (x > 0.14) return "right";
  return "mid";
}
