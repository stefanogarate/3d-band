/**
 * Programmable 16th-note timeline.
 *
 * Every member owns a track made of lanes:
 *   - exclusive lanes (frets, keyboard section, vocal mode) hold a state
 *   - hit lanes (strum, keys, drums) fire an action on the step they occupy
 *
 * Playback walks the grid from left to right and loops.
 */

export const STEPS_PER_BAR = 16;
export const BAR_OPTIONS = [4, 8, 16];

export const TRACKS = [
  {
    member: "guitar",
    name: "Guitarra",
    lanes: [
      { id: "guitar.fret.near", label: "Cerca", group: "guitar.fret", value: "near" },
      { id: "guitar.fret.mid", label: "Media", group: "guitar.fret", value: "mid" },
      { id: "guitar.fret.far", label: "Lejos", group: "guitar.fret", value: "far" },
      { id: "guitar.strum", label: "Púa", hit: (band) => band.guitar.strum() },
    ],
  },
  {
    member: "bass",
    name: "Bajo",
    lanes: [
      { id: "bass.fret.near", label: "Cerca", group: "bass.fret", value: "near" },
      { id: "bass.fret.mid", label: "Media", group: "bass.fret", value: "mid" },
      { id: "bass.fret.far", label: "Lejos", group: "bass.fret", value: "far" },
      { id: "bass.strum", label: "Rasgueo", hit: (band) => band.bass.strum() },
    ],
  },
  {
    member: "keys",
    name: "Teclado",
    lanes: [
      { id: "keys.section.left", label: "Izq.", group: "keys.section", value: "left" },
      { id: "keys.section.mid", label: "Medio", group: "keys.section", value: "mid" },
      { id: "keys.section.right", label: "Der.", group: "keys.section", value: "right" },
      { id: "keys.play", label: "Tocar", hit: (band, show) => band.keys.play(show.state["keys.section"]) },
    ],
  },
  {
    member: "drums",
    name: "Batería",
    lanes: [
      { id: "drums.kick", label: "Bombo", hit: (band) => band.drums.hit("kick") },
      { id: "drums.snare", label: "Caja", hit: (band) => band.drums.hit("snare") },
      { id: "drums.hihat", label: "Charles", hit: (band) => band.drums.hit("hihat") },
      { id: "drums.crash", label: "Crash", hit: (band) => band.drums.hit("crash") },
    ],
  },
  {
    member: "vocal",
    name: "Voz",
    lanes: [
      { id: "vocal.normal", label: "Normal", group: "vocal.mode", value: "normal" },
      { id: "vocal.scream", label: "Grito", group: "vocal.mode", value: "scream" },
      { id: "vocal.growl", label: "Gutural", group: "vocal.mode", value: "growl" },
    ],
  },
];

const GROUPS = [
  { id: "guitar.fret", fallback: "near", apply: (band, value) => band.guitar.fret(value) },
  { id: "bass.fret", fallback: "near", apply: (band, value) => band.bass.fret(value) },
  { id: "keys.section", fallback: "mid", apply: (band, value) => band.keys.setSection(value) },
  { id: "vocal.mode", fallback: "normal", apply: (band, value) => band.vocal.mode(value) },
];

const LANES = TRACKS.flatMap((track) =>
  track.lanes.map((lane) => ({ ...lane, track: track.member })),
);
const LANE_BY_ID = new Map(LANES.map((lane) => [lane.id, lane]));
const GROUP_BY_ID = new Map(GROUPS.map((group) => [group.id, group]));
const HIT_LANES = LANES.filter((lane) => typeof lane.hit === "function");

const LANES_BY_GROUP = new Map(GROUPS.map((group) => [group.id, []]));
for (const lane of LANES) {
  if (lane.group) LANES_BY_GROUP.get(lane.group)?.push(lane);
}

