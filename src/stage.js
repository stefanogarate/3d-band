import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { flat, metal } from "./lib/materials.js";

const BLOOM = false;

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07080d);
  scene.fog = new THREE.FogExp2(0x07080d, 0.032);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(
    36,
    window.innerWidth / window.innerHeight,
    0.1,
    80,
  );
  camera.position.set(0.65, 2.9, 8.55);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0.35, 1.22, 0.45);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 4.2;
  controls.maxDistance = 26;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minAzimuthAngle = -1.15;
  controls.maxAzimuthAngle = 1.15;
  controls.update();

  /* ---------------- stage ---------------- */

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(5.25, 5.45, 0.22, 56),
    flat(0x171a22, { roughness: 0.62, metalness: 0.18 }),
  );
  platform.position.y = -0.11;
  platform.receiveShadow = true;
  scene.add(platform);

  const edgeLight = new THREE.Mesh(
    new THREE.TorusGeometry(5.24, 0.016, 6, 90),
    new THREE.MeshBasicMaterial({ color: 0xffb066 }),
  );
  edgeLight.rotation.x = Math.PI / 2;
  edgeLight.position.y = 0.005;
  scene.add(edgeLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(34, 48),
    flat(0x090a0f, { roughness: 0.95 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.225;
  floor.receiveShadow = true;
  scene.add(floor);

  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 16),
    flat(0x0a0c13, { roughness: 1 }),
  );
  backdrop.position.set(0, 6, -8.5);
  scene.add(backdrop);

  // big neon ring behind the drummer
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.02, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xff7a45 }),
  );
  ring.position.set(0, 2.4, -7.4);
  scene.add(ring);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(3.15, 0.008, 6, 96),
    new THREE.MeshBasicMaterial({ color: 0x3f7dff }),
  );
  ring2.position.set(0, 2.4, -7.8);
  scene.add(ring2);

  // vertical light bars on the back wall
  const barColors = [0xff3d6e, 0xffb066, 0x3fd8ff];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const distance = 3.4 + Math.floor(i / 2) * 1.25;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 2.6 + (i % 3) * 0.7, 0.05),
      new THREE.MeshBasicMaterial({ color: barColors[i % 3] }),
    );
    bar.position.set(side * distance, 3.4, -8.2);
    scene.add(bar);
  }

  /* ---------------- amps + monitors ---------------- */

  scene.add(makeAmpStack(-3.85, -2.55, 0.35));
  scene.add(makeAmpStack(3.75, -2.65, -0.3));

  for (const side of [-1, 1]) {
    const wedge = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.34, 0.46),
      flat(0x181b22, { roughness: 0.8 }),
    );
    wedge.position.set(side * 2.95, 0.16, 2.2);
    wedge.rotation.x = -0.42;
    wedge.rotation.y = side * 0.16;
    wedge.castShadow = true;
    scene.add(wedge);

    const grille = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.26, 0.02),
      flat(0x2b303b, { roughness: 1 }),
    );
    grille.position.set(0, 0.04, 0.235);
    wedge.add(grille);

    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.012, 0.012),
      new THREE.MeshBasicMaterial({ color: 0xffa860 }),
    );
    led.position.set(-0.22, -0.03, 0.247);
    wedge.add(led);
  }

  /* ---------------- lights ---------------- */

  const hemi = new THREE.HemisphereLight(0x5a6a92, 0x0a0908, 0.6);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffd7b0, 1.75);
  key.position.set(4.5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -7.5;
  key.shadow.camera.right = 7.5;
  key.shadow.camera.top = 7.5;
  key.shadow.camera.bottom = -7.5;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 28;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x7f9dff, 0.8);
  fill.position.set(-6, 4.5, 5);
  scene.add(fill);

  const rimMagenta = new THREE.PointLight(0xff2f7a, 90, 22, 1.6);
  rimMagenta.position.set(-5.4, 3.1, -3.6);
  scene.add(rimMagenta);

  const rimCyan = new THREE.PointLight(0x2fb8ff, 80, 22, 1.6);
  rimCyan.position.set(5.4, 3.4, -3.4);
  scene.add(rimCyan);

  const singerSpot = new THREE.SpotLight(0xffe0b8, 42, 16, 0.55, 0.65, 1.4);
  singerSpot.position.set(0, 7.2, 3.6);
  singerSpot.target.position.set(0, 1.1, 2.1);
  scene.add(singerSpot, singerSpot.target);

  const drumSpot = new THREE.SpotLight(0x9fd8ff, 34, 15, 0.5, 0.7, 1.4);
  drumSpot.position.set(0.4, 6.8, -2.6);
  drumSpot.target.position.set(0.2, 0.9, -1.6);
  scene.add(drumSpot, drumSpot.target);

  /* ---------------- post ---------------- */

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new OutputPass());

  /* ---------------- loop helpers ---------------- */

  const view = {
    landscape: { fov: 36, position: new THREE.Vector3(0.65, 2.9, 8.55), target: new THREE.Vector3(0.35, 1.22, 0.45) },
    portrait: { fov: 48, position: new THREE.Vector3(-0.35, 3.4, 14.2), target: new THREE.Vector3(-0.55, 1.05, 0.35) },
  };
  let layout = "";

  function applyLayout() {
    const next = window.innerWidth / window.innerHeight < 0.95 ? "portrait" : "landscape";
    if (next === layout) return;
    layout = next;
    const view_ = view[next];
    camera.fov = view_.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(view_.position);
    controls.target.copy(view_.target);
    controls.update();
  }

  applyLayout();

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer.setSize(width, height);
    applyLayout();
  }

  function render() {
    if (BLOOM) composer.render();
    else renderer.render(scene, camera);
  }

  return { scene, camera, renderer, composer, controls, resize, render };
}

function makeAmpStack(x, z, rotation) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;

  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.02, 0.46),
    flat(0x15171d, { roughness: 0.9 }),
  );
  cabinet.position.y = 0.51;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.86, 0.02),
    flat(0x23262e, { roughness: 1 }),
  );
  grille.position.set(0, 0.53, 0.235);
  group.add(grille);

  for (const side of [-1, 1]) {
    const speaker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.02, 16),
      flat(0x101216, { roughness: 1 }),
    );
    speaker.rotation.x = Math.PI / 2;
    speaker.position.set(side * 0.2, 0.53, 0.245);
    group.add(speaker);
  }

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.3, 0.44),
    flat(0x191c23, { roughness: 0.8 }),
  );
  head.position.y = 1.17;
  head.castShadow = true;
  group.add(head);

  const face = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.09, 0.02),
    flat(0xb99a5f, { roughness: 0.5, metalness: 0.3 }),
  );
  face.position.set(0, 1.17, 0.225);
  group.add(face);

  for (let i = 0; i < 5; i++) {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.014, 8),
      metal(0x1b1b1b, { roughness: 0.4 }),
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(-0.28 + i * 0.14, 1.17, 0.24);
    group.add(knob);
  }

  return group;
}
