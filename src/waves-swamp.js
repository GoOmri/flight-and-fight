// Stage 2 (Swamp) wave DATA. Same format as src/waves.js (explained there). Positions are logical px on the 240x427 screen.
// Omri (29 Nov 2026): waves enter from the top or upper sides, mostly the top right, and cross over.

const FIRE = (first, every, aim, shots = 1, spread = 0) => ({ first, every, aim, shots, spread });
// a shooter that drops in at x, stops at y for `stop` seconds (shooting), then leaves by the nearer side
const gunner = (x, at, stop, fire, y = 70) =>
  ({ type: 'shooter', n: 1, gap: 0, at, spd: 80, path: [['L', x, -20], ['L', x, y, { stop }], ['L', x < 120 ? -20 : 260, y + 40]], fire });

// the six patterns, all written coming from the right (mirror: true brings them from the left)
const DIAGONAL = (y = 10, end = 320) => [['L', 260, y], ['L', -20, end]];
const SWOOP = [['L', 200, -20], ['L', 200, 150], ['A', 130, 150, 70, 0, 180], ['L', 60, -30]]; // dips and goes back up on the other side
const ARC = [['L', 200, -20], ['L', 200, 110], ['A', 80, 110, 120, 0, 90], ['L', -20, 230]];     // a big curve down and out the other side
const SDIVE = (cx, amp = 50, wave = 200, phase = 0) => [['L', cx, -20], ['SIN', cx, amp, wave, 447, phase]];

