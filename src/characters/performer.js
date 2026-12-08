import * as THREE from "three";
import { Arm } from "./arm.js";
import { createSegmentGeometry, placeSegment } from "../lib/math.js";
import { flat } from "../lib/materials.js";

const STANDING = { hipY: 0.9, chestY: 1.36 };
const SEATED = { hipY: 0.6, chestY: 1.02 };

const EYE = 0x14100e;

/**
 * Builds a faceted, fingerless band member.
 * Everything above the hips hangs from `chest`, so the IK works in chest space.
 */
export function createPerformer(config) {
  const {
    skin,
    shirt,
    pants,
    shoe,
    hair,
    hairStyle = "short",
    cap = 0x222834,
    height = 1,
    seated = false,
  } = config;

  const mats = {
    skin: flat(skin),
    shirt: flat(shirt),
    pants: flat(pants),
    shoe: flat(shoe, { roughness: 1 }),
    hair: flat(hair),
    cap: flat(cap),
    eye: flat(EYE, { roughness: 0.4 }),
    mouth: flat(0x38141a, { roughness: 0.5 }),
  };

  const dims = seated ? SEATED : STANDING;
  const { hipY, chestY } = dims;

  const root = new THREE.Group();
  root.scale.setScalar(height);

  /* ---------------- hips ---------------- */
  const pelvisGeo = new THREE.CylinderGeometry(0.17, 0.15, 0.2, 7, 1);
  pelvisGeo.scale(1, 1, 0.78);
  const pelvis = new THREE.Mesh(pelvisGeo, mats.pants);
  pelvis.position.y = hipY;
  root.add(pelvis);

  /* ---------------- torso ---------------- */
  const chest = new THREE.Group();
  chest.position.set(0, chestY, 0);
  chest.rotation.order = "YXZ";
  root.add(chest);

  const torsoGeo = new THREE.CylinderGeometry(0.205, 0.148, 0.56, 7, 1);
  torsoGeo.scale(1, 1, 0.74);
  const torso = new THREE.Mesh(torsoGeo, mats.shirt);
  torso.position.y = -0.25;
  chest.add(torso);

  // belt
  const beltGeo = new THREE.CylinderGeometry(0.163, 0.163, 0.055, 7, 1);
  beltGeo.scale(1, 1, 0.78);
  const belt = new THREE.Mesh(beltGeo, mats.shoe);
  belt.position.y = -0.5;
  chest.add(belt);

  /* ---------------- neck + head ---------------- */
  const neck = new THREE.Mesh(createSegmentGeometry(0.054, 6), mats.skin);
  neck.position.y = 0.128;
  neck.scale.y = 0.19;
  chest.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.25;
  chest.add(head);

  const skullGeo = new THREE.IcosahedronGeometry(0.145, 1);
  skullGeo.scale(0.95, 1.03, 0.98);
  const skull = new THREE.Mesh(skullGeo, mats.skin);
  head.add(skull);

  const eyeGeo = new THREE.SphereGeometry(0.0185, 8, 6);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, mats.eye);
    eye.position.set(side * 0.05, 0.022, 0.123);
    head.add(eye);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.009, 0.012), mats.hair);
    brow.position.set(side * 0.05, 0.064, 0.126);
    brow.rotation.z = side * 0.12;
    head.add(brow);
  }

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.05, 4), mats.skin);
  nose.position.set(0, -0.008, 0.139);
  nose.rotation.x = Math.PI / 2;
  head.add(nose);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.014, 0.02), mats.mouth);
  mouth.position.set(0, -0.057, 0.127);
  head.add(mouth);

  addHair(head, hairStyle, mats);

  /* ---------------- arms ---------------- */
  const arms = {};
  for (const side of [-1, 1]) {
    arms[side > 0 ? "left" : "right"] = new Arm(chest, {
      side,
      shoulder: new THREE.Vector3(side * 0.2, -0.01, 0),
      sleeveMaterial: mats.shirt,
      skinMaterial: mats.skin,
    });
  }

  /* ---------------- legs ---------------- */
  const feet = buildLegs(root, { hipY, seated, mats });

  if (seated) buildStool(root, hipY, mats);

  root.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return {
    root,
    chest,
    head,
    mouth,
    arms,
    feet,
    mats,
    dims,
    chestBase: new THREE.Vector3(0, chestY, 0),
  };
}

