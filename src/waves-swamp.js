// Stage 2 (Swamp) wave DATA. Same format as src/waves.js (explained there). Positions are logical px on the 240x427 screen.
// Omri (29 Nov 2026): waves enter from the top or upper sides, many straight from the top. After play tests: calmer (at most
// two groups at a time), the same enemy never twice in a row, the slime (first, alone) instead of the skull. Waves from the sides stay in the mix.
// The names of the wave shapes are in DESIGN.md ("Wave vocabulary").

const FIRE = (first, every, aim, shots = 1, spread = 0) => ({ first, every, aim, shots, spread });
// a shooter that drops in at x, stops at y for `stop` seconds (shooting), then leaves by the nearer side
const gunner = (x, at, stop, fire, y = 70) =>
  ({ type: 'shooter', n: 1, gap: 0, at, spd: 80, path: [['L', x, -20], ['L', x, y, { stop }], ['L', x < 120 ? -20 : 260, y + 40]], fire });

const DIAGONAL = (y = 10, end = 320) => [['L', 260, y], ['L', -20, end]]; // from the upper right (mirror: true = upper left)
const SWOOP = [['L', 200, -20], ['L', 200, 150], ['A', 130, 150, 70, 0, 180], ['L', 60, -30]]; // dips and goes back up on the other side
const SDIVE = (cx, phase = 0) => [['L', cx, -20], ['SIN', cx, 50, 200, 447, phase]];
// a line of bats from a side
const SIDE = (at, extra = {}) => ({ type: 'grunt', n: 5, gap: 0.5, at, spd: 90, path: DIAGONAL(20, 280), coinEvery: 1, ...extra });

// bats
const COLUMN = (x, at, n = 4, extra = {}) => ({ type: 'grunt', n, gap: 0.6, at, spd: 90, path: [['L', x, -20], ['L', x, 447]], coinEvery: 1, ...extra });
// a V: 5 bats at the same speed; the ones further out start higher, so the shape holds. `drop` goes on the last one.
const VEE = (at, cx = 120, drop = null) => [0, -1, 1, -2, 2].map((k, i) => {
  const x = cx + k * 34;
  return { type: 'grunt', n: 1, gap: 0, at, spd: 85, path: [['L', x, -20 - Math.abs(k) * 28], ['L', x, 447]], coinEvery: 1, ...(drop && i === 4 ? { drop } : {}) };
});
// ghosts: a snake down the middle
const SNAKE = (at, n = 6, extra = {}) => ({ type: 'zigzag', n, gap: 0.6, at, spd: 70, path: [['L', 120, -20], ['SIN', 120, 70, 240, 447, 0]], coinEvery: 2, ...extra });
// the slime: sits on the ground (its speed is the ground's), lobs goo at where she is
const GOO = { first: 1.2, every: 3.2, goo: true };
const slime = (x, at, extra = {}) => ({ type: 'slime', n: 1, gap: 0, at, spd: 40, path: [['L', x, -20], ['L', x, 447]], fire: GOO, ...extra });
const LEFT = 55, RIGHT = 185;

// the mini-boss: five slimes in a cross (three up and down, one each side of the middle one). `mini`: they throw as one (src/miniboss.js)
const CROSS = [[120, -30], [65, -80], [120, -80], [175, -80], [120, -130]].map(([x, y]) =>
  ({ type: 'slime', n: 1, gap: 0, at: 0, spd: 40, mini: true, path: [['L', x, y], ['L', x, 447]] }));

