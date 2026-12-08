import * as THREE from "three";
import {
  UP,
  createSegmentGeometry,
  dampVec,
  placeSegment,
  solveTwoBone,
} from "../lib/math.js";

const TAU = Math.PI * 2;

/**
 * Two-bone arm driven by a hand target, solved in chest-local space.
 * Hands are low-poly half-spheres (a cupped "media naranja"): the flat cut
 * sits at the wrist and the rounded dome points along the forearm.
 */
export class Arm {
  constructor(parent, options) {
    const {
      side, // +1 = left (+X), -1 = right (-X)
      shoulder,
      upperLength = 0.315,
      lowerLength = 0.305,
      upperRadius = 0.055,
      lowerRadius = 0.045,
      handRadius = 0.062,
      sleeveMaterial,
      skinMaterial,
    } = options;

    this.side = side;
    this.shoulder = shoulder.clone();
    this.upperLength = upperLength;
    this.lowerLength = lowerLength;

    // Elbows point outwards, slightly down and back.
    this.pole = new THREE.Vector3(side * 0.85, -0.42, -0.42).normalize();

    this.upper = new THREE.Mesh(createSegmentGeometry(upperRadius, 6, upperRadius * 0.88), sleeveMaterial);
    this.lower = new THREE.Mesh(createSegmentGeometry(lowerRadius, 6, lowerRadius * 0.92), skinMaterial);

    // Half an orange: dome out along the forearm, flat cut at the wrist.
    this.hand = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(handRadius, 7, 5, 0, TAU, 0, Math.PI * 0.5),
      skinMaterial,
    );
    const wrist = new THREE.Mesh(new THREE.CircleGeometry(handRadius, 7), skinMaterial);
    wrist.rotation.x = Math.PI / 2;
    this.hand.add(dome, wrist);
    this.hand.scale.set(1.05, 1.3, 1.02);

    this.upper.castShadow = true;
    this.lower.castShadow = true;
    dome.castShadow = true;

    parent.add(this.upper, this.lower, this.hand);

    this.target = new THREE.Vector3();
    this.current = new THREE.Vector3();
    this.elbow = new THREE.Vector3();
    this.handPosition = new THREE.Vector3();
    this.handDirection = new THREE.Vector3();
    this.ready = false;

    this.shoulderCap = new THREE.Mesh(new THREE.IcosahedronGeometry(upperRadius * 1.15, 1), sleeveMaterial);
    this.shoulderCap.position.copy(shoulder);
    this.shoulderCap.castShadow = true;
    parent.add(this.shoulderCap);
  }

  /** Point the hand at a target given in chest-local space. */
  aim(target, dt, speed = 18) {
    if (!this.ready) {
      this.current.copy(target);
      this.ready = true;
    } else {
      dampVec(this.current, target, speed, dt);
    }

    solveTwoBone(
      this.shoulder,
      this.current,
      this.upperLength,
      this.lowerLength,
      this.pole,
      this.elbow,
      this.handPosition,
    );

    placeSegment(this.upper, this.shoulder, this.elbow);
    placeSegment(this.lower, this.elbow, this.handPosition);
    this.hand.position.copy(this.handPosition);

    this.handDirection.subVectors(this.handPosition, this.elbow).normalize();
    if (this.handDirection.lengthSq() > 1e-8) {
      this.hand.quaternion.setFromUnitVectors(UP, this.handDirection);
    }

    this.target.copy(this.current);
    return this.handPosition;
  }

  /** Snap to the next target instead of easing towards it. */
  reset() {
    this.ready = false;
  }
}
