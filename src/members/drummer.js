import * as THREE from "three";
import { Member } from "./member.js";
import { createDrums } from "../instruments/drums.js";
import { damp, placeSegment } from "../lib/math.js";
import { flat } from "../lib/materials.js";

const REST_DISTANCE = 0.08;
const CONTACT_DISTANCE = 0.015;
const STICK_UP = 0.26;

/**
 * Four pieces: kick, snare, hi-hat, crash.
 * The left hand owns the hi-hat, the right hand owns snare + crash.
 */
export class Drummer extends Member {
  constructor(cast) {
    super(cast, { seated: true });

    this.baseY = 0.26;

    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.26, 1.95),
      flat(0x1a1d25, { roughness: 0.75, metalness: 0.1 }),
    );
    riser.position.set(0, -0.13, 0.18);
    riser.receiveShadow = true;
    riser.castShadow = true;
    this.root.add(riser);

    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffa860 });
    const strips = [
      { size: [2.05, 0.02, 0.026], pos: [0, -0.012, 1.15] },
      { size: [2.05, 0.02, 0.026], pos: [0, -0.012, -0.79] },
      { size: [0.026, 0.02, 1.97], pos: [-1.025, -0.012, 0.18] },
      { size: [0.026, 0.02, 1.97], pos: [1.025, -0.012, 0.18] },
    ];
    for (const { size, pos } of strips) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(...size), edgeMat);
      strip.position.set(...pos);
      this.root.add(strip);
    }

    this.drums = createDrums();
    this.root.add(this.drums.group);

    const stickMat = flat(0xd8cbb2, { roughness: 0.6 });
    const stickGeo = new THREE.CylinderGeometry(0.015, 0.009, 1, 5);
    this.stickLeft = new THREE.Mesh(stickGeo, stickMat);
    this.stickRight = new THREE.Mesh(stickGeo, stickMat);
    this.stickLeft.castShadow = true;
    this.stickRight.castShadow = true;
    this.chest.add(this.stickLeft, this.stickRight);

    this.hands = {
      left: {
        tip: "hihat",
        lift: 0,
        dirUp: new THREE.Vector3(0, 1, 0).normalize(),
        stick: this.stickLeft,
      },
      right: {
        tip: "snare",
        lift: 0,
        dirUp: new THREE.Vector3(0, 1, 0).normalize(),
        stick: this.stickRight,
      },
    };

    this.kickPulse = 0;
    this.footBaseY = this.feet.right ? this.feet.right.position.y : 0;

    this._strike = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._stickDir = new THREE.Vector3();
    this._base = new THREE.Vector3();
    this._tip = new THREE.Vector3();
    this._target = new THREE.Vector3();
  }

  /** Sticks always point at the sky, tilted slightly outwards. */
  placeStick(hand, name, handPos) {
    this._stickDir
      .set(name === "left" ? 0.22 : -0.22, 1, 0.08)
      .normalize();
    this._base.copy(handPos).addScaledVector(this._stickDir, -0.02);
    this._tip.copy(handPos).addScaledVector(this._stickDir, STICK_UP);
    placeSegment(hand.stick, this._base, this._tip);
  }

  /** kick | snare | hihat | crash */
  hit(kind) {
    if (!["kick", "snare", "hihat", "crash"].includes(kind)) return;
    this.drums.hit(kind);
    if (kind === "kick") this.kickPulse = 1;
    if (kind === "hihat") this.hands.left.lift = 1;
    if (kind === "snare" || kind === "crash") {
      this.hands.right.tip = kind;
      this.hands.right.lift = 1;
    }
  }

  restPose() {
    super.restPose();
    this.hands.left.lift = 0;
    this.hands.right.lift = 0;
    this.kickPulse = 0;
    this.drums.reset();

    // Rest low over the kit with the sticks raised, arms down.
    const strikePoints = this.drums.strikePoints;
    for (const name of ["left", "right"]) {
      const hand = this.hands[name];
      this.toChest(strikePoints[hand.tip], this._strike);
      this._dir.copy(hand.dirUp).applyQuaternion(this.invChest).normalize();
      this._target.copy(this._strike).addScaledVector(this._dir, REST_DISTANCE);

      const arm = this.arms[name];
      arm.reset();
      const handPos = arm.aim(this._target, 1, 26);
      this.placeStick(hand, name, handPos);
    }

    const foot = this.feet.right;
    if (foot) {
      foot.rotation.x = 0;
      foot.position.y = this.footBaseY;
    }
    this.chest.rotation.x = 0;
  }

  update(dt, time, bpm) {
    this.updatePlacement(dt);
    this.applyGroove(time, bpm, { bob: 0.005, sway: 0.01, nod: 0.03, twist: 0.008 });
    this.head.rotation.x += 0.14;
    this.syncChestSpace();

    const strikePoints = this.drums.strikePoints;

    for (const name of ["left", "right"]) {
      const hand = this.hands[name];
      hand.lift = damp(hand.lift, 0, 15, dt);

      this.toChest(strikePoints[hand.tip], this._strike);
      this._dir.copy(hand.dirUp).applyQuaternion(this.invChest).normalize();

      const distance = REST_DISTANCE - (REST_DISTANCE - CONTACT_DISTANCE) * hand.lift;
      this._target.copy(this._strike).addScaledVector(this._dir, distance);

      const arm = this.arms[name];
      const handPos = arm.aim(this._target, dt, 26);
      this.placeStick(hand, name, handPos);
    }

    this.kickPulse = damp(this.kickPulse, 0, 13, dt);
    const foot = this.feet.right;
    if (foot) {
      foot.rotation.x = this.kickPulse * 0.32;
      foot.position.y = this.footBaseY + this.kickPulse * 0.018;
    }

    this.drums.update(dt);
    this.chest.rotation.x = this.kickPulse * 0.01;
  }
}