/** The original 8-bar demo, used to seed the grid. */
const DEMO = [
  {
    guitar: { fret: "near", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "near", pattern: "x...x...x...x..." },
    keys: { section: "mid", pattern: "..x...x...x...x." },
    drums: {
      kick: "x.......x.......",
      snare: "....x.......x...",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "",
    },
    vocal: "normal",
  },
  {
    guitar: { fret: "near", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "near", pattern: "x...x...x...x..." },
    keys: { section: "mid", pattern: "..x...x...x...x." },
    drums: {
      kick: "x.......x.....x.",
      snare: "....x.......x.x.",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "",
    },
    vocal: "normal",
  },
  {
    guitar: { fret: "mid", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "mid", pattern: "x..x..x...x..x.." },
    keys: { section: "left", pattern: "x...x...x...x..." },
    drums: {
      kick: "x.....x.x.......",
      snare: "....x.......x...",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "x...............",
    },
    vocal: "scream",
  },
  {
    guitar: { fret: "mid", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "mid", pattern: "x..x..x...x..x.." },
    keys: { section: "left", pattern: "x...x...x...x..x" },
    drums: {
      kick: "x.....x.x.....x.",
      snare: "....x.......x..x",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "",
    },
    vocal: "scream",
  },
  {
    guitar: { fret: "far", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "far", pattern: "x.x.x.x.x.x.x.x." },
    keys: { section: "right", pattern: "x.x.x.x.x.x.x.x." },
    drums: {
      kick: "x..x..x...x..x..",
      snare: "....x.......x...",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "x...............",
    },
    vocal: "growl",
  },
  {
    guitar: { fret: "far", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "far", pattern: "x.x.x.x.x.x.x.x." },
    keys: { section: "right", pattern: "x.x.x.x.x.x.x.x." },
    drums: {
      kick: "x..x..x...x..x..",
      snare: "....x.......x..x",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "",
    },
    vocal: "growl",
  },
  {
    guitar: { fret: "far", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "far", pattern: "x..x..x...x..x.." },
    keys: { section: "mid", pattern: "x...x...x...x..." },
    drums: {
      kick: "x...x...x...x...",
      snare: "....x.......x...",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "x...............",
    },
    vocal: "normal",
  },
  {
    guitar: { fret: "far", pattern: "x.x.x.x.x.x.x.x." },
    bass: { fret: "far", pattern: "x.x.x.x.x.x.x.x." },
    keys: { section: "right", pattern: "x.x.x.x.x.x.x.x." },
    drums: {
      kick: "x...x...x.x.x.x.",
      snare: "....x.......xxxx",
      hat: "x.x.x.x.x.x.x.x.",
      crash: "x.......x.......",
    },
    vocal: "scream",
  },
];

const beat = (pattern, index) => pattern[index] === "x";

export class Show {
  constructor(band) {
    this.band = band;
    this.bpm = 112;
    this.playing = false;
    this.started = false;
    this.bars = 8;
    this.step = 0;
    this.accum = 0;
    this.onChange = null;

    this.state = {};
    for (const group of GROUPS) this.state[group.id] = group.fallback;

    this.data = new Map();
    this.allocate();
    this.seed();
  }

  get totalSteps() {
    return this.bars * STEPS_PER_BAR;
  }

  get stepDuration() {
    return 60 / this.bpm / 4;
  }

  /** Smooth playhead position in the 0..1 range. */
  get position() {
    const within = Math.min(this.accum / this.stepDuration, 0.999);
    return (this.step + within) / this.totalSteps;
  }

  allocate() {
    for (const lane of LANES) {
      this.data.set(lane.id, new Uint8Array(this.totalSteps));
    }
  }

  seed() {
    for (const array of this.data.values()) array.fill(0);

    for (let barIndex = 0; barIndex < this.bars; barIndex++) {
      const bar = DEMO[barIndex % DEMO.length];
      const base = barIndex * STEPS_PER_BAR;

      this.setRaw(`guitar.fret.${bar.guitar.fret}`, base);
      this.setRaw(`bass.fret.${bar.bass.fret}`, base);
      this.setRaw(`keys.section.${bar.keys.section}`, base);
      this.setRaw(`vocal.${bar.vocal}`, base);

      for (let step = 0; step < STEPS_PER_BAR; step++) {
        if (beat(bar.guitar.pattern, step)) this.setRaw("guitar.strum", base + step);
        if (beat(bar.bass.pattern, step)) this.setRaw("bass.strum", base + step);
        if (beat(bar.keys.pattern, step)) this.setRaw("keys.play", base + step);

        if (beat(bar.drums.kick, step)) this.setRaw("drums.kick", base + step);
        if (beat(bar.drums.snare, step)) this.setRaw("drums.snare", base + step);
        if (beat(bar.drums.hat, step)) this.setRaw("drums.hihat", base + step);
        if (beat(bar.drums.crash, step)) this.setRaw("drums.crash", base + step);
      }
    }
  }

