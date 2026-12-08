import * as THREE from "three";

/** Matte, faceted material — the base look of the whole cast. */
export function flat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    metalness: 0.0,
    flatShading: true,
    ...extra,
  });
}

/** Brushed metal for hardware, strings, stands and cymbals. */
export function metal(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.34,
    metalness: 0.9,
    flatShading: true,
    ...extra,
  });
}

export function glow(color, intensity = 1.6, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.4,
    metalness: 0.1,
    ...extra,
  });
}

export const CAST = {
  guitar: {
    short: "GU",
    name: "Guitarra",
    role: "guitarra líder",
    accent: "#ff8a5c",
    skin: 0xd9a077,
    shirt: 0xb8432f,
    pants: 0x22242f,
    shoe: 0x15171d,
    hair: 0x241a16,
    hairStyle: "short",
    height: 1.0,
  },
  bass: {
    short: "BJ",
    name: "Bajo",
    role: "bajo y coros",
    accent: "#5cb8ff",
    skin: 0x8a5a3c,
    shirt: 0x2b557d,
    pants: 0x1b1e27,
    shoe: 0x121419,
    hair: 0x141210,
    hairStyle: "long",
    height: 1.04,
  },
  keys: {
    short: "TE",
    name: "Teclado",
    role: "sintetizadores",
    accent: "#f2c04b",
    skin: 0xe6bb98,
    shirt: 0xc98f2c,
    pants: 0x2b2c33,
    shoe: 0x14161b,
    hair: 0x5b2f1c,
    hairStyle: "bun",
    height: 0.97,
  },
  drums: {
    short: "BT",
    name: "Batería",
    role: "ritmo",
    accent: "#62d9a5",
    skin: 0xb97a55,
    shirt: 0x35705a,
    pants: 0x1f2431,
    shoe: 0x121418,
    hair: 0x191410,
    hairStyle: "cap",
    cap: 0x2d3a4a,
    height: 1.0,
  },
  vocal: {
    short: "VO",
    name: "Voz",
    role: "voz principal",
    accent: "#d59bff",
    skin: 0xd9a077,
    shirt: 0xd2ccbf,
    pants: 0x1d2029,
    shoe: 0x121419,
    hair: 0x211511,
    hairStyle: "mohawk",
    height: 1.05,
  },
};
