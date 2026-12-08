import * as THREE from "three";
import { damp } from "../lib/math.js";
import { flat, metal } from "../lib/materials.js";

/**
 * Kick, snare, hi-hat and crash — the four pieces the drummer controls.
 * Coordinates are in the drummer's local space, +Z towards the audience.
 */
export function createDrums() {
  const group = new THREE.Group();

  const shellMat = flat(0x262b36);
  const headMat = flat(0xb2a58c, { roughness: 0.85 });
  const chrome = metal(0xc3c9d0, { roughness: 0.35 });
  const standMat = metal(0x4b515b, { roughness: 0.45 });
  const cymbalMat = metal(0xd3a049, {
    roughness: 0.28,
    metalness: 0.95,
    side: THREE.DoubleSide,
  });

  /* ---------------- kick ---------------- */
  const kick = new THREE.Group();
  kick.position.set(0, 0.31, 0.72);
  group.add(kick);

  const kickShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.27, 18),
    shellMat,
  );
  kickShell.rotation.x = Math.PI / 2;
  kick.add(kickShell);

  const kickHeadMat = headMat.clone();
  const kickHead = new THREE.Mesh(new THREE.CircleGeometry(0.278, 20), kickHeadMat);
  kickHead.position.z = 0.136;
  kick.add(kickHead);

  const kickRim = new THREE.Mesh(new THREE.TorusGeometry(0.288, 0.013, 5, 26), chrome);
  kickRim.position.z = 0.138;
  kick.add(kickRim);

  const kickLogo = new THREE.Mesh(
    new THREE.RingGeometry(0.055, 0.072, 16),
    flat(0x3d4250),
  );
  kickLogo.position.z = 0.139;
  kick.add(kickLogo);

  // legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), chrome);
    leg.position.set(side * 0.24, -0.16, 0.06);
    leg.rotation.z = side * -0.5;
    leg.rotation.x = 0.45;
    kick.add(leg);
  }

  /* ---------------- snare ---------------- */
  const snare = new THREE.Group();
  snare.position.set(0.01, 0.72, 0.42);
  group.add(snare);

  const snareShell = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.115, 14), shellMat);
  snare.add(snareShell);

  const snareTop = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.012, 14), headMat);
  snareTop.position.y = 0.058;
  snare.add(snareTop);

  const snareRim = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.008, 5, 22), chrome);
  snareRim.rotation.x = Math.PI / 2;
  snareRim.position.y = 0.062;
  snare.add(snareRim);

  const snareStand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 6), standMat);
  snareStand.position.set(0.01, 0.33, 0.42);
  group.add(snareStand);

  /* ---------------- hi-hat ---------------- */
  const hat = { x: 0.45, z: 0.3 };
  const hatRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 6), standMat);
  hatRod.position.set(hat.x, 0.45, hat.z);
  group.add(hatRod);

  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.03, 8), standMat);
  hatBase.position.set(hat.x, 0.02, hat.z);
  group.add(hatBase);

  const hatBottom = makeCymbal(0.18, cymbalMat, chrome);
  hatBottom.position.set(hat.x, 0.87, hat.z);
  group.add(hatBottom);

  const hatTop = makeCymbal(0.18, cymbalMat, chrome);
  hatTop.position.set(hat.x, 0.905, hat.z);
  group.add(hatTop);

  /* ---------------- crash ---------------- */
  const crash = makeCymbal(0.245, cymbalMat, chrome);
  crash.position.set(-0.43, 1.2, 0.3);
  crash.rotation.set(-0.1, 0, 0.2);
  group.add(crash);

  const crashStand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.18, 6), standMat);
  crashStand.position.set(-0.43, 0.59, 0.3);
  crashStand.rotation.z = 0.05;
  group.add(crashStand);

  const crashBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.03, 8), standMat);
  crashBase.position.set(-0.43, 0.02, 0.3);
  group.add(crashBase);

  group.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  const state = {
    kickPulse: 0,
    hatTilt: 0,
    hatTiltVel: 0,
    hatClose: 0,
    crashTilt: 0,
    crashTiltVel: 0,
  };

  return {
    group,
    kick,
    snare,
    hatTop,
    crash,
    state,

    strikePoints: {
      snare: new THREE.Vector3(0.01, 0.795, 0.44),
      hihat: new THREE.Vector3(0.4, 0.945, 0.35),
      crash: new THREE.Vector3(-0.37, 1.23, 0.31),
    },

    hit(kind) {
      if (kind === "kick") state.kickPulse = 1;
      if (kind === "hihat") {
        state.hatTiltVel += 7;
        state.hatClose = 1;
      }
      if (kind === "crash") {
        state.crashTiltVel += 9;
      }
    },

    reset() {
      state.kickPulse = 0;
      state.hatTilt = 0;
      state.hatTiltVel = 0;
      state.hatClose = 0;
      state.crashTilt = 0;
      state.crashTiltVel = 0;

      kick.scale.set(1, 1, 1);
      kickHeadMat.emissiveIntensity = 0;
      hatTop.position.y = 0.905;
      hatTop.rotation.z = 0;
      hatBottom.rotation.z = 0;
      crash.rotation.z = 0.2;
    },

    update(dt) {
      state.kickPulse = damp(state.kickPulse, 0, 10, dt);
      const kickScale = 1 + state.kickPulse * 0.03;
      kick.scale.set(kickScale, kickScale, 1 + state.kickPulse * 0.05);
      kickHeadMat.emissive.setHex(0xffc27a);
      kickHeadMat.emissiveIntensity = state.kickPulse * 0.55;

      state.hatClose = damp(state.hatClose, 0, 11, dt);
      hatTop.position.y = 0.905 - state.hatClose * 0.02;

      state.hatTilt += state.hatTiltVel * dt;
      state.hatTiltVel += (-state.hatTilt * 180 - state.hatTiltVel * 9) * dt;
      hatTop.rotation.z = state.hatTilt * 0.16;
      hatBottom.rotation.z = state.hatTilt * 0.1;

      state.crashTilt += state.crashTiltVel * dt;
      state.crashTiltVel += (-state.crashTilt * 130 - state.crashTiltVel * 7) * dt;
      crash.rotation.z = 0.2 + state.crashTilt * 0.18;
    },
  };
}

function makeCymbal(radius, material, bellMaterial) {
  const cymbal = new THREE.Group();

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.3, radius, 0.016, 20, 1), material);
  cymbal.add(disc);

  const bell = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.18, 0.05, 10), bellMaterial);
  bell.position.y = 0.025;
  cymbal.add(bell);

  return cymbal;
}
