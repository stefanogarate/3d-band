import * as THREE from "three";
import { createStage } from "./stage.js";
import { Band } from "./band.js";
import { Show } from "./show.js";
import { createUI } from "./ui.js";

const canvas = document.querySelector("#scene");
const stage = createStage(canvas);
const band = new Band(stage.scene);
const show = new Show(band);

const ui = createUI({ band, show });

const timer = new THREE.Timer();
timer.connect(document);

let elapsed = 0;

function frame() {
  timer.update();
  const dt = Math.min(timer.getDelta(), 0.05);
  elapsed += dt;

  show.update(dt);
  band.update(dt, elapsed, show.bpm, show.playing);
  ui.update();
  stage.controls.update();
  stage.render();
}

stage.renderer.setAnimationLoop(frame);
window.addEventListener("resize", () => stage.resize());

// expose for tinkering from the console
window.band = band;
window.show = show;
window.stage = stage;
