// The world of Skyward Post: seven floating isles above a sea of cloud,
// joined by rope bridges, each with its own landmark and keeper.
// Coordinates are world pixels; y grows downward, an island's y is its grassy top.

// The isles are spread wide with gentle height steps, so every rope
// bridge is a walkable slope rather than a cliff.
export const WORLD = {
  left: -3100,
  right: 4900,
  cloudSeaY: 980,
  fallY: 1180,
};

export const ISLANDS = [
  {
    id: 'roost', name: "Postmaster's Roost", x: -2400, y: 440, w: 450,
    landmark: 'postoffice', grass: '#7fae5a', rock: '#6b5570',
    blurb: 'Where every letter in the sky begins its journey.',
  },
  {
    id: 'emberlight', name: 'Emberlight', x: -1250, y: 340, w: 370,
    landmark: 'lighthouse', grass: '#8cb45e', rock: '#71597a',
    blurb: 'Its lamp has never once gone out. Keeper Ilo sees to that.',
  },
  {
    id: 'market', name: 'Market of Winds', x: -50, y: 470, w: 540,
    landmark: 'market', grass: '#93b95f', rock: '#66506e',
    blurb: 'Stalls that only open when the wind is feeling generous.',
  },
  {
    id: 'bellspire', name: 'Bellspire', x: 1150, y: 350, w: 350,
    landmark: 'belltower', grass: '#84b261', rock: '#6e5578',
    blurb: 'The bell rings the hours for every isle in earshot.',
  },
  {
    id: 'cloudgardens', name: 'Cloudgardens', x: 2250, y: 460, w: 470,
    landmark: 'garden', grass: '#6fae62', rock: '#5f4c6c',
    blurb: 'Rain is caught in nets and poured, politely, on the roses.',
  },
  {
    id: 'tinker', name: 'Tinker Dock', x: 3350, y: 360, w: 430,
    landmark: 'dock', grass: '#8aab5c', rock: '#6a5266',
    blurb: 'If it flies, Brann has probably already fixed it twice.',
  },
  {
    id: 'starwatch', name: 'Starwatch', x: 4350, y: 270, w: 370,
    landmark: 'observatory', grass: '#7aa85e', rock: '#5c4a72',
    blurb: 'The highest grass in the sky, and the clearest night.',
  },
];

export function islandById(id) {
  return ISLANDS.find((isle) => isle.id === id);
}

// Rope bridges join neighbouring isles; endpoints sit just inside each rim.
export const BRIDGES = [
  ['roost', 'emberlight'],
  ['emberlight', 'market'],
  ['market', 'bellspire'],
  ['bellspire', 'cloudgardens'],
  ['cloudgardens', 'tinker'],
  ['tinker', 'starwatch'],
].map(([a, b]) => {
  const A = islandById(a);
  const B = islandById(b);
  return {
    a, b,
    x1: A.x + A.w - 26, y1: A.y - 6,
    x2: B.x - B.w + 26, y2: B.y - 6,
    sag: 52,
  };
});

export function bridgePoint(bridge, t) {
  const x = bridge.x1 + (bridge.x2 - bridge.x1) * t;
  const y = bridge.y1 + (bridge.y2 - bridge.y1) * t + Math.sin(Math.PI * t) * bridge.sag;
  return { x, y };
}

// The walkable surface height at world x, or null over open sky.
// Islands are gently domed; bridges sag in the middle.
export function groundAt(x) {
  let best = null;
  for (const isle of ISLANDS) {
    const dx = x - isle.x;
    if (Math.abs(dx) <= isle.w) {
      const dome = 16 * (1 - (dx / isle.w) * (dx / isle.w));
      const y = isle.y - dome;
      if (best === null || y < best.y) best = { y, island: isle.id, bridge: null };
    }
  }
  for (const bridge of BRIDGES) {
    if (x >= bridge.x1 && x <= bridge.x2) {
      const t = (x - bridge.x1) / (bridge.x2 - bridge.x1);
      const p = bridgePoint(bridge, t);
      if (best === null || p.y < best.y) best = { y: p.y, island: null, bridge };
    }
  }
  return best;
}

export function nearestIsland(x) {
  let best = ISLANDS[0];
  let bestDist = Infinity;
  for (const isle of ISLANDS) {
    const d = Math.abs(x - isle.x);
    if (d < bestDist) { bestDist = d; best = isle; }
  }
  return best;
}

// Deterministic pseudo-random from a seed, so scenery is identical every visit.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Scenery scatter per island: pines, rocks, grass tufts, flowers, lamps.
// Generated once from fixed seeds; positions are offsets from the island centre.
export function islandScenery(isle, index) {
  const rnd = seeded(1234 + index * 777);
  const pines = [];
  const rocks = [];
  const tufts = [];
  const flowers = [];
  const lamps = [];
  const pineCount = 5 + Math.floor(rnd() * 4);
  for (let i = 0; i < pineCount; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    pines.push({
      dx: side * (isle.w * (0.45 + rnd() * 0.45)),
      h: 74 + rnd() * 66,
      lean: (rnd() - 0.5) * 0.08,
    });
  }
  for (let i = 0; i < 6; i++) {
    rocks.push({ dx: (rnd() * 2 - 1) * isle.w * 0.9, r: 7 + rnd() * 15 });
  }
  for (let i = 0; i < 46; i++) {
    tufts.push({ dx: (rnd() * 2 - 1) * isle.w * 0.96, h: 8 + rnd() * 10, sway: rnd() * 6.28 });
  }
  for (let i = 0; i < 26; i++) {
    flowers.push({
      dx: (rnd() * 2 - 1) * isle.w * 0.92,
      hue: ['#ffd166', '#ff8fab', '#f4f1de', '#c77dff'][Math.floor(rnd() * 4)],
    });
  }
  lamps.push({ dx: -isle.w + 54 }, { dx: isle.w - 54 });
  return { pines, rocks, tufts, flowers, lamps };
}

// Distant silhouette isles for parallax layers.
export function distantIsles(layer) {
  const rnd = seeded(900 + layer * 131);
  const list = [];
  for (let i = 0; i < 9; i++) {
    list.push({
      x: -3200 + i * 900 + rnd() * 420,
      y: 60 + rnd() * 340,
      w: 105 + rnd() * 165,
      depth: 85 + rnd() * 125,
      tower: rnd() < 0.4,
    });
  }
  return list;
}
