import * as THREE from "three";
import { Member } from "./member.js";
import { createKeyboard } from "../instruments/keyboard.js";
import { damp } from "../lib/math.js";

/**
 * Three sections (left / mid / right) and two hands.
 * The hand nearest to a section plays it; keys sink under the fingers.
 */
export class Keyboardist extends Member {
  constructor(cast) {
    super(cast);

    this.keyboard = createKeyboard();
    this.keyboard.group.position.set(0, 0.99, 0.34);
    // Turn the synth around so keys slope down towards the player, not the crowd.
    this.keyboard.group.rotation.y = Math.PI;
    this.keyboard.group.updateMatrix();
    this.keyboard.console.updateMatrix();
    this.root.add(this.keyboard.group);

    this.keysMatrix = new THREE.Matrix4().multiplyMatrices(
      this.keyboard.group.matrix,
      this.keyboard.console.matrix,
    );

    this.hands = {
      left: { side: 1, baseX: 0.14, section: null, hold: 0, tap: 0, lean: 0 },
      right: { side: -1, baseX: -0.14, section: null, hold: 0, tap: 0, lean: 0 },
    };

    this.lean = 0;
    this.activeSection = "mid";
    this._point = new THREE.Vector3();
    this._chest = new THREE.Vector3();
  }

  /** Move the hands over a section without striking any key. */
  setSection(name) {
    if (!["left", "mid", "right"].includes(name)) return;
    this.activeSection = name;
    this.lean = name === "right" ? 0.03 : name === "left" ? -0.03 : 0;
  }

  /** left | mid | right */
  play(section) {
    if (!["left", "mid", "right"].includes(section)) return;
    this.setSection(section);
    this.keyboard.pressSection(section);

    const involved = section === "left" ? ["left"] : section === "right" ? ["right"] : ["left", "right"];
    for (const name of involved) {
      const hand = this.hands[name];
      hand.section = section;
      hand.hold = 0.9;
      hand.tap = 1;
    }
  }

  /** Alias: band.keys.section("right"). */
  section(name) {
    this.play(name);
  }

  restPose() {
    super.restPose();
    this.hands.left.hold = 0;
    this.hands.right.hold = 0;
    this.hands.left.tap = 0;
    this.hands.right.tap = 0;
    this.hands.left.section = null;
    this.hands.right.section = null;
    this.lean = 0;
    this.activeSection = "mid";
    this.keyboard.reset();
  }

  update(dt, time, bpm, active) {
    if (!active) {
      this.updatePlacement(dt);
      return;
    }
    this.updatePlacement(dt);
    this.applyGroove(time, bpm, { bob: 0.006, sway: 0.022, nod: 0.018, twist: 0.012 });
    this.head.rotation.x += 0.16;
    this.syncChestSpace();

    this.keyboard.update(dt);

    const targets = {};
    for (const name of ["left", "right"]) {
      const hand = this.hands[name];
      hand.hold = Math.max(0, hand.hold - dt);
      hand.tap = damp(hand.tap, 0, 11, dt);

      let section = hand.hold > 0 && hand.section ? hand.section : this.activeSection;
      // Cada mano respeta su lado del teclado para no cruzar el cuerpo:
      // al tocar a la derecha, el brazo izquierdo no se va a la derecha (se queda en su lado),
      // y al tocar a la izquierda, el brazo derecho no se va a la izquierda.
      if (name === "left" && section === "right") section = "mid";
      if (name === "right" && section === "left") section = "mid";

      let x = hand.baseX;
      // The keyboard now faces the player, so local X is mirrored in the world.
      if (section === "mid") x = -hand.side * 0.1;
      else if (section === "left") x = -0.33;
      else if (section === "right") x = 0.33;

      this._point
        .set(x, 0.142 - hand.tap * 0.052, 0.03)
        .applyMatrix4(this.keysMatrix);
      this.toChest(this._point, this._chest);
      targets[name] = this._chest.clone();
    }

    this.arms.left.aim(targets.left, dt, 17);
    this.arms.right.aim(targets.right, dt, 17);

    this.lean = damp(this.lean, 0, 6, dt);
    this.chest.rotation.z += this.lean;
  }
}
