import * as THREE from "three";
import { flat, metal } from "../lib/materials.js";

/**
 * Low-poly electric guitar / bass.
 * Local frame: neck along +X, face towards +Z, body at -X.
 * Returns the guitar group plus the anchors the hands need.
 */
export function createGuitar({ kind = "guitar" } = {}) {
  const isBass = kind === "bass";
  const bodyScale = isBass ? 1.1 : 1;
  const neckStart = 0.115;
  const neckLength = isBass ? 0.65 : 0.56;
  const neckEnd = neckStart + neckLength;

  const bodyColor = isBass ? 0x223046 : 0x98322a;
  const guardColor = isBass ? 0x11151d : 0xd9cdb2;

  const group = new THREE.Group();

  /* ---------------- body ---------------- */
  const outline = [
    [-0.31, 0.0],
    [-0.3, 0.115],
    [-0.235, 0.165],
    [-0.11, 0.158],
    [-0.03, 0.105],
    [0.05, 0.14],
    [0.12, 0.12],
    [0.138, 0.0],
    [0.12, -0.12],
    [0.05, -0.14],
    [-0.03, -0.105],
    [-0.11, -0.158],
    [-0.235, -0.165],
    [-0.3, -0.115],
  ].map(([x, y]) => new THREE.Vector2(x * bodyScale, y * bodyScale));

  const shape = new THREE.Shape(outline);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.068,
    bevelEnabled: false,
    curveSegments: 1,
  });
  bodyGeo.translate(0, 0, -0.034);
  const body = new THREE.Mesh(bodyGeo, flat(bodyColor, { roughness: 0.55 }));
  group.add(body);

  // pickguard
  const guardShape = new THREE.Shape(
    [
      [-0.13, 0.055],
      [-0.02, 0.075],
      [0.03, 0.02],
      [0.02, -0.085],
      [-0.07, -0.115],
      [-0.155, -0.06],
    ].map(([x, y]) => new THREE.Vector2(x * bodyScale, y * bodyScale)),
  );
  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.006,
    bevelEnabled: false,
    curveSegments: 1,
  });
  guardGeo.translate(0, 0, 0.03);
  const guard = new THREE.Mesh(guardGeo, flat(guardColor, { roughness: 0.6 }));
  group.add(guard);

  /* ---------------- neck ---------------- */
  const wood = flat(0x6b462a, { roughness: 0.7 });
  const board = flat(0x2a1d17, { roughness: 0.6 });

  const neck = new THREE.Mesh(new THREE.BoxGeometry(neckLength, 0.078, 0.032), wood);
  neck.position.set(neckStart + neckLength / 2, 0, 0.044);
  group.add(neck);

  const fretboard = new THREE.Mesh(new THREE.BoxGeometry(neckLength, 0.072, 0.014), board);
  fretboard.position.set(neckStart + neckLength / 2, 0, 0.062);
  group.add(fretboard);

  // frets, denser towards the body
  const fretMaterial = metal(0xbfc6cc, { roughness: 0.5 });
  for (let i = 1; i <= 16; i++) {
    const x = neckStart + neckLength * Math.pow(0.5, i / 12);
    if (x > neckEnd - 0.02) continue;
    const fret = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.074, 0.004), fretMaterial);
    fret.position.set(x, 0, 0.071);
    group.add(fret);
  }

  // nut
  const nut = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.078, 0.012), flat(0xe7dfcd));
  nut.position.set(neckEnd - 0.008, 0, 0.069);
  group.add(nut);

  /* ---------------- headstock ---------------- */
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.105, 0.026), wood);
  head.position.set(neckEnd + 0.07, 0.004, 0.038);
  head.rotation.z = 0.08;
  group.add(head);

  const pegs = isBass ? 4 : 6;
  for (let i = 0; i < pegs; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 5), metal(0xcbd2d8));
    peg.rotation.z = Math.PI / 2;
    peg.position.set(
      neckEnd + 0.035 + Math.floor(i / 2) * 0.032,
      side * 0.062,
      0.038,
    );
    group.add(peg);
  }

  /* ---------------- hardware ---------------- */
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.115 * bodyScale, 0.018), metal(0xaab1b8));
  bridge.position.set(-0.145 * bodyScale, 0, 0.078);
  group.add(bridge);

  for (const x of [-0.02, -0.085]) {
    const pickup = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.1 * bodyScale, 0.012),
      metal(0x3a3f47, { roughness: 0.6 }),
    );
    pickup.position.set(x * bodyScale, 0, 0.078);
    group.add(pickup);
  }

  for (const y of [-0.055, 0.055]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 7), metal(0xd2d7dc));
    knob.position.set(-0.235 * bodyScale, y * bodyScale, 0.078);
    group.add(knob);
  }

  /* ---------------- strings ---------------- */
  const stringCount = isBass ? 4 : 6;
  const spread = isBass ? 0.032 : 0.027;
  const positions = [];
  for (let i = 0; i < stringCount; i++) {
    const t = stringCount === 1 ? 0.5 : i / (stringCount - 1);
    const y = (t - 0.5) * spread * 2;
    positions.push(-0.16 * bodyScale, y, 0.084, neckEnd - 0.01, y * 0.72, 0.084);
  }
  const stringGeo = new THREE.BufferGeometry();
  stringGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const strings = new THREE.LineSegments(
    stringGeo,
    new THREE.LineBasicMaterial({ color: 0xd7dde2, transparent: true, opacity: 0.7 }),
  );
  group.add(strings);

  /* ---------------- anchors ---------------- */
  const fretPositions = [0.22, 0.5, 0.82].map(
    (t) => neckStart + neckLength * t,
  );

  const tune = isBass ? bodyScale : 1;
  // The fretting hand sits in front of the neck, on the audience side.
  const frets = fretPositions.map((x) => new THREE.Vector3(x, 0, 0.118));
  const strumAnchor = new THREE.Vector3(-0.105 * tune, 0, 0.105);

  group.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return { group, frets, strumAnchor, kind };
}
