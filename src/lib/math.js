import * as THREE from "three";

export const UP = new THREE.Vector3(0, 1, 0);

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const clamp01 = (value) => clamp(value, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (v - a) / (b - a);

/** Frame-rate independent exponential approach. */
export const damp = (current, target, lambda, dt) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

/** Frame-rate independent exponential approach for a Vector3 (mutates out). */
export function dampVec(out, target, lambda, dt) {
  const t = 1 - Math.exp(-lambda * dt);
  out.x += (target.x - out.x) * t;
  out.y += (target.y - out.y) * t;
  out.z += (target.z - out.z) * t;
  return out;
}

export const dampAngle = (current, target, lambda, dt) => {
  let delta = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return current + delta * (1 - Math.exp(-lambda * dt));
};

export const smoothstep = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);

/** Short impulse envelope: 0 -> 1 -> 0 over `duration`. */
export const pulse = (time, duration) => {
  if (time < 0 || time > duration) return 0;
  return Math.sin((time / duration) * Math.PI);
};

const _dir = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/**
 * Orient a unit-height cylinder (centered at the origin) so it spans from a to b.
 * The mesh must have a geometry of height 1 with its origin at the center.
 */
export function placeSegment(mesh, a, b) {
  _dir.subVectors(b, a);
  const length = _dir.length();
  if (length < 1e-5) return;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.scale.set(1, length, 1);
  _quat.setFromUnitVectors(UP, _dir.divideScalar(length));
  mesh.quaternion.copy(_quat);
}

export function createSegmentGeometry(radius, radialSegments = 6, radiusTop = null) {
  return new THREE.CylinderGeometry(
    radiusTop ?? radius,
    radius,
    1,
    radialSegments,
    1,
    false,
  );
}

/**
 * Analytic two-bone IK.
 * Writes the elbow and the (clamped, reachable) hand position into the out vectors.
 */
export function solveTwoBone(shoulder, target, l1, l2, poleDir, elbowOut, handOut) {
  _dir.subVectors(target, shoulder);
  let distance = _dir.length();
  if (distance < 1e-4) {
    _dir.set(0, -1, 0);
    distance = 1e-4;
  } else {
    _dir.divideScalar(distance);
  }

  const minReach = Math.abs(l1 - l2) + 1e-3;
  const maxReach = l1 + l2 - 1e-3;
  const reach = clamp(distance, minReach, maxReach);

  const cosA = clamp((l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  _pole.copy(poleDir);
  _pole.addScaledVector(_dir, -_pole.dot(_dir));
  if (_pole.lengthSq() < 1e-6) _pole.set(0, -1, 0);
  _pole.normalize();

  elbowOut
    .copy(shoulder)
    .addScaledVector(_dir, l1 * cosA)
    .addScaledVector(_pole, l1 * sinA);

  handOut.copy(shoulder).addScaledVector(_dir, reach);
}

/** Deterministic pseudo-random generator (mulberry32). */
export function seededRandom(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TAU = Math.PI * 2;