function buildLegs(root, { hipY, seated, mats }) {
  const thighGeo = createSegmentGeometry(0.072, 6, 0.06);
  const shinGeo = createSegmentGeometry(0.06, 6, 0.048);
  const footGeo = new THREE.BoxGeometry(0.115, 0.078, seated ? 0.225 : 0.25);
  const feet = {};

  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(thighGeo, mats.pants);
    const shin = new THREE.Mesh(shinGeo, mats.pants);
    const foot = new THREE.Mesh(footGeo, mats.shoe);

    if (seated) {
      const hip = new THREE.Vector3(side * 0.088, hipY - 0.01, 0.02);
      const knee = new THREE.Vector3(side * 0.145, hipY - 0.035, 0.32);
      const ankle = new THREE.Vector3(side * 0.16, 0.1, 0.44);
      placeSegment(thigh, hip, knee);
      placeSegment(shin, knee, ankle);
      foot.position.set(side * 0.16, 0.062, 0.48);
      foot.rotation.y = side * 0.12;
    } else {
      const hip = new THREE.Vector3(side * 0.09, hipY - 0.03, 0);
      const knee = new THREE.Vector3(side * 0.1, 0.47, 0.018);
      const ankle = new THREE.Vector3(side * 0.1, 0.09, 0);
      placeSegment(thigh, hip, knee);
      placeSegment(shin, knee, ankle);
      foot.position.set(side * 0.1, 0.045, 0.055);
      foot.rotation.y = side * 0.22;
    }

    root.add(thigh, shin, foot);
    feet[side > 0 ? "left" : "right"] = foot;
  }

  return feet;
}

function buildStool(root, hipY, mats) {
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.055, 9), mats.pants);
  seat.position.y = hipY - 0.06;
  root.add(seat);

  const pole = new THREE.Mesh(createSegmentGeometry(0.032, 8), mats.shoe);
  pole.position.set(0, (hipY - 0.08) / 2, -0.03);
  pole.scale.y = hipY - 0.12;
  root.add(pole);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.035, 9), mats.shoe);
  base.position.y = 0.018;
  root.add(base);
}

function addHair(head, style, mats) {
  if (style === "cap") {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.147, 0.157, 0.1, 9), mats.cap);
    crown.position.y = 0.105;
    head.add(crown);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.014, 0.12), mats.cap);
    brim.position.set(0, 0.04, 0.12);
    brim.rotation.x = -0.08;
    head.add(brim);
    return;
  }

  const capGeo = new THREE.SphereGeometry(0.149, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.37);
  const cap = new THREE.Mesh(capGeo, mats.hair);
  cap.position.set(0, 0.014, -0.008);
  cap.scale.set(0.97, 1.03, 1);
  head.add(cap);

  if (style === "long") {
    for (const side of [-1, 1]) {
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.3, 0.075), mats.hair);
      lock.position.set(side * 0.118, -0.1, -0.035);
      lock.rotation.z = side * 0.07;
      head.add(lock);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.07), mats.hair);
    back.position.set(0, -0.07, -0.115);
    head.add(back);
  }

  if (style === "bun") {
    const bun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.068, 1), mats.hair);
    bun.position.set(0, 0.105, -0.12);
    head.add(bun);
  }

  if (style === "mohawk") {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1 + (i === 0 ? 0.02 : 0), 4), mats.hair);
      spike.position.set(0, 0.14 - Math.abs(i - 2) * 0.008, 0.09 - i * 0.045);
      spike.rotation.x = -0.18;
      spike.rotation.z = (i - 2) * 0.06;
      head.add(spike);
    }
  }
}
