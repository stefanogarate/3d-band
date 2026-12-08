import * as THREE from "three";
import { Member } from "./member.js";
import { createGuitar } from "../instruments/guitars.js";
import { damp, lerp } from "../lib/math.js";

const FRET_NAMES = ["near", "mid", "far"];

/**
 * Guitar and bass share the same rig: a fretting hand with three neck
 * positions and a strumming hand that sweeps across the strings.
 */
export class StringPlayer extends Member {
  constructor(cast, kind = "guitar") {
    super(cast);
    this.kind = kind;

    this.guitar = createGuitar({ kind });
    this.guitar.group.position.set(0.0, -0.3, 0.160);
    this.guitar.group.rotation.set(-0.1, -0.14, 0.34);
    this.chest.add(this.guitar.group);
    this.guitar.group.updateMatrix();
    this.guitarMatrix = this.guitar.group.matrix;

    this.fretTarget = 1;
    this.fretSlide = 1;
    this.strumDir = 1;
    this.nextStrumDir = -1;
    this.strumElapsed = 99;
    this.strumPulse = 0;
    this.strums = 0;

    this.fretPoint = new THREE.Vector3();
    this.strumBase = new THREE.Vector3();
    this.strumPoint = new THREE.Vector3();
    this.fretRaw = new THREE.Vector3();
    this.strumRaw = new THREE.Vector3();
  }

  /** near | mid | far — how far along the neck the fretting hand sits. */
  setFret(position) {
    const index = typeof position === "number" ? position : FRET_NAMES.indexOf(position);
    if (index < 0) return;
    this.fretTarget = index;
  }

  /** Alias so the API reads nicely: band.guitar.fret("far"). */
  fret(position) {
    this.setFret(position);
  }

  get fretName() {
    return FRET_NAMES[Math.round(this.fretTarget)] ?? "mid";
  }

  strum(direction) {
    this.strumElapsed = 0;
    if (direction === "up") this.strumDir = 1;
    else if (direction === "down") this.strumDir = -1;
    else {
      this.strumDir = this.nextStrumDir;
      this.nextStrumDir *= -1;
    }
    this.strums++;
    this.strumPulse = 1;
  }

  restPose() {
    super.restPose();
    this.strumElapsed = 99;
    this.strumPulse = 0;
    this.strumDir = 1;
    this.nextStrumDir = -1;
  }

  update(dt, time, bpm) {
    this.updatePlacement(dt);
    this.applyGroove(time, bpm, { bob: 0.005, sway: 0.015, nod: 0.025, twist: 0.01 });
    this.head.rotation.x += 0.07;
    this.syncChestSpace();

    /* --- fretting hand --- */
    this.fretSlide = damp(this.fretSlide, this.fretTarget, 12, dt);
    const fretX = lerp(this.guitar.frets[0].x, this.guitar.frets[2].x, this.fretSlide / 2);
    const vibrato = Math.sin(time * 31) * 0.0032;
    this.fretRaw
      .set(fretX + vibrato, 0, this.guitar.frets[1].z)
      .applyMatrix4(this.guitarMatrix);

    /* --- strumming hand --- */
    this.strumElapsed += dt;
    this.strumPulse = damp(this.strumPulse, 0, 9, dt);

    let offset = 0;
    if (this.strumElapsed < 0.16) {
      offset = Math.sin((this.strumElapsed / 0.16) * Math.PI) * 0.052 * this.strumDir;
    }
    const anchor = this.guitar.strumAnchor;
    this.strumRaw
      .set(anchor.x, anchor.y + offset, anchor.z + 0.006)
      .applyMatrix4(this.guitarMatrix);

    this.arms.left.aim(this.fretRaw, dt, 15);
    this.arms.right.aim(this.strumRaw, dt, 26);

    /* --- a little body English --- */
    this.chest.rotation.x = this.strumPulse * 0.02;
    this.chest.rotation.z += this.strumPulse * 0.012 * this.strumDir;
  }
}

export class Guitarist extends StringPlayer {
  constructor(cast) {
    super(cast, "guitar");
  }
}

export class Bassist extends StringPlayer {
  constructor(cast) {
    super(cast, "bass");
  }
}
