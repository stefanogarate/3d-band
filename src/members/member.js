import * as THREE from "three";
import { createPerformer } from "../characters/performer.js";
import { clamp, damp, dampAngle } from "../lib/math.js";

/**
 * Shared behaviour: placement on stage, body groove and chest-space math.
 * Every member's instrument lives in the same space as the rig, so the hands
 * can be aimed with plain local coordinates.
 */
export class Member {
  constructor(cast, { seated = false } = {}) {
    this.cast = cast;
    this.performer = createPerformer({ ...cast, seated });
    this.root = this.performer.root;
    this.chest = this.performer.chest;
    this.head = this.performer.head;
    this.mouth = this.performer.mouth;
    this.arms = this.performer.arms;
    this.feet = this.performer.feet;

    this.baseChest = this.chest.position.clone();

    this.baseY = 0;
    this.placed = false;
    this.position = new THREE.Vector3();
    this.rotation = 0;
    this.targetX = 0;
    this.targetZ = 0;
    this.targetRotation = 0;

    this.invChest = new THREE.Quaternion();
    this._v = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
  }

  place(x = this.targetX, z = this.targetZ, rotation = this.targetRotation) {
    this.targetX = clamp(x, -4.2, 4.2);
    this.targetZ = clamp(z, -2.6, 3.1);
    this.targetRotation = rotation;
    if (!this.placed) this.snapPlacement();
  }

  snapPlacement() {
    this.placed = true;
    this.position.set(this.targetX, 0, this.targetZ);
    this.rotation = this.targetRotation;
    this.root.position.set(this.position.x, this.baseY, this.position.z);
    this.root.rotation.y = this.rotation;
  }

  updatePlacement(dt) {
    if (this.placed) {
      this.position.x = damp(this.position.x, this.targetX, 7, dt);
      this.position.z = damp(this.position.z, this.targetZ, 7, dt);
      this.rotation = dampAngle(this.rotation, this.targetRotation, 6, dt);
    } else {
      this.snapPlacement();
    }
    this.root.position.set(this.position.x, this.baseY, this.position.z);
    this.root.rotation.y = this.rotation;
  }

  /** Subtle, beat-locked body motion. Call before any chest-space conversion. */
  applyGroove(time, bpm, options = {}) {
    const { bob = 0.007, sway = 0.02, twist = 0.02, nod = 0.02 } = options;
    const beat = ((time * bpm) / 60) * Math.PI * 2;
    const half = beat * 0.5;

    this.chest.position.y = this.baseChest.y + Math.sin(half) * bob;
    this.chest.rotation.z = Math.sin(half + 0.6) * sway;
    this.chest.rotation.y = Math.sin(half * 0.5) * twist;
    this.head.rotation.set(Math.sin(beat + 0.3) * nod, Math.sin(half * 0.5 + 0.5) * twist * 0.8, Math.sin(half + 1.1) * sway * 0.7);
  }

  syncChestSpace() {
    this.invChest.copy(this.chest.quaternion).invert();
  }

  /** Convert a point from member-root space into chest space. */
  toChest(point, out = this._v) {
    out.copy(point).sub(this.chest.position);
    out.applyQuaternion(this.invChest);
    return out;
  }

  /** Aim both hands at chest-space points. */
  aimHands(leftTarget, rightTarget, dt, speed = 18) {
    this.arms.left.aim(leftTarget, dt, speed);
    this.arms.right.aim(rightTarget, dt, speed);
  }

  /** Default idle: arms hanging by the sides. */
  aimIdle(dt, speed = 10) {
    this._idleLeft = this._idleLeft || new THREE.Vector3();
    this._idleRight = this._idleRight || new THREE.Vector3();
    this._idleLeft.set(0.24, -0.53, 0.05);
    this._idleRight.set(-0.24, -0.53, 0.05);
    this.aimHands(this._idleLeft, this._idleRight, dt, speed);
  }

  /**
   * Snap to the neutral pose used before playback starts. Subclasses extend
   * this to settle their own instrument state.
   */
  restPose() {
    this.chest.position.copy(this.baseChest);
    this.chest.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    this.arms.left.reset();
    this.arms.right.reset();
    this.aimIdle(1 / 60, 10);
    this.syncChestSpace();
  }

  update() {}
}
