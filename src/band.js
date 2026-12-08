import { CAST } from "./lib/materials.js";
import { Bassist, Guitarist } from "./members/string-player.js";
import { Keyboardist } from "./members/keyboardist.js";
import { Drummer } from "./members/drummer.js";
import { Singer } from "./members/singer.js";

/**
 * The five-piece band.
 *
 *   band.guitar.fret("far")     near | mid | far
 *   band.guitar.strum()         one strum, alternating down/up
 *   band.keys.section("left")   left | mid | right
 *   band.drums.hit("snare")     kick | snare | hihat | crash
 *   band.vocal.mode("scream")   normal | scream | growl
 *   band.place("guitar", 2, 1, -0.3)
 */
export class Band {
  constructor(scene) {
    this.scene = scene;

    this.members = {
      guitar: new Guitarist(CAST.guitar),
      bass: new Bassist(CAST.bass),
      keys: new Keyboardist(CAST.keys),
      drums: new Drummer(CAST.drums),
      vocal: new Singer(CAST.vocal),
    };

    this.order = ["vocal", "guitar", "bass", "keys", "drums"];

    this.defaults = {
      guitar: { x: 2.0, z: 1.15, rotation: -0.32 },
      bass: { x: -1.75, z: 1.5, rotation: -0.2 },
      keys: { x: -3.45, z: -0.55, rotation: 0.45 },
      drums: { x: -0.8, z: -1.9, rotation: 0 },
      vocal: { x: -0.15, z: 2.35, rotation: 0.04 },
    };

    for (const key of this.order) {
      const member = this.members[key];
      member.key = key;
      scene.add(member.root);
    }

    this.resetPlacement();
    this.restPose();
  }

  get guitar() {
    return this.members.guitar;
  }

  get bass() {
    return this.members.bass;
  }

  get keys() {
    return this.members.keys;
  }

  get drums() {
    return this.members.drums;
  }

  get vocal() {
    return this.members.vocal;
  }

  place(name, x, z, rotation) {
    const member = this.members[name];
    if (!member) return;
    member.place(x, z, rotation ?? member.targetRotation);
  }

  resetPlacement() {
    for (const key of this.order) {
      const { x, z, rotation } = this.defaults[key];
      this.members[key].place(x, z, rotation);
      this.members[key].snapPlacement();
      this.members[key].snap = true;
    }
  }

  resnap() {
    for (const key of this.order) {
      const member = this.members[key];
      member.snapPlacement();
      for (const arm of Object.values(member.arms)) arm.reset();
    }
  }

  /** Frozen neutral pose: arms down, no groove, no instrument motion. */
  restPose() {
    for (const key of this.order) this.members[key].restPose();
  }

  /**
   * `active` is false until the timeline is playing. Inactive members still
   * glide to their stage placement, but their bodies stay perfectly still.
   */
  update(dt, time, bpm, active = true) {
    for (const key of this.order) {
      const member = this.members[key];
      if (active) member.update(dt, time, bpm, active);
      else member.updatePlacement(dt);
    }
  }
}