export const STAGE2 = [
  { // 1 Diagonal (the first wave always waits stage.firstWaveDelay from config.js)
    start: { after: 'clear', delay: 2 },
    groups: [
      { type: 'grunt', n: 5, gap: 0.5, at: 0, spd: 90, path: DIAGONAL(10, 300), coinEvery: 2 },
      { type: 'grunt', n: 5, gap: 0.5, at: 3.5, spd: 90, path: DIAGONAL(60, 360), coinEvery: 2, drop: 'weapon' }
    ]
  },
  { // 2 Take turns: from the right, then from the left
    start: { after: 'spawnEnd', delay: 5 },
    groups: [
      { type: 'grunt', n: 5, gap: 0.45, at: 0, spd: 95, path: DIAGONAL(20, 280), coinEvery: 2 },
      { type: 'grunt', n: 5, gap: 0.45, at: 2.8, spd: 95, mirror: true, path: DIAGONAL(20, 280), coinEvery: 2, drop: 'weapon' }
    ]
  },
  { // 3 S dive + crate 1
    start: { after: 'spawnEnd', delay: 4 },
    groups: [
      { type: 'zigzag', n: 3, gap: 1.0, at: 0, spd: 70, path: SDIVE(175), coinEvery: 2 },
      { type: 'zigzag', n: 3, gap: 1.0, at: 1.5, spd: 70, path: SDIVE(110), coinEvery: 2, drop: 'weapon' }
    ],
    crate: { at: 2.0, spd: 45, path: [['L', 50, -20], ['L', 50, 447]], hp: 6, coins: 6 }
  },
  { // 4 Stop, shoot, leave
    start: { after: 'spawnEnd', delay: 3 },
    groups: [
      gunner(195, 0, 4, FIRE(0.6, 1.8, 'down'), 75),
      gunner(130, 1.5, 4, FIRE(0.6, 1.8, 'down'), 60),
      { type: 'grunt', n: 5, gap: 0.5, at: 3.0, spd: 90, path: DIAGONAL(40, 330), coinEvery: 2, drop: 'weapon' }
    ]
  },
  { // 5 Swoop
    start: { after: 'spawnEnd', delay: 4 },
    groups: [
      { type: 'grunt', n: 7, gap: 0.45, at: 0, spd: 105, path: SWOOP, coinEvery: 3, drop: 'weapon' },
      gunner(60, 1.0, 5, FIRE(0.8, 1.6, 'player'), 55)
    ]
  },
  { // 6 Big arc and guards + crate 2
    start: { after: 'spawnEnd', delay: 6 },
    groups: [
      { type: 'zigzag', n: 3, gap: 0.9, at: 0, spd: 80, path: ARC, coinEvery: 2 },
      { type: 'zigzag', n: 3, gap: 0.9, at: 2.5, spd: 80, mirror: true, path: ARC, coinEvery: 2 },
      { ...gunner(215, 1.5, 4.5, FIRE(0.8, 1.8, 'player'), 60), drop: 'heart' },
      { ...gunner(25, 3.0, 4.5, FIRE(0.8, 1.8, 'player'), 60), drop: 'weapon' }
    ],
    crate: { at: 0.5, spd: 40, path: [['L', 190, -20], ['L', 190, 447]], hp: 6, coins: 6 }
  },
  { // 7 Three gunners over S dives
    start: { after: 'spawnEnd', delay: 6 },
    groups: [
      gunner(200, 0, 4.5, FIRE(0.6, 2.0, 'down')),
      gunner(120, 0.8, 4.5, FIRE(0.6, 1.6, 'player')),
      gunner(40, 1.6, 4.5, FIRE(0.6, 2.0, 'down')),
      { type: 'zigzag', n: 6, gap: 0.8, at: 2.0, spd: 75, path: SDIVE(150, 60), coinEvery: 2, drop: 'weapon' }
    ]
  },
  { // 8 Swoops from both sides
    start: { after: 'spawnEnd', delay: 5 },
    groups: [
      { type: 'grunt', n: 6, gap: 0.6, at: 0, spd: 110, path: SWOOP, coinEvery: 3 },
      { type: 'grunt', n: 6, gap: 0.6, at: 3.0, spd: 110, mirror: true, path: SWOOP, coinEvery: 3, drop: 'weapon' }
    ]
  },
  { // 9 Gauntlet
    start: { after: 'spawnEnd', delay: 3 },
    groups: [
      { type: 'grunt', n: 5, gap: 0.5, at: 0, spd: 110, path: DIAGONAL(10, 300), coinEvery: 3 },
      { type: 'zigzag', n: 3, gap: 0.8, at: 2.0, spd: 85, path: ARC, coinEvery: 2 },
      { type: 'zigzag', n: 3, gap: 0.8, at: 2.0, spd: 85, mirror: true, path: ARC, coinEvery: 2 },
      { ...gunner(170, 3.0, 5, FIRE(0.8, 1.4, 'player'), 60), drop: 'heart' },
      gunner(70, 3.0, 5, FIRE(0.8, 1.4, 'player'), 60),
      { type: 'grunt', n: 6, gap: 0.35, at: 7.0, spd: 130, path: DIAGONAL(80, 340), coinEvery: 3, drop: 'weapon' }
    ]
  },
  { // 10 Last rush (crate 3 falls during the calm before it)
    start: { after: 'clear', delay: 4 },
    groups: [
      gunner(200, 0, 5.5, FIRE(0.6, 1.5, 'down')),
      gunner(120, 0.6, 5.5, FIRE(1.0, 2.2, 'player', 3, 20)),
      gunner(40, 1.2, 5.5, FIRE(0.6, 1.5, 'down')),
      { type: 'zigzag', n: 4, gap: 0.8, at: 1.5, spd: 85, path: SDIVE(170, 55, 220, 0), coinEvery: 2 },
      { type: 'zigzag', n: 4, gap: 0.8, at: 1.5, spd: 85, path: SDIVE(70, 55, 220, 180), coinEvery: 2 },
      { type: 'grunt', n: 6, gap: 0.5, at: 5.0, spd: 115, path: SWOOP, coinEvery: 3 },
      { type: 'grunt', n: 6, gap: 0.5, at: 8.0, spd: 115, mirror: true, path: SWOOP, coinEvery: 3 },
      { type: 'grunt', n: 5, gap: 0.3, at: 12.0, spd: 150, path: DIAGONAL(10, 300), coinEvery: 2 },
      { type: 'grunt', n: 5, gap: 0.3, at: 12.8, spd: 150, mirror: true, path: DIAGONAL(10, 300), coinEvery: 2, drop: 'weapon' }
    ],
    crate: { at: 'clear', spd: 40, path: [['L', 120, -20], ['L', 120, 447]], hp: 10, coins: 10 }
  }
];
