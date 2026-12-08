import * as THREE from "three";
import { Member } from "./member.js";
import { createMicrophone } from "../instruments/microphone.js";
import { UP, damp, TAU } from "../lib/math.js";

const GRIP = new THREE.Vector3(-0.03, -0.015, 0.245);

const MODES = {
  normal: {
    pitch: 0.0,
    roll: 0.0,
    open: 1.4,
    width: 1.0,
    lean: 0.01,
    shake: 0.0025,
    hand: new THREE.Vector3(0, 0, 0),
    left: new THREE.Vector3(0.26, -0.5, 0.07),
    grip: GRIP,
    join: 0,
  },
  scream: {
    pitch: -0.32,
    roll: -0.1,
    open: 4.4,
    width: 1.12,
    lean: -0.06,
    shake: 0.007,
    hand: new THREE.Vector3(0.0, 0.025, 0.04),
    left: new THREE.Vector3(0.56, 0.02, 0.2),
    grip: GRIP,
    join: 0,
  },
  growl: {
    pitch: 0.33,
    roll: 0.07,
    open: 2.4,
    width: 0.86,
    lean: 0.09,
    shake: 0.006,
    hand: new THREE.Vector3(-0.015, -0.035, 0.005),
    // Both hands clasp the mic at the chest, grille pointing at the floor.
    left: new THREE.Vector3(0.04, -0.065, 0.25),
    grip: GRIP,
    join: 1,
  },
};

/**
 * Three vocal states: normal, long scream and guttural growl.
 * The mic hand tracks the mouth; the free hand shapes the attitude.
 */
export class Singer extends Member {
  constructor(cast) {
    super(cast);

    this.mic = createMicrophone();
    this.chest.add(this.mic);

    this.modeName = "normal";
    this.target = MODES.normal;

    this.pitch = 0;
    this.roll = 0;
    this.open = 1.4;
    this.width = 1;
    this.lean = 0;
    this.shake = 0;
    this.join = 0;

    this.handOffset = new THREE.Vector3();
    this.leftTarget = MODES.normal.left.clone();
    this.mouthLocal = new THREE.Vector3(0, -0.055, 0.122);
    this.mouthChest = new THREE.Vector3();
    this.handTarget = new THREE.Vector3();
    this.micDir = new THREE.Vector3();
    this.micDown = new THREE.Vector3(0.04, -1, 0.02).normalize();
    this.micDownQuat = new THREE.Quaternion().setFromUnitVectors(UP, this.micDown);
    this.micCenter = new THREE.Vector3();
    this.leftAim = new THREE.Vector3();
    this.rightAim = new THREE.Vector3();
  }

  /** normal | scream | growl */
  mode(name) {
    if (!MODES[name]) return;
    this.modeName = name;
    this.target = MODES[name];
  }

  restPose() {
    super.restPose();
    this.modeName = "normal";
    this.target = MODES.normal;
    this.pitch = 0;
    this.roll = 0;
    this.open = 0.55;
    this.width = 1;
    this.lean = 0;
    this.shake = 0;
    this.join = 0;
    this.handOffset.set(0, 0, 0);
    this.leftTarget.copy(MODES.normal.left);
    this.mouth.scale.set(1, 0.55, 1);

    const hand = this.arms.right.handPosition;
    this.mic.position.copy(hand);
    this.mic.quaternion.identity();
  }

  update(dt, time, bpm) {
    this.updatePlacement(dt);
    this.applyGroove(time, bpm, { bob: 0.006, sway: 0.014, nod: 0.02, twist: 0.012 });
    this.syncChestSpace();

    const target = this.target;
    this.pitch = damp(this.pitch, target.pitch, 7, dt);
    this.roll = damp(this.roll, target.roll, 6, dt);
    this.open = damp(this.open, target.open, 8, dt);
    this.width = damp(this.width, target.width, 8, dt);
    this.lean = damp(this.lean, target.lean, 6, dt);
    this.shake = damp(this.shake, target.shake, 5, dt);
    this.join = damp(this.join, target.join ?? 0, 6, dt);
    this.handOffset.lerp(target.hand, 1 - Math.exp(-6 * dt));
    this.leftTarget.lerp(target.left, 1 - Math.exp(-6 * dt));

    const beat = ((time * bpm) / 60) * TAU;
    const jitter = Math.sin(time * 31) * this.shake;
    const jitter2 = Math.cos(time * 24) * this.shake * 0.6;

    this.head.rotation.x += this.pitch + Math.sin(beat) * 0.01;
    this.head.rotation.z += this.roll + jitter * 2;
    this.head.updateMatrix();

    this.mouthChest.copy(this.mouthLocal).applyMatrix4(this.head.matrix);

    this.handTarget
      .copy(this.mouthChest)
      .add(this.handOffset)
      .add(this._v.set(-0.08 + jitter, -0.085, 0.07));

    // Guttural: the right hand leaves the mouth and clasps the mic with the left.
    if (target.grip) this.handTarget.lerp(target.grip, this.join);

    this.mouth.scale.set(
      this.width,
      this.open * (0.55 + 0.45 * Math.max(0, Math.sin(beat))),
      1,
    );

    this.arms.right.aim(this.handTarget, dt, 16);
    this.arms.left.aim(this.leftTarget, dt, 10);

    // The mic lives in the hands: aimed at the mouth, or pointing down when growling.
    const hand = this.arms.right.handPosition;
    this.micCenter.addVectors(hand, this.arms.left.handPosition).multiplyScalar(0.5);
    this.mic.position.copy(hand).lerp(this.micCenter, this.join);
    this.micDir.copy(this.mouthChest).sub(hand);
    if (this.micDir.lengthSq() < 1e-6) this.micDir.set(0, 1, 0);
    else this.micDir.normalize();
    this.mic.quaternion.setFromUnitVectors(UP, this.micDir);
    this.mic.quaternion.slerp(this.micDownQuat, this.join);

    this.chest.rotation.x = this.lean + Math.sin(beat) * 0.012;
    this.chest.rotation.z += this.roll * 0.35 + jitter2;
  }
}
