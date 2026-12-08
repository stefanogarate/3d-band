import * as THREE from "three";
import { flat, metal } from "../lib/materials.js";

/** Handheld dynamic mic, origin at the grip, grille towards +Y. */
export function createMicrophone() {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.025, 0.15, 8),
    flat(0x24272e, { roughness: 0.45 }),
  );
  group.add(body);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.006, 4, 12),
    metal(0xcfd5dc, { roughness: 0.4 }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.063;
  group.add(collar);

  const grille = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.036, 1),
    metal(0x9aa1ab, { roughness: 0.55 }),
  );
  grille.position.y = 0.088;
  group.add(grille);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.027, 0.027, 0.03, 8),
    flat(0x3a3f4a),
  );
  band.position.y = -0.03;
  group.add(band);

  group.traverse((object) => {
    if (object.isMesh) object.castShadow = true;
  });

  return group;
}