  setRaw(laneId, step, value = 1) {
    const array = this.data.get(laneId);
    if (array) array[step] = value;
  }

  cell(laneId, step) {
    return this.data.get(laneId)?.[step] === 1;
  }

  /** Turn a cell on or off. Exclusive groups clear their siblings at that step. */
  setCell(laneId, step, on) {
    const lane = LANE_BY_ID.get(laneId);
    const array = this.data.get(laneId);
    if (!lane || !array || step < 0 || step >= this.totalSteps) return [];

    const changed = [];
    if (on && lane.group) {
      for (const sibling of LANES_BY_GROUP.get(lane.group) ?? []) {
        const other = this.data.get(sibling.id);
        if (other?.[step]) {
          other[step] = 0;
          changed.push(sibling.id);
        }
      }
    }

    const next = on ? 1 : 0;
    if (array[step] !== next) {
      array[step] = next;
      changed.push(laneId);
    }

    if (this.playing && step === this.step) this.applyStateAt(step);

    const laneIds = [...new Set(changed)];
    if (laneIds.length && this.onChange) {
      this.onChange("cells", { step, laneIds });
    }
    return laneIds;
  }

  toggleCell(laneId, step) {
    return this.setCell(laneId, step, !this.cell(laneId, step));
  }

  setBars(bars) {
    const next = BAR_OPTIONS.includes(bars) ? bars : 8;
    if (next === this.bars) return false;

    const oldTotal = this.totalSteps;
    const newTotal = next * STEPS_PER_BAR;
    for (const lane of LANES) {
      const old = this.data.get(lane.id);
      const resized = new Uint8Array(newTotal);
      if (newTotal >= oldTotal) {
        for (let i = 0; i < newTotal; i++) resized[i] = old[i % oldTotal];
      } else {
        resized.set(old.subarray(0, newTotal));
      }
      this.data.set(lane.id, resized);
    }

    this.bars = next;
    if (this.step >= newTotal) {
      this.step = 0;
      this.accum = 0;
    }
    if (this.playing) this.applyStateAt(this.step);
    if (this.onChange) this.onChange("bars");
    return true;
  }

  findState(groupId, step) {
    const lanes = LANES_BY_GROUP.get(groupId) ?? [];
    const total = this.totalSteps;
    for (let back = 0; back < total; back++) {
      const index = (step - back + total) % total;
      for (const lane of lanes) {
        if (this.data.get(lane.id)[index]) return lane.value;
      }
    }
    return GROUP_BY_ID.get(groupId)?.fallback ?? null;
  }

  applyStateAt(step, force = false) {
    for (const group of GROUPS) {
      const value = this.findState(group.id, step);
      if (value == null) continue;
      if (!force && this.state[group.id] === value) continue;
      this.state[group.id] = value;
      group.apply(this.band, value);
    }
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    if (!this.started) {
      this.started = true;
      this.step = 0;
      this.accum = this.stepDuration;
    }
    this.applyStateAt(this.step, true);
  }

  pause() {
    this.playing = false;
  }

  stop() {
    this.playing = false;
    this.started = false;
    this.step = 0;
    this.accum = 0;
    for (const group of GROUPS) this.state[group.id] = group.fallback;
    this.band.restPose();
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
    return this.playing;
  }

  setBpm(value) {
    this.bpm = Math.min(168, Math.max(70, value));
  }

  update(dt) {
    if (!this.playing) return;
    const stepDuration = this.stepDuration;
    this.accum += Math.min(dt, 0.12);

    let guard = 0;
    while (this.accum >= stepDuration && guard++ < 8) {
      this.accum -= stepDuration;
      this.tick();
    }
  }

  tick() {
    const step = this.step;
    this.applyStateAt(step);

    for (const lane of HIT_LANES) {
      if (this.data.get(lane.id)[step]) lane.hit(this.band, this);
    }

    this.step = (step + 1) % this.totalSteps;
  }
}
