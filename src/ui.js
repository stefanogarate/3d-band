import { clamp } from "./lib/math.js";
import { BAR_OPTIONS, STEPS_PER_BAR, TRACKS } from "./show.js";

const MAP = { xMin: -4.2, xMax: 4.2, zMin: -2.6, zMax: 3.1 };
const CELL_W = 14;
const LABEL_W = 126;

export function createUI({ band, show }) {
  const panel = document.querySelector("#panel");
  const toggle = document.querySelector("#panel-toggle");
  const nodesEl = document.querySelector("#stage-nodes");
  const mapEl = document.querySelector("#stage-map");
  const bpmInput = document.querySelector("#bpm");
  const bpmValue = document.querySelector("#bpm-val");
  const resetBtn = document.querySelector("#reset");

  const nodes = new Map();

  /* ---------------- stage map ---------------- */

  for (const key of band.order) {
    const member = band.members[key];
    const node = document.createElement("button");
    node.type = "button";
    node.className = "node";
    node.style.setProperty("--accent", member.cast.accent);
    node.textContent = member.cast.short;
    node.setAttribute("aria-label", `Mover ${member.cast.name}`);
    nodesEl.append(node);
    nodes.set(key, node);
    positionNode(node, member);
    enableDrag(node, key);
  }

  function positionNode(node, member) {
    const nx = (member.targetX - MAP.xMin) / (MAP.xMax - MAP.xMin);
    const nz = (member.targetZ - MAP.zMin) / (MAP.zMax - MAP.zMin);
    node.style.left = `${clamp(nx, 0, 1) * 100}%`;
    node.style.top = `${clamp(nz, 0, 1) * 100}%`;
  }

  function enableDrag(node, key) {
    let dragging = false;

    const move = (event) => {
      if (!dragging) return;
      const rect = mapEl.getBoundingClientRect();
      const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const nz = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      const x = MAP.xMin + nx * (MAP.xMax - MAP.xMin);
      const z = MAP.zMin + nz * (MAP.zMax - MAP.zMin);
      band.place(key, x, z);
      node.style.left = `${nx * 100}%`;
      node.style.top = `${nz * 100}%`;
    };

    const end = () => {
      dragging = false;
      node.classList.remove("dragging");
    };

    node.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      dragging = true;
      node.classList.add("dragging");
      node.setPointerCapture(event.pointerId);
    });
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", end);
    node.addEventListener("pointercancel", end);
  }

  /* ---------------- timeline ---------------- */

  const timelineEl = document.querySelector("#timeline");
  const timelineGrip = document.querySelector("#timeline-grip");
  const timelineBody = document.querySelector("#timeline-body");
  const gridEl = document.querySelector("#timeline-grid");
  const playBtn = document.querySelector("#play");
  const stopBtn = document.querySelector("#stop");
  const posBar = document.querySelector("#pos-bar");
  const posTotal = document.querySelector("#pos-total");
  const barsEl = document.querySelector("#bars-seg");

  const laneTrack = new Map();
  for (const track of TRACKS) {
    for (const lane of track.lanes) laneTrack.set(lane.id, track);
  }

  let cellMap = new Map();
  let summaryMap = new Map();
  let playhead = null;
  let totalSteps = show.totalSteps;
  let lastPlaying = null;
  let followPlayhead = true;

  const barsControl = segmented(
    BAR_OPTIONS.map((value) => [String(value), String(value)]),
    (value) => show.setBars(Number(value)),
  );
  barsControl.el.classList.add("seg-tiny");
  barsControl.select(String(show.bars));
  barsEl.append(barsControl.el);

  show.onChange = (type, detail) => {
    if (type === "bars") {
      barsControl.select(String(show.bars));
      buildGrid();
      update();
    } else if (type === "cells") {
      for (const laneId of detail.laneIds) refreshCell(laneId, detail.step);
    }
  };

  buildGrid();
  syncTransport();

  function buildGrid() {
    totalSteps = show.totalSteps;
    cellMap = new Map();
    summaryMap = new Map();

    gridEl.replaceChildren();
    gridEl.style.setProperty("--cell-w", `${CELL_W}px`);
    gridEl.style.setProperty("--label-w", `${LABEL_W}px`);
    gridEl.style.width = `${LABEL_W + totalSteps * CELL_W}px`;
    gridEl.append(buildRuler());

    for (const track of TRACKS) {
      const member = band.members[track.member];
      gridEl.append(buildTrack(track, member));
    }

    playhead = document.createElement("div");
    playhead.className = "tl-playhead";
    gridEl.append(playhead);

    posTotal.textContent = `/ ${show.bars} compases`;
    renderPlayhead();
  }

  function buildRuler() {
    const row = document.createElement("div");
    row.className = "tl-row tl-ruler";

    const corner = document.createElement("div");
    corner.className = "tl-label tl-corner";
    corner.textContent = "compás";

    const steps = document.createElement("div");
    steps.className = "tl-steps tl-ruler-steps";

    for (let bar = 0; bar < show.bars; bar++) {
      const block = document.createElement("div");
      block.className = "tl-bar";
      block.style.width = `${STEPS_PER_BAR * CELL_W}px`;
      const number = document.createElement("span");
      number.textContent = String(bar + 1);
      block.append(number);
      steps.append(block);
    }

    row.append(corner, steps);
    return row;
  }

  function buildTrack(track, member) {
    const trackEl = document.createElement("div");
    trackEl.className = "tl-track";
    trackEl.style.setProperty("--accent", member.cast.accent);

    const head = document.createElement("div");
    head.className = "tl-row tl-track-head";
    head.tabIndex = 0;
    head.setAttribute("role", "button");
    head.setAttribute("aria-expanded", "true");

    const headLabel = document.createElement("div");
    headLabel.className = "tl-label tl-track-label";
    headLabel.innerHTML = `
      <span class="track-dot"></span>
      <span class="track-name">${track.name}</span>
      <span class="track-chevron">⌄</span>
    `;

    const headLine = document.createElement("div");
    headLine.className = "tl-steps tl-track-line";

    for (let step = 0; step < totalSteps; step++) {
      const mark = document.createElement("span");
      mark.className = "tl-summary";
      mark.dataset.step = String(step);
      headLine.append(mark);
      summaryMap.set(`${track.member}:${step}`, mark);
    }

    head.append(headLabel, headLine);
    trackEl.append(head);

    const collapse = () => {
      const collapsed = trackEl.classList.toggle("collapsed");
      head.setAttribute("aria-expanded", String(!collapsed));
    };
    head.addEventListener("click", collapse);
    head.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        collapse();
      }
    });

    for (const lane of track.lanes) {
      const row = document.createElement("div");
      row.className = "tl-row tl-lane";

      const label = document.createElement("div");
      label.className = "tl-label tl-lane-label";
      label.textContent = lane.label;

      const steps = document.createElement("div");
      steps.className = "tl-steps";

      for (let step = 0; step < totalSteps; step++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "tl-cell";
        if (step % 4 === 0) cell.classList.add("beat");
        if (step % STEPS_PER_BAR === 0) cell.classList.add("barline");
        cell.dataset.lane = lane.id;
        cell.dataset.step = String(step);
        cell.setAttribute("aria-label", `${track.name}, ${lane.label}, paso ${step + 1}`);
        cell.setAttribute("aria-pressed", String(show.cell(lane.id, step)));
        cell.classList.toggle("on", show.cell(lane.id, step));
        cellMap.set(`${lane.id}:${step}`, cell);
        steps.append(cell);
      }

      row.append(label, steps);
      trackEl.append(row);
    }

    for (let step = 0; step < totalSteps; step++) updateSummary(track, step);
    return trackEl;
  }

  function updateSummary(track, step) {
    const mark = summaryMap.get(`${track.member}:${step}`);
    if (!mark) return;
    const on = track.lanes.some((lane) => show.cell(lane.id, step));
    mark.classList.toggle("on", on);
  }

  function refreshCell(laneId, step) {
    const cell = cellMap.get(`${laneId}:${step}`);
    if (!cell) return;
    const on = show.cell(laneId, step);
    cell.classList.toggle("on", on);
    cell.setAttribute("aria-pressed", String(on));

    const track = laneTrack.get(laneId);
    if (track) updateSummary(track, step);
  }

  /* ---------------- painting ---------------- */

  let painting = false;
  let paintValue = true;
  let touchTap = null;

  const paint = (laneId, step, value) => {
    show.setCell(laneId, step, value);
  };

  gridEl.addEventListener("pointerdown", (event) => {
    const cell = event.target.closest?.(".tl-cell");
    if (!cell) return;

    const laneId = cell.dataset.lane;
    const step = Number(cell.dataset.step);

    if (event.pointerType === "touch") {
      touchTap = { x: event.clientX, y: event.clientY, laneId, step };
      return;
    }

    painting = true;
    paintValue = !show.cell(laneId, step);
    paint(laneId, step, paintValue);

    if (event.pointerType === "mouse") event.preventDefault();
  });

  gridEl.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") {
      if (touchTap && Math.hypot(event.clientX - touchTap.x, event.clientY - touchTap.y) > 9) {
        touchTap = null;
      }
      return;
    }
    if (!painting) return;
    const cell = event.target.closest?.(".tl-cell");
    if (!cell) return;
    paint(cell.dataset.lane, Number(cell.dataset.step), paintValue);
  });

  window.addEventListener("pointerup", () => {
    if (touchTap) {
      paint(touchTap.laneId, touchTap.step, !show.cell(touchTap.laneId, touchTap.step));
      touchTap = null;
    }
    painting = false;
  });

  window.addEventListener("pointercancel", () => {
    touchTap = null;
    painting = false;
  });

  /* ---------------- transport ---------------- */

  function syncTransport() {
    const playing = show.playing;
    if (lastPlaying === playing) return;
    lastPlaying = playing;
    playBtn.setAttribute("aria-pressed", String(playing));
    playBtn.querySelector(".ico").textContent = playing ? "❚❚" : "▶";
    playBtn.querySelector(".lbl").textContent = playing ? "Pausa" : "Play";
    timelineEl.classList.toggle("is-playing", playing);
  }

  playBtn.addEventListener("click", () => {
    show.toggle();
    followPlayhead = true;
    syncTransport();
  });

  stopBtn.addEventListener("click", () => {
    show.stop();
    followPlayhead = true;
    syncTransport();
    update();
  });

  timelineBody.addEventListener("pointerdown", () => {
    followPlayhead = false;
  });
  timelineBody.addEventListener(
    "wheel",
    () => {
      followPlayhead = false;
    },
    { passive: true },
  );

  bpmInput.addEventListener("input", () => {
    const value = Number(bpmInput.value);
    show.setBpm(value);
    bpmValue.textContent = String(value);
  });

  resetBtn.addEventListener("click", () => {
    band.resetPlacement();
    for (const key of band.order) {
      const node = nodes.get(key);
      if (node) positionNode(node, band.members[key]);
    }
  });

  /* ---------------- timeline collapse ---------------- */

  timelineGrip.addEventListener("click", () => {
    const collapsed = timelineEl.classList.toggle("collapsed");
    timelineGrip.setAttribute("aria-expanded", String(!collapsed));
  });

  /* ---------------- panel toggle ---------------- */

  function setPanel(open) {
    panel.classList.toggle("collapsed", !open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", () => {
    setPanel(panel.classList.contains("collapsed"));
  });

  if (window.matchMedia("(max-width: 860px)").matches) setPanel(false);

  /* ---------------- keyboard shortcuts ---------------- */

  const isTyping = (target) =>
    target instanceof HTMLElement &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT" ||
      target.isContentEditable);

  window.addEventListener("keydown", (event) => {
    if (isTyping(event.target)) return;
    if (event.code === "Space") {
      event.preventDefault();
      playBtn.click();
    }
  });

  /* ---------------- per-frame ---------------- */

  function renderPlayhead() {
    if (!playhead) return;
    const x = LABEL_W + show.position * totalSteps * CELL_W;
    playhead.style.transform = `translateX(${x}px)`;
  }

  function follow() {
    if (!show.playing || !followPlayhead) return;
    const x = LABEL_W + show.position * totalSteps * CELL_W;
    const left = timelineBody.scrollLeft + LABEL_W;
    const right = timelineBody.scrollLeft + timelineBody.clientWidth;

    if (x > right - 28) {
      timelineBody.scrollLeft = Math.max(0, x - timelineBody.clientWidth * 0.66);
    } else if (x < left + 20) {
      timelineBody.scrollLeft = Math.max(0, x - LABEL_W - 40);
    }
  }

  function update() {
    syncTransport();
    renderPlayhead();
    follow();

    const step = show.step % totalSteps;
    const bar = Math.floor(step / STEPS_PER_BAR) + 1;
    const beat = Math.floor((step % STEPS_PER_BAR) / 4) + 1;
    const text = `${bar}.${beat}`;
    if (text !== posBar.textContent) posBar.textContent = text;
  }

  return { nodes, update };
}

/* ---------------- tiny DOM helpers ---------------- */

function segmented(options, onChange) {
  const el = document.createElement("div");
  el.className = "seg";
  const buttons = options.map(([value, label]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.value = value;
    button.addEventListener("click", () => {
      select(value);
      onChange(value);
    });
    el.append(button);
    return { value, button };
  });

  function select(value) {
    for (const entry of buttons) {
      entry.button.classList.toggle("on", entry.value === value);
    }
  }

  return { el, select };
}