// Waves 1-6 teach goo, bats and ghosts and end with the mini-boss; 7 teaches the wisps; 8-11 twist and combine (4 Dec).
export const STAGE2 = [
  { // 1 One slime alone, so its goo can be learned (the first wave always waits stage.firstWaveDelay from config.js)
    start: { after: 'clear', delay: 2 },
    groups: [slime(LEFT, 0, { drop: 'weapon' })]
  },
  { // 2 Bats: Columns
    start: { after: 'clear', delay: 2 },
    groups: [COLUMN(70, 0), COLUMN(170, 2.0, 4, { drop: 'weapon' })]
  },
  { // 3 Ghosts: Snake + crate 1
    start: { after: 'spawnEnd', delay: 5 },
    groups: [SNAKE(0, 6, { drop: 'weapon' })],
    crate: { at: 1.0, spd: 45, path: [['L', 40, -20], ['L', 40, 447]], hp: 6, coins: 6 }
  },
  { // 4 Bats: Take turns (side sweep from the right, then from the left)
    start: { after: 'spawnEnd', delay: 2 }, // overlaps the wave before
    groups: [SIDE(0), SIDE(3.2, { mirror: true, drop: 'weapon' })]
  },
  { // 5 A slime on the right, ghosts: S dive
    start: { after: 'spawnEnd', delay: 2.5 }, // overlaps the wave before
    groups: [
      slime(RIGHT, 0),
      { type: 'zigzag', n: 3, gap: 1.0, at: 3.0, spd: 70, path: SDIVE(90), coinEvery: 2, drop: 'weapon' }
    ]
  },
  { // 6 MINI-BOSS: the cross of slimes, alone
    start: { after: 'clear', delay: 2 },
    groups: CROSS
  },
  { // 7 Stop-and-shoot: three wisps + crate 2
    start: { after: 'clear', delay: 1.5 },
    groups: [
      { ...gunner(190, 0, 4, FIRE(0.8, 2.0, 'player'), 60), drop: 'heart' },
      gunner(50, 1.5, 4, FIRE(0.8, 2.0, 'player'), 60),
      { ...gunner(120, 4.0, 4, FIRE(0.8, 2.0, 'down'), 80), drop: 'weapon' }
    ],
    crate: { at: 0.5, spd: 40, path: [['L', 120, -20], ['L', 120, 447]], hp: 6, coins: 6 }
  },
  { // 8 Twist: bats in a V, twice, while one wisp aims at her
    start: { after: 'spawnEnd', delay: 3 }, // overlaps the wave before
    groups: [...VEE(0), gunner(50, 2.0, 4, FIRE(0.8, 2.0, 'player'), 60), ...VEE(4.0, 120, 'weapon')]
  },
  { // 9 Twist: a slime on the left, ghosts: Snake, then a short column of bats past its puddles
    start: { after: 'spawnEnd', delay: 2.5 }, // overlaps the wave before
    groups: [slime(LEFT, 0), SNAKE(3.0, 5), COLUMN(150, 7.0, 3, { drop: 'weapon' })]
  },
  { // 10 Combine: the one slime pair (right, a moment later left), a wisp aiming through their goo, then bats: Swoop
    start: { after: 'spawnEnd', delay: 3 }, // overlaps the wave before
    groups: [
      slime(RIGHT, 0, { drop: 'heart' }),
      slime(LEFT, 2.5),
      gunner(120, 5.0, 4, FIRE(0.8, 2.0, 'player'), 60),
      { type: 'grunt', n: 6, gap: 0.5, at: 8.0, spd: 100, path: SWOOP, coinEvery: 2 }
    ]
  },
  { // 11 Final test: one thing after another with a slime twice, a short breath, then wisp + slime + bats together (crate 3 falls during the calm before it)
    start: { after: 'clear', delay: 4 },
    groups: [
      gunner(120, 0, 5, FIRE(1.0, 2.4, 'player', 3, 20), 55),
      ...VEE(3.0),
      slime(LEFT, 5.0),
      SIDE(7.0), SIDE(8.5, { mirror: true }),
      SNAKE(12.0, 6),
      slime(RIGHT, 14.0),
      COLUMN(60, 16.0), COLUMN(180, 16.0, 4),
      // the final push, after a short breath (the slime from 14 s has left the screen by then)
      gunner(120, 25.5, 4, FIRE(0.8, 2.0, 'player'), 60), slime(LEFT, 25.5), COLUMN(185, 26.5)
    ],
    crate: { at: 'clear', spd: 40, path: [['L', 120, -20], ['L', 120, 447]], hp: 10, coins: 10 }
  }
];
