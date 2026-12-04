// All tuning numbers live here. Change them and reload the page.
// Sizes and speeds below were written for a 360x640 screen. z(n) shrinks such a number by the zoom,
// so it looks the same fraction of the screen. (Sprite sizes are not shrunk: that is what makes them bigger.)
const ZOOM = 1.5;
export const z = n => Math.round(n / ZOOM);
export const hex = n => '#' + n.toString(16).padStart(6, '0'); // 0xff5ac8 -> '#ff5ac8' (for text colours)
export const snap4 = n => Math.max(8, Math.round(n / 4) * 4); // pixel font looks best at 8, 12, 16, 20, 24...

// One shot of a pattern: dx offset, angle in degrees, optional own damage.
const S = (dx, deg = 0, dmg) => ({ dx, deg, dmg });
const TWIN = [S(-5), S(5)];
const SINGLE = [S(0)]; // one shot straight up (the fire shot); it hits twice as hard as one twin shot, so damage per second stays the same
// Weapon upgrades are ONLY fire rate and damage (same twin shot at every level).
// Special shots (spread, lasers...) will come later from bought power-ups / hangar upgrades.
// Level 10 does about 2.2x the damage per second of level 0. Tune the two steps below.
const WEAPON = { baseFireRateMs: 170, fireRateStep: 6, damageStep: 0.04, shotDamageMul: 2 }; // each level: shoots 6 ms sooner, hits 4% harder
function weaponLevels() {
  const out = [];
  for (let i = 0; i <= 10; i++) {
    out.push({
      fireRateMs: WEAPON.baseFireRateMs - WEAPON.fireRateStep * i,
      pattern: SINGLE,
      damage: Math.round((1 + WEAPON.damageStep * i) * WEAPON.shotDamageMul * 100) / 100
    });
  }
  return out;
}

// Shared shine look of coins, hearts and potions (see sprites.coinShine / heartShine / potionShine). glow.size scales the glow (1 = rings of 5, 8, 11 pixels; the potion's glow was 50% too big, so 0.67),
// glow.opacity scales how strong it is. Each drop has its own beam length (radius), opacity (alpha), tip fade (alphaEnd) and glow numbers: change them per drop in the tune panel (DROPS tab).
const SHINE = { radius: 13, offsetY: 0, inner: 1, widthStart: 1, widthEnd: 5, alphaEnd: 0.25, fps: 6, alpha: 0.2, glintEveryMs: 1200, glintMs: 200,
  glow: { cell: 2, size: 0.52, opacity: 0.6, rings: [{ r: 5, a: 0.55 }, { r: 8, a: 0.38 }, { r: 11, a: 0.2 }], flicker: [1, 0.85, 1, 0.7, 0.95], stepFps: 6 } };
const shine = own => ({ ...SHINE, ...own, glow: { ...SHINE.glow, ...(own.glowOver || {}) } }); // every drop has its OWN numbers (own glow object too); glowOver = the glow numbers that differ

// Button widths in game px (Omri, 28 Nov): every picture button is one of these three
const BTN = { big: 96 /* the main action: Play, Continue, Restart at the end */, normal: 64 /* other picture buttons */, corner: 26 /* X and the pause button; the menu cog picture is 26.7 */ };

export const CONFIG = {
  version: "1.9.264", // bump on every push so the player/Omri can see the build
  // Start menu (src/scenes/MenuScene.js). All sizes are logical px (game is 240x427).
  menu: {
    // UI palette (purple / pink / cyan / cream on dark; flat, no glow). Used by the menu, the end screen and the plates.
    pal: { purple: 0x3b1478, pink: 0xff5ac8, dark: 0x1a0830, cream: 0xffffff, orange: 0xff9a2e, cyan: 0x3df2ff, shadow: 0x12062e, title: 0xf2b632 },
    plateDrop: 4, plateDownShift: 2, plateBorderW: 3, plateRadius: 10, tabW: 6, // chunky button plate: bottom edge height, how far a pressed plate sinks, border, corner, stage colour tab
    tabColors: { forest: 0xff9a2e, swamp: 0x3df2ff },
    bgColor: 0x14161f, titleY: 46, titleSize: 24, titleStroke: 4, // titleY..titleStroke: the old plain-text title (used only if the logo picture is missing)
    logo: { file: 'menu/logo-text.png', decor: 'menu/logo-decor.png', decorParts: [[26,8,1,1],[39,3,5,5],[52,7,1,1],[64,2,5,5],[81,6,1,1],[111,73,5,5],[8,53,5,5]], /* stars and dots only: the white moon and the two purple bats of the picture are left out */ decorAt: {}, decorScale: {}, decorPop: false, decorDelay: 1500, decorStepMs: 140, wordStepMs: 100, riseMs: 1200, overshoot: 0.6, x: 120, y: 263, scale: 1.7 }, // the game logo (pumpkin colours), 116x83 art px; scale 1 = 3 canvas px per art px
    // Small effects of the menu (src/scenes/MenuScene.js startEffects): cauldron bubbles, sparks behind the witch's broom (dx, dy from her centre), fireflies, shooting stars (every ms [min, max],
    // start x / y ranges, travel dx / dy, ms) and the sparks on a touch (count, how far, ms). tilt: the sky and the friends shift when the phone is tilted (range = degrees for the full shift, sky = px).
    bits: {
      cauldron: { every: 110, dy: 17, spread: 11, /* from the top of the picture to the liquid, and half the width of the opening (game px) */ tints: [0xff5ac8, 0x3df2ff, 0xfff3c4] },
      trail: { every: 20, front: 0.4, /* share of the sparks that start on the broom, in front of it */ frontSize: 1.5, /* those are smaller */ dx: -38, dy: 26, size: 2.8, add: false, tints: [0xff5ac8, 0xffffff, 0xf2b632, 0xff8ad8] },
      fireflies: { count: 7, area: [24, 16, 216, 236], color: 0xfff3a0 },
      star: { everyMs: [8000, 14000], x: [130, 250], y: [8, 80], dx: -110, dy: 55, ms: 650 },
      tap: { count: 9, dist: [12, 26], ms: 420, tints: [0xf2b632, 0xff5ac8, 0xfff3c4] }
    },
    tilt: { on: true, range: 20, sky: 8, ease: 2, /* how fast the picture follows (higher = snappier) */ jump: 15 /* a bigger change between two readings is the sensor flipping: ignored */ },
    intro: { bubbles: false }, // true: the stage bubbles slide in from the sides when the menu opens (the witch does it with decor witch introX, a number of px to fly in from, 0 = off). Off: only the logo moves in; everything else is just there
    logoShine: { on: false, frames: 14, band: 26, strength: 0.45, frameMs: 45, everyMs: 4200, firstMs: 2600, float: 2, floatMs: 2800 }, // glint sweep over the logo (frames, band width in art px, brightness 0..1, ms per frame, ms between sweeps, ms until the first one) and the float (px, ms for a full swing)
    // Stage path (the main menu): a line up the middle, a bubble left or right of it at height cy. side L / R. A node with locked: true is faded, says SOON and takes no taps.
    // Stage path (the main menu): a line up the middle, a bubble left or right of it. nodes go from the LOWEST stage up (stage 1 first); bubble i sits step px above the one below,
    // starting at bottomCy. A node with locked: true is faded, says SOON and takes no taps. With more nodes than fit the path scrolls (drag up / down, mouse wheel): topStop = where the highest bubble
    // stops, friction = how fast it stops gliding. Bubbles and line fade out below fadeStart (to nothing at lineBottom = about the witch's hat) and at the top (fadeTop px / fadeTopBubble px).
    openAllStages: true, // TESTING (Omri, 30 Nov: no players yet): every built stage is open. Set false before release, then stars open them again.

    path: { x: 120, lineColor: 0xf2b632, lineW: 4, lineTop: 0, lineBottom: 258, fadeStart: 226, fadeTop: 6, fadeTopBubble: 14, viewBottom: 250, gap: 8, bubbleW: 100, bubbleH: 68,
      lookAhead: 3, overMax: 40, step: 71, bottomCy: 192, topStop: 50, friction: 4, nodes: [
      { theme: 'forest', name: 'Forest', side: 'L' },
      { theme: 'swamp', name: 'Swamp', side: 'R', need: 2 },
      { theme: 'stage3', name: 'Stage 3', side: 'L', locked: true, need: 5 },
      { theme: 'stage4', name: 'Stage 4', side: 'R', locked: true, need: 8 },
      { theme: 'stage5', name: 'Stage 5', side: 'L', locked: true, need: 11 }] },
    bubble: { picAlpha: 0.85, picTint: 0xece4ff, lockedTint: 0x9a9a9a, ink: 0xf2b632, bestInk: 0xffffff, lockedInk: 0x8a80a8, inset: 0x1a0830, nameShadow: 0x1a0830, /* stage name drop shadow, 2 px lower */ nameSize: 10, titleSize: 18, /* stage names: the ornate title font */ medalScale: 0.9, medalGap: 3, bestPx: 2 }, /* best score on a stage card: canvas px per art pixel (2 = a step below the smallest other text) */ // text and medal sizes inside a stage bubble
    lockedFill: 0x241c3a, lockedBorder: 0x6b5a90, lockedText: 0x9a90b8, // a locked stage bubble
    gear: { x: 215, y: 24, hit: 36, scale: 5 / 3, art: 12, px: 2, color: 0x38b6f5, shade: 0x1c6fb5 }, // settings gear: the plain 16 px cog picture; scale 5/3 = 5 canvas px per art pixel (the art / px / colour numbers are only for the code-drawn fallback cog)
    settings: { x: 20, y: 59, w: 200, h: 309, btnW: 60, btnSize: 10, titleSize: 16, ink: 0x3b2410, hintInk: 0x7a5a3a, depth: 100 }, // settings panel (parchment): position, size, button width, text sizes, ink colours
    cardW: 200, cardH: 110, cardGap: 18, cardTop: 100, // first card top edge; the second sits cardGap below it
    cardRadius: 10, pressBrighten: 0.15, // pressed: plate fill mixed this much towards white
    numberSize: 32, nameSize: 20, bestSize: 12, // text sizes (px): pixel font looks best at multiples of 4
    medalScale: 2, medalGap: 8,   // medal icons in the row (scale of the art, px between icons)
    updateBtn: { w: 80, textColor: 0xfff3c4 }, // UPDATE button: the button of the Medieval UI pack (recoloured to the game's purple and pink) (assets/ui), 25 px high, w px wide (the middle stretches), dark brown text
    updateW: 120, updateH: 26, updateSize: 8, updateColor: 0x3b1478, updateHotColor: 0xff9a2e, updateHotBorder: 0x1a0830, // UPDATE button (in the settings): size, text size, plate colour, plate colour + border when a newer version is waiting
    versionSize: 8, versionAlpha: 0.85, versionBottom: 9, // version text: distance of its middle from the bottom edge
    bankX: 6, bankY: 8, bankSize: 8, // saved coin total (top left): left edge, middle height, text size
    // Halloween menu art (assets/menu, Spooktober set). Sky = animated background (cells in a grid of `cols`), scaled to cover the screen width.
    sky: { file: 'menu/sky.png', frameW: 202, frameH: 360, frames: 18, cols: 6, fps: 5, cover: 1.123, scrollPar: 0.1, moon: { box: [86, 45, 30, 30], x: 62, y: 119 } }, // moon = the orange moon painted in the sky: box = where it is in one frame (art px: left, top, w, h), x / y = where its middle sits on screen (between the Forest and the third stage). cover = how much bigger than the screen (room to shift), scrollPar = how far the sky moves per px the stage path is scrolled (0.08 = slow)
    // Decorations around the cards (never over cards, medals, UPDATE or version; they take no input). file in assets/, frameW/frameH = one cell,
    // x/y = the point of the picture that sits at (x,y) (originX/originY 0..1), scale (multiples of 1/3 keep the pixels even), fps, bob = up-down swing in px (0 = still), bobMs = swing period, flipX.
    decor: [
      { key: 'witch',  file: 'menu/witch.png',  frameW: 61, frameH: 55, frames: 4, fps: 5, x: 52,  y: 266,  originX: 0.5, originY: 0.5, scale: 1.667, depth: 50, bob: 3, bobMs: 3200, swayX: 3, swayDeg: 2, swayMs: 4200, introX: 0, par: 4 },
      { key: 'ghost',  file: 'menu/ghost.png',  frameW: 29, frameH: 31, frames: 5, fps: 6, x: 198, y: 246,  originX: 0.5, originY: 0.5, scale: 1.667, depth: 50, bob: 6, bobMs: 3400, swayX: 4, swayMs: 5200, fade: [0.7, 1], fadeMs: 2800, par: 5 },
      { key: 'cat',    file: 'menu/cat.png',    frameW: 21, frameH: 25, frames: 5, fps: 4, x: 32,  y: 422, originX: 0.5, originY: 1,   scale: 1.333, depth: 50, bob: 0, bobMs: 1000, par: 4 },
      { key: 'boiler', file: 'menu/boiler.png', frameW: 29, frameH: 30, frames: 4, fps: 6, x: 208, y: 426, originX: 0.5, originY: 1,   scale: 2, depth: 50, bob: 0, bobMs: 1000, par: 4 }
    ]
  },
  // The CAULDRON shop (menu: tap the cauldron bottom left, picture = menu.decor "boiler"). Bought levels are saved (src/bank.js).
  // upgrades = ONE list, one row each in the shop: id (saved name, never change it), name, prices (price of level 1, 2, ... ; the number of prices = the top level),
  // top = the value at the top level. Level 0 is the game's normal number; the levels between go in even steps.
  // magnet: pull radius, from feel.magnetRadius (34) at level 0 to top (100).
  // damage: shot damage multiplier, x1 at level 0 to x top (1.4 = +4% per level). fire: time between shots multiplier, x1 to x top (0.9 = 1% less per level).
  // Both multiply with the green potion levels of the stage (weaponLevels).
  shop: {
    upgrades: [
      { id: 'magnet', name: 'Magnet', prices: [30, 50, 80, 120, 170, 230, 300, 390, 500, 640], top: 100 },
      { id: 'damage', name: 'Damage', prices: [30, 50, 80, 120, 170, 230, 300, 390, 500, 640], top: 1.4 },
      { id: 'fire', name: 'Fire speed', prices: [30, 50, 80, 120, 170, 230, 300, 390, 500, 640], top: 0.9 }
    ],
    buyGapMs: 450, // after a purchase, BUY ignores taps this long (a double tap buys only once)
    button: { x: 178, y: 365, w: 60, h: 62 }, // touch area of the cauldron (with SHOP on it) on the menu (keep it clear of UPDATE and the version text)
    sign: { x: 208, y: 403, size: 18, color: 0xf2b632, stroke: 3 }, // the word SHOP on the cauldron's pot: middle point, text size (title font, plain px), colour, outline px. Cauldron size: menu.decor "boiler" scale
    // soft gold glow behind the cauldron while at least one upgrade level can be bought: middle point, half width / height (px), colour,
    // alpha at the bright and the dim end of the pulse, ms for one way (dim to bright)
    wordGlow: { rx: 24, ry: 12, color: 0xff5ac8, alphaMax: 0.5, alphaMin: 0.3 }, // a soft light right behind the word Shop, always on
    glow: { x: 208, y: 401, rx: 36, ry: 36, color: 0xffd040, alphaMax: 0.9, alphaMin: 0.35, ms: 900 },
    panel: { x: 14, w: 212, headH: 66, rowH: 50, footH: 14, buyW: 54, depth: 100,
      // upgrade level = a glowing potion tube: width / height (px) and colours (rim, empty glass, liquid, top shine, surface edge, bubbles)
      tube: { w: 120, h: 12, rim: 0xc9b8ff, empty: 0x1a0830, liquid: 0xff5ac8, shine: 0xffc2ea, edge: 0xffe3f7, bubble: 0xffd6f2 } } // the shop box: left edge, width, heights of the top part / one row / bottom part, BUY width, level bar pips
  },
  // Cat rescue (src/cats.js). atWave = the (0-based) stage waves at whose start the 3 cats appear; ringR = rescue ring radius (game px), fillS = seconds to fill, drainMul = drain speed (x the fill speed),
  // hitLoss = share of the ring lost when she is hit inside, scale = picture scale (art pixel = 2 game px), footY = where the cat's feet are in its 50 px picture (0..1), ringDy = ring centre above the stone,
  // meow*S = seconds between meows (empty ring / full ring), fxDx/fxDy = where the meow puff sits, jumpS/jumpPx = the two happy jumps, runSpeed = how fast the saved cat runs to the closest side edge. spark* = the colourful sparks rising from the rings (per second idle / hovering, rise speed px/s, life s, most at once).
  cats: { keepClear: 45, /* a cat never appears closer than this (sideways, px) to a lane where a slime sits in that stage */ stageColors: { forest: [3, 4, 5] /* ginger, grey tabby, fluffy white */, swamp: [1, 2, 6] /* Siamese, black, sphynx */ }, coins: 3, coinSpread: 60, coinHop: 75, /* a rescued cat drops this many coins (they count for the all-coins star) */ atWave: [0, 4, 8], ringRx: 9, ringRy: 9, ringW: 5, ringRxBig: 14, ringRyBig: 14, ringWBig: 7, ringGrowSpeed: 6, ringHitR: 24, fillS: 2.0, drainMul: 0.5, hitLoss: 0.25, scale: 1.5, stoneScale: 1.2, footY: 0.62, footDrop: 1.5, depth: 33.6, stoneDepth: 3, meowSlowS: 4, meowFastS: 1.2, fxDx: 10, fxDy: -20, headDy: -22, jumpS: 0.9, jumpPx: 12, runSpeed: 110, glowSize: 70, glowAlpha: 1, glowPulse: 4, sparkRate: 2.5, sparkRateHover: 9, sparkFillMul: 4, sparkFillLife: 0.8, shakeFrom: 0.25, shakePx: 2.5, catShake: 0.2, suckUpS: 0.22, suckUp: 650, suckSharp: 9000, fastShare: 0.35, farShare: 0.7, fastGrow: 1, riseFillMul: 5, sparkRise: 22, sparkLife: 1.2, sparkMax: 40, catDx: -2, catDy: 1, ringColors: [0xff7ad9, 0xc89cff, 0x8fb4ff, 0x5fe6d0, 0xb15bd6, 0xffffff], ringColorSpeed: 3 }, // catDx/catDy = the cat's offset from the ring's middle (px); ring fill colours (the trail particle colours) and how many colours per second pass // runSpeed = px/s of the run to the closest edge after a rescue
  // The stage box in the menu (tap a stage): purple parchment left edge and width; picW / picH = the stage picture tile on top (2x size, cut to a band; the full height would be 120 for the
  // 88 x 56 picture exactly 2x); row spacing of the goals, icon size, text size, how faded a goal not earned yet is; Play / Back button widths, Play text size, btnGap = space between the two buttons.
  lightbox: { x: 14, w: 212, picW: 184, picH: 80, rowGap: 24, iconBox: 18, textSize: 10, dim: 0.6, playW: BTN.big, playSize: 13, backW: 74, btnGap: 14, depth: 110, titleSize: 36 },
  pauseBtn: { x: 223, y: 35, size: BTN.corner, hit: 36, fill: 0x3b1478, border: 0xf2b632, ink: 0xffffff, btnW: 96, btnH: 30, gap: 14, textSize: 10, mainW: BTN.big, iconW: BTN.normal, iconStep: 46, /* picture buttons: width of Continue and of the others, from one to the next */ veil: 0x2a0a5e, veilAlpha: 0.48 /* the purple tint over the stage */ }, // PAUSE button (top right, under the hearts) and the pause screen buttons
  // End of stage box (stage clear / game over): left edge and width of the purple parchment, row spacing of the goals, button width, star size;
  // starGapMs = one star after the other, countMs = the score and the coin total counting up, coinsFly = most coins that fly into the total.
  endScreen: { x: 14, w: 212, picW: 184, picH: 80, titleSize: 36, rowGap: 24, iconBox: 18, dim: 0.6, againW: BTN.big, btnW: BTN.normal, btnSpace: 10, /* Restart and Menu picture buttons and the space between them */ starScale: 1, starGapMs: 220, countMs: 600, coinsFly: 6 },
  // zoom: 1.5 = everything looks 1.5x bigger on screen. Only this number needs to change.
  // The game is drawn on a smaller canvas (baseWidth/zoom) and Phaser stretches it to fill the phone.
  titleSize: 30, // the title of a plain box (Settings, Credits, Upgrades). Titles on a picture or over the stage are 36 (stage name, Stage Clear, Paused)
  btn: BTN,
  boxPad: 18, // the same space between a box edge and what is in it (settings, stage box, end screen, credits; not the shop yet). The stage picture has its own ragged rim of 4 px, so it sits at boxPad - 4
  smallPx: 32 / 3, // the small crisp text size (2 canvas px per art pixel): shop words and numbers, the coin counter
  btnTextDy: 2, // button words sit this many px lower than the middle of the button (Alagard draws high)
  fontScale: 0.3, // pixel font size steps: asked text size x this = canvas px per art pixel (rounded, at least 3). Bigger = bigger text everywhere (see fpx in hud.js)
  game: { zoom: ZOOM, baseWidth: 360, baseHeight: 640, width: Math.round(360 / ZOOM), height: Math.round(640 / ZOOM), pixelScale: 3, render: 3 }, // render: canvas is drawn this many times bigger than the logical size (sharp text); the camera zooms back. pixelScale: size of one art pixel in game units

  ship: {
    depth: 33.7, // the witch and her trail, muzzle flash and stars: above the colour tint (33) and the enemies (33.5); heart pickup animation is above her
    startY: z(520),
    dragSensitivity: 1.2, // ship moves this many times the finger movement (1 = 1:1, 1.5 = faster)
    // Drag feel (spring). While the finger MOVES the witch catches up quickly (fastW strength, fastZ damping, no bounce). When the thumb is DOWN and the finger STOPS for idleMs she coasts a little past it (when the thumb is lifted she stops where the swipe put her, no overshoot)
    // and slowly settles back (slowW low = lazy return, slowZ low = more bounce). Moving the finger again switches back to the quick catch-up at once. spring: null = the old easing (followRate).
    spring: { fastW: 36, fastZ: 0.85, slowW: 4.5, slowZ: 0.45, idleMs: 50 },
    dragSlopPx: 4,        // touch dead zone: after the thumb lands it must move this far before the witch follows (a resting thumb never moves her)
    // Weight: the ship eases toward the finger. Lag is about 1000/followRate ms (20 = 50 ms).
    // LOWER number = heavier, slower to catch up. HIGHER = lighter, closer to glued. 60+ is almost no weight.
    followRate: 28,
    glueRate: 2.5,        // per second: how fast the witch settles to the spot just above the finger (0 = pure relative drag, drift stays). Higher = stricter
    fingerOffsetY: z(45), // that spot is this far above the finger
    mouseOnDesktop: true, // on a desktop browser (a real mouse) the witch follows the mouse pointer automatically; phones keep "controls" below. ?ctl=mouse / stick / drag overrides
    controls: "drag",     // "stick" = virtual stick (ring on screen, witch flies where you push) | "drag" = move by finger movement. Try both with ?ctl=stick / ?ctl=drag after the web address
    bankDeg: 8,          // max tilt in degrees when moving sideways (0 = no tilt)
    bankSpeed: z(400),   // sideways speed (units/s) that gives the full tilt
    bankEase: 14,        // how fast the tilt comes and goes (higher = snappier)
    spriteScale: 1.5,   // size of one witch art pixel. The witch sheet frame is 24x32 art px, so 1.5 = 36x48 px (about 15% of the screen width). 2 = bigger. Hitbox does not change
    witch: 1,           // which witch sheet from assets/witch: 1 = orange hair, blue cloak; 2 = blue hat, green cloak. Try with ?witch=1 / ?witch=2
    sideSpeed: z(110),  // sideways speed (px/s) from which the witch turns to her side-view frames (flying left or right)
    animFps: 8,         // wing-beat... broom-wobble speed of the flight animation
    shotY: 20,          // player shots start this far above the ship centre (at the hat tip)
    muzzleY: 22,        // muzzle flash height above the centre
    margin: 20,         // keep the ship centre this far from screen edges
    hearts: 3,
    invulnMs: 1500,
    ramKillsEnemy: true, // crashing into an enemy: it also dies (no score, no coin). false = it survives
    blinkMs: 90,
    restartDelayMs: 700, // wait after game over before the end screen buttons work
    hitShakeMs: 120,     // screen shake when hit
    hitShakeAmount: 0.01,
    hitRadius: 3        // the ship can only be hit in a tiny square this far (logical px) around its centre. Sprite is much bigger = fair
  },

  // Virtual stick (controls "stick"). The ring appears where the thumb lands. Sizes in logical px.
  stick: { show: false, radius: 47, knobRadius: z(22), deadZone: 0.1, curve: 1, response: 44, speed: 200, stopGlide: 0.12, stopOmega: 11, stopDamping: 0.5, edgeZone: 50, edgeSpeed: 0.35, restY: z(590), ringAlpha: 0.28, restAlpha: 0.14, depth: 55 }, // speed = witch speed at full push (px/s). edgeZone = distance from a wall (px) where she starts to slow down when flying TOWARD it, edgeSpeed = her speed at the wall as a fraction (1 = no slowing, 0.35 = 35%)

  // Player shots. Which shots, how fast and how hard come from weaponLevels below.
  bullet: {
    depth: 33.2, // the witch's shots: above the colour tint (33), below the enemies (33.5)
    speed: z(333), // witch shot speed (was z(620), z(520), z(416))
    refSpeed: z(333), gap: 1, // gap = spacing between shots (1 = normal). The time between volleys is fireRateMs x gap x refSpeed / speed, so a faster or slower shot keeps the same spacing unless you change gap; keep refSpeed equal to the normal speed above
    // The witch's shot: one orange fire bolt straight up ("flight_smooth" of the SovDigital fire pack, north row, shrunk 5x and cut to 6 fire colours). Delete this entry to get the old twin code-drawn shots back (then set pattern TWIN).
    fire: { file: 'shots/fox-shot-6.png', frameW: 13, frameH: 19, frames: 1, fps: 1, scale: 1, hitW: 6, hitH: 14 }, // the witch's shot: Fox shot 6, colour 5 (a blue teardrop, one picture) from the FoX71 shot sheet. Old fire strip: fx/fire-shot.png (frameW 8, frameH 22, frames 12, fps 24, hueShift 195)
    poolSize: 90         // fastest fire (potion 10 + FIRE SPEED 10) = 1 shot every 72 ms; a shot flies at most 407 px at 222 px/s (1.8 s): about 26 alive at once
  },

  // WEAPON LEVELS 0..10 (the 10 bars). The player starts a stage at 0; each green pickup = +1.
  // fireRateMs = time between volleys. damage = damage of each shot (a shot may set its own dmg, see S()).
  // pattern = list of shots: dx = sideways start offset (px), deg = angle (0 = straight up, + = to the right).
  // Rough damage on ONE target at close range (shots within about 7 deg): L0 12/s, L4 26/s, L8 40/s, L10 41/s.
  // The wide shots of L7+ add coverage on groups (nominal damage per second is about 3x higher than on one target).
  weaponLevels: weaponLevels(),

  background: {
    skyTop: 0x2a6fdb, skyBottom: 0x8fd3ff,
    farScroll: z(25), nearScroll: z(70), // px per second
    farCount: 14, nearCount: 7,
    // Which background: "forest" (pixel forest seen from above, default) | "swamp" (dark foggy swamp, stage 2) | "sky" (the old sky and clouds). Try with ?bg=forest / ?bg=swamp / ?bg=sky
    mode: "forest",
    forest: {
      groundColor: 0x768f5d, // the plain grass colour taken from the sheet (muted green, so red shots and gold coins stay easy to see)
      scroll: z(60),         // px per second (the same for everything, so it feels like flat ground). Faster when the witch flies up (feel.cloudBoost)
      light: { on: true, depth: -6, // leaf shadows + light shafts, drawn below all gameplay
        shadowCount: 3, shadowVariants: 3, shadowSize: 64, shadowCell: 3, shadowGapY: 300, shadowSpeedMul: 1.6, shadowDrift: 6, shadowAlpha: 0.12, shadowColor: 0x0d1f12, // shadows: how many, shapes, size in texels, game px per texel, gap above the screen, scroll speed vs floor, sideways px/s, strength, colour
        shaftCount: 3, shaftScale: [1.5, 1.8], shaftAngleDeg: 18, shaftAlpha: [0.02, 0.09], shaftPulse: 0.5, shaftDrift: 3 }, // shafts: how many, size, tilt, faintest and strongest, fade speed, sideways px/s
      treeLaneHalf: 55, treeEdge: 40, rockLaneHalf: 35, rockEdge: 52, // rocks like trees: centre at least rockLaneHalf px from the middle line, at least rockEdge px from the screen edge
      sway: { on: true, px: 4, curve: 1.6, fps: 1.5 }, // tree sway: top of the tree shifts up to px source-pixels left/right (whole pixels, rows shifted by (1-y/h)^curve); steps per second
      treeShadow: { on: true, angleDeg: 55, lenMul: 0.6, alpha: 0.18, color: 0x0d1f12, depth: -9 }, // tree shadows: tipped over from the base by this angle (clockwise = up and to the right), length as a share of the tree height, strength, colour
      // big trees: the tree centre stays at least treeLaneHalf px from the middle line (always to the sides) and at least treeEdge px from the screen edge
      propGap: 8, zigzag: 0.8, bushUnderTreeChance: 0.25, // path props: min gap between pictures (px), chance the next prop goes to the other side (zigzag/diagonal), chance a bush may sit under a tree
      rockCount: 3, rockScale: [0.9, 1.4], rockGapY: 300, rockMinDist: 100, // small rocks: how many, size multiplier (min, max), how far above the screen they come back, minimum distance between any two rocks (px)
      bigRockCount: 1, bigRockScale: 1.1, bigRockGapY: 1100, bigRockMinDist: 130, // big rocks: rare (comes back after up to bigRockGapY px of scrolling), cats will sit on them
      patchCount: 6,         // lighter grass blobs on the ground (flat, only for variety)
      blobVariants: 6, blobSize: [16, 34], blobCell: 2, // blob shapes made in code: size in texels (min, max); one texel = blobCell game px, so a blob is 32 to 68 px wide
      blobColor: 0x86a068, blobColor2: 0x92ad72,        // blob grass colour and its lighter specks (floor = groundColor)
      treeRows: [0, 2, 4],   // colour rows of the sheet used for trees and bushes: 0 = green, 2 = dark green, 4 = olive green (1 = khaki, 3 = autumn are not used)
      treeRowWeights: [4, 4, 1], // how often each of those rows is picked
      // EDGE WALLS: big tree tops along the left and right edge. The trunk is off screen, only the canopy shows, so a path is left between them.
      edgeCount: 14,         // tree tops per side kept alive (about 28 sprites in all). Fewer = gaps may show; more = more sprites
      edgeWidth: [100, 100],  // on-screen width of a tree top, min and max (px; the screen is 240 wide)
      edgeInset: [35, 55],   // how far a tree top reaches into the screen from its edge, min and max (px). The path edge gets wavy
      edgeStepY: [40, 52],   // distance from one tree top to the next one above it, min and max (px). Smaller than the tree height, so they overlap
      // MIDDLE PATH: only a few single props, sparse
      midMargin: 70,         // middle props stay this far from both side edges (px)
      midTreeCount: 1,       // single trees in the middle
      midBushCount: 1,       // bushes
      midSmallCount: 1,      // stumps and small firs
      midTreeWidth: [100, 100],  // on-screen width of a middle tree (px)
      midBushWidth: [36, 56],  // bush
      midSmallWidth: [30, 44], // stump / small fir
      midGapY: 450           // a middle prop that left the bottom comes back this far above the top at most (random 0..midGapY). More = emptier path
    }
  },

  // Enemy hp/score. Their movement, shooting and coins come from the wave data in src/waves.js.
  enemies: {
    depth: 33.5, // enemies are drawn ABOVE the colour tint (33) so the tint does not dim them (pickups are 34, enemy shots 35). 0 = below the tint like before. Their glow and outline follow.
    // coins = how many coins one drops (WHICH enemies drop is in src/waves.js). coinSpread = sideways start speed of the outermost coins (px/s, 0 = straight down).
    // coinHop = upward start speed (px/s, 0 = no hop). See also coin.scatterFadeSec / scatterJitter / hopGravity.
    grunt:   { hp: 5, score: 10, coins: 1, coinSpread: 0, coinHop: 0 },   // tier 1
    zigzag:  { hp: 7, score: 20, coins: 2, coinSpread: 50, coinHop: 50 }, // tier 2
    shooter: { hp: 14, score: 50, coins: 4, coinSpread: 110, coinHop: 75 }, // tier 3
    skull:   { hp: 24, score: 60, coins: 4, coinSpread: 110, coinHop: 75 }, // swamp: comes down a bit and bursts a ring of shots
    slime:   { hp: 20, score: 50, coins: 4, coinSpread: 110, coinHop: 75 }, // swamp: sits on the ground and lobs goo
    vulture: { hp: 10, score: 30, coins: 2, coinSpread: 50, coinHop: 50 }, // tier 2, swamp only: the second flyer
    poolSize: 40,
    hitFlashMs: 110,    // white flash of a hit enemy (ms)
    // Animated pictures. A type WITH an entry here uses its sheet (assets/enemies); a type WITHOUT one keeps its code-drawn picture (src/sprites.js).
    // file = sheet name, frameW/frameH = one frame in the sheet (sheet pixels), frames = frame numbers of ONE loop (never mix animations), fps = loop speed,
    // scale = size multiplier (1 = sheet pixels = logical px), hitW/hitH = hitbox in sheet pixels (trimmed to the body, times scale on screen),
    // faceVelocity = flip left/right by sideways movement (art drawn facing right), haloTint = glow colour of carriers {weapon, heart}, haloScale = glow size.
    sprites: {
      // Bat 1.3 (purple, never the red files), row S (flying towards the player), cut out as bat-S.png (3 frames = one wing flap: up, flat, down). Ping-pong 0,1,2,1.
      grunt:   { file: 'bat-S.png', frameW: 48, frameH: 64, frames: [0, 1, 2, 1], fps: 8, scale: 1.1, hitW: 27, hitH: 22, faceVelocity: false },
      // Dino IDLE sheet (4 frames = one breathing/bobbing loop, side view facing right). The long dino.png is a jump (crouch, leap, land), not a loop, so it is not used.
      // Ghost = the green pixel ghost, animation 'column 3' of gosth.png (gallery numbering, x=50) (4 frames of 25x25, read top to bottom), replaces the code-drawn swaying ghost.
    zigzag:  { file: 'ghost-sway.png', frameW: 25, frameH: 25, frames: [0, 1, 2, 3], fps: 8, scale: 2.1, hitW: 14, hitH: 16, faceVelocity: false },
    shooter: { file: 'wisp.png', frameW: 96, frameH: 96, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], fps: 12, scale: 0.5, hitW: 44, hitH: 52, faceVelocity: false }, // fire wisp (10 frames of 96 px, drawn at half size)
      // Floating skull (Will Tice). The sheet is a 4x4 grid of 40 px cells with 2 px gaps; `frames` lists them in play order.
      skull:   { file: 'skull.png', frameW: 40, frameH: 40, spacing: 2, frames: [0, 1, 4, 5, 2, 8, 9, 6, 10, 3, 12, 13, 7, 14, 11, 15], fps: 10, scale: 1.25, hitW: 22, hitH: 24, faceVelocity: false },
      // Slime (Ansimuz, the idle sheet, 8 frames). Faces left; the game flips it on the left side of the screen.
      slime:   { file: 'slime.png', frameW: 41, frameH: 38, frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 8, scale: 1.25, hitW: 28, hitH: 24, faceVelocity: false },
      // Vulture. Frames of vulture.png: 0 = folded, 1 = wings up, 2 = wings flat/low, 3 = half. Flap loop: up, half, low, half. (Cleanest guess; check it.)
      vulture: { file: 'vulture.png', frameW: 39, frameH: 39, frames: [1, 3, 2, 3], fps: 8, scale: 1.2, hitW: 22, hitH: 22, faceVelocity: true }
    },
    haloTint: { weapon: 0x4f9bff, heart: 0xffc9e3 }, haloPx: 2, // outline thickness of a carrier in game px (4 shifted copies of its frame); weapon carriers are BLUE like the potion they carry
    // Soft aura behind every enemy (not bosses: an enemy type with noGlow: true has none): flat rings of one warm dark colour (rust-maroon, so it never reads as a red shot), alpha = strength,
    // sizeMul = how much bigger than the enemy, texels = radius of the glow picture. The carrier outline stays much stronger. on: false switches it off.
    glow: { on: true, color: 0xff9a4a, alpha: 1, soft: 0.32, blend: 1, /* 1 = additive */ sizeMul: 0.75, texels: 32, depth: -0.5, poolSize: 40, rings: [] } // v1.9.91: a warm light glow (additive), soft gradient + faint flat rings; soft = strength of the smooth part
  },

  // Animated pictures for coins, hearts, chests and the death puff (strips cut from the packs, see CREDITS.md). Every entry is optional:
  // a thing WITHOUT an entry keeps its code-drawn picture (src/sprites.js). A strip is a row of equal cells: file (in assets/), frameW/frameH = one cell
  // (sheet pixels), frames = number of cells, fps = speed, scale = size multiplier (1 = sheet pixels = logical px). All strips of one thing share the same
  // cell size and centre, so switching animations never jumps. hitW/hitH = hitbox in sheet pixels (times scale on screen). Pickup grab radius stays coin.pickupRadius.
  sprites: {
    // Gold coin, 24 frames = one full spin, loops while it falls. Each coin starts at a random frame.
    coin: { file: 'pickups/coin.png', frameW: 18, frameH: 18, frames: 24, fps: 30, scale: 1.1 },
    // Falling heart (carrier drop): Drop plays once when it appears, then Idle loops while it falls; Collect plays once at the witch when she grabs it.
    heartPickup: { scale: 1, collectDepth: 33.95, // collectDepth: drawn over the witch (ship.depth)
      idle:    { file: 'pickups/heart-idle.png',    frameW: 26, frameH: 62, frames: 24, fps: 8 },
      shine:   { file: 'pickups/heart-shine.png',   frameW: 26, frameH: 62, frames: 24 }, // the pack's outline_shine layer, drawn over Idle (same frames); remove the key to hide it
      drop:    { file: 'pickups/heart-drop.png',    frameW: 26, frameH: 62, frames: 11, fps: 14 },
      collect: { file: 'pickups/heart-collect.png', frameW: 26, frameH: 62, frames: 12, fps: 14 } },
    // Hearts in the top bar: the same Idle loop, scale = size (the old code-drawn heart was 14 px wide), desync = frames between neighbouring hearts.
    // A lost heart = the first Idle frame as a flat dark-grey shape (emptyTint) with emptyAlpha.
    heartHud: { scale: 0.6, desync: 8, emptyTint: 0x4a4f63, emptyAlpha: 0.6 },
    // Chest: Idle loops while it falls; Break plays once at its place when it is destroyed (coins burst at the same moment).
    // tint: the pack chest is yellow-orange, which looks like a coin, so it is multiplied toward muted brown (0xffffff = untouched, null = no tint). hit = trimmed body.
    crate: { scale: 0.75, tint: 0x9a98a8, hitW: 24, hitH: 28, breakDepth: 33.4, // breakDepth: the bursting chest is drawn just under the coins and enemies (0)
      idle:  { file: 'pickups/crate-idle.png',  frameW: 88, frameH: 40, frames: 18, fps: 12 },
      break: { file: 'pickups/crate-break.png', frameW: 88, frameH: 40, frames: 15, fps: 20 } },
    // Death puff under the sparks: 30 frames of the pack's "poof" (white pop, smoke balls, thinning; the thin tail was left out) played once.
    // scale = size, bigMul = extra size for the shooter and the chest, poolSize = puffs at once, depth = under the sparks (20) and rings (19).
    poof: { file: 'fx/poof.png', frameW: 82, frameH: 72, frames: 30, fps: 60, scale: 0.72, bigMul: 1.5, poolSize: 8, depth: 18, originX: 0.45, originY: 0.57 }, // origin = the middle of the smoke inside its picture (found from the pixels), so a random turn spins it in place
    // Weapon-upgrade pickup = green gem (4 frames of 16x16, loops, random start frame). scale 1 = 16 px (3 screen pixels per art pixel; stays even). The grab radius stays coin.pickupRadius on screen.
    // Stars circling over her head after a hit ("stunned" of the free spell pack, MIT, 60 frames of 60x64, loops). offsetY = from her centre (negative = up; the stars sit just above her head), fadeMs = fade-out at the end. It lasts as long as she blinks after a hit (ship.invulnMs).
    // SHINE of every drop (coin, heart, potion): ONE shared look (SHINE above): spinning beams (3 pictures at fps, alpha = opacity, radius = length, widths in px) and a soft glow of flat rings behind it,
    // plus a little white twinkle. Only the colours and the twinkle spot differ per drop. Every drop on screen has it. The tune panel changes the shared numbers for all three at once.
    coinShine: shine({ groupPx: 14, rayColor: '#ffe9a0', glowColors: [0xfff3c0, 0xffd04a, 0xc98a1a], glintDx: 5, glintDy: -6 }),
    potionShine: shine({ radius: 14, glowOver: { size: 0.55 }, bobAmp: 0, bobSpeed: 5, offsetY: 3, rayColor: '#cfe4ff', glowColors: [0xb8d8ff, 0x4f8fe0, 0x2f5fbf], glintDx: 6, glintDy: -9 }),
    heartShine: shine({ radius: 14, glowOver: { size: 0.55 }, rayColor: '#ffc4e2', glowColors: [0xffe3f0, 0xff8fc0, 0xc0407a], glintDx: 6, glintDy: -8, bobAmp: 14, bobSpeed: 5 }), // bobAmp px/s fall-speed swing, bobSpeed radians/s
    stunned: { file: 'fx/stunned.png', frameW: 60, frameH: 64, frames: 60, fps: 30, scale: 0.8, offsetY: -7, fadeMs: 300 },
    weaponGem: { file: 'pickups/potion-flask.png', frameW: 64, frameH: 64, frames: 24, fps: 8, scale: 0.45, angle: 25 }, // the weapon potion: round blue flask of the Alchemy pack (Frakassets, 64 px, no outline, lit; 24 frames at 12 fps). scale 0.45 = about the old size. angle = tilt in degrees
    fxPoolSize: 8 // chest-break and heart-collect animations playing at once
  },

  // Enemy shots: slow red orbs. speed is the default; the wave data may set its own. hitSize = art pixels of the orb core.
  // Colour wash (easy tint): one flat colour over the play field at low strength, so pictures from different packs sit closer together. Per stage: color, alpha (0 = none, 0.2 = strong).
  // depth 33: over the play field and its effects, under the enemy shots (35), coins' pop texts are under it too, and the HUD (50). Try off with ?tint=0.
  tint: { on: true, depth: 33, forest: { color: 0x8440e8, alpha: 0.5, blend: 2 }, swamp: { color: 0x2a9a8a, alpha: 0.12, blend: 0 } }, // blend: 0 = normal paint, 2 = MULTIPLY (darkens and colours like a filter); the forest uses multiply since v1.9.103
  // Test helpers of the tune panel (TEST tab). wave = stage starts at this wave (1-10), level = weapon level at the start (-1 = by wave), god = 1: no damage taken. Normal play: 1, -1, 0.
  testing: { wave: 1, level: -1, god: 0 },
  // The stage boss (src/boss.js): the Necromancer, after the last wave of the Swamp. file = assets sheet with frames of frameW x frameH,
  // centreY = the middle of the figure inside a frame, scale = size. hp: with a fresh witch at full weapon level about 30 seconds.
  // It appears (appearS), waits (waitS), casts one attack (rings, spiral, goo in turn), rests (restS), breaks apart (vanishS) and
  // appears in another of the spots. y = height of its middle. arriveDelayS = after the field is empty.
  boss: { stage: 'swamp', file: 'enemies/necromancer.png', frameW: 108, frameH: 105, centreY: 73, scale: 2, hitW: 30, hitH: 50,
    hp: 420, score: 1000, arriveDelayS: 1.5, name: 'Necromancer', spots: [58, 118, 180], y: 138, /* low enough that the raised staff stays under the health bar */ yJitter: 18, bob: 4,
    appearS: 0.22, waitS: 0.5, restS: 1.1, vanishS: 0.18, /* the two halves of a mid-fight teleport */
    enterY: -80, enterS: 2.2, barS: 0.9, /* arrival: from this y above the screen down to y; the health bar wipes in from the left on the way down */
    drift: 14, driftX: [42, 198], driftEdge: 30, /* nearer to an edge than this = it starts the other way */ jumpMin: 50, /* a teleport goes at least this far sideways */ /* from appearing to teleporting it slides sideways (px/s) toward the witch's side, inside these x */
    line: { fadeS: 0.28, w: 5, color: 0xc89cff }, /* the white streak from where it was to where it goes (color = its soft edge) */ pieces: 26, pieceColors: [0xb15bd6, 0xc89cff, 0xffffff],
    glowColor: 0xb98cff, glowR: 78, glowAlpha: 0.95, flashAlpha: 0.32, flashMs: 55,
    // firstS = time into the attack of the first shot (the staff goes up first), everyS = between shots, lastS = length of the attack
    rings: { count: 3, shots: 14, speed: 78, firstS: 0.9, everyS: 0.75, lastS: 2.95 },
    spiral: { shots: 28, step: 0.44, speed: 78, firstS: 0.9, everyS: 0.09, lastS: 3.6 },
    goo: { lanes: [50, 120, 190], y: [195, 290], drift: 50, /* how far the ground carries a landing spot while the blob flies */ clear: 50, firstS: 0.9, everyS: 0.45, lastS: 2.5 },
    charge: { r: 21, colors: [0xffffff, 0xff8a8a, 0xe0243c] }, // the light on the staff tip before and while it shoots (r = its size)
    bar: { w: 160, h: 2.5, y: 46, nameUp: 8, color: 0xc06bff }, // nameUp: the name sits this far above the bar
    // chip: the piece of bar just lost stays pale for holdS, then drains (drain = share of the whole bar per second); bits = pieces that fall off the bar per hit.
    // hurt: below each share of health it puffs dark smoke, more often the lower it is (at = health shares, everyS = seconds between puffs).
    chip: { holdS: 0.45, drain: 0.5, color: 0xffffff, alpha: 0.85, bits: 6, bitColor: 0xffffff, bitLife: [0.9, 1.3], bitSize: [2.5, 4], bitGravity: 220 /* the bits are white and fall far */ }, hurt: { at: [0.6, 0.3], everyS: [0.28, 0.11], colors: [0x9a8aba, 0x6a5a8a, 0xc9b8e8] },
    // dying: a jump to every place of fleeSpots in random order and a last one to dieAt (hopS: how long each takes, each about 2/3 of the one before, so the end is very quick), shakeS holding there
    // with light beams, the explosion, then crumbleS of falling apart. It turns white (white: from, to) over the jumps: all white when it arrives.
    // shake (px): at the hit, on arriving, at the explosion. crumbleBits = pieces falling off per second
    fleeSpots: [[45, 100], [195, 100], [55, 235], [185, 235], [120, 95], [75, 175], [160, 140], [90, 215]], dieAt: [120, 165], hopS: [0.6, 0.45, 0.34, 0.26, 0.2, 0.15, 0.11, 0.08, 0.06], /* 9 jumps (8 spots + the middle), quick from the start */ white: [0.1, 1], shake: [1, 4, 9], shakeS: 1.5, crumbleS: 1.25, crumbleBits: 70, rays: 10, finaleBits: 70,
    coinFans: [{ coins: 10, coinSpread: 70, coinHop: 60 }, { coins: 10, coinSpread: 140, coinHop: 100 }, { coins: 10, coinSpread: 210, coinHop: 135 }] },
  // Difficulty dials (1 = normal). The tune panel (HARD tab) changes them. enemyHp / enemySpeed apply to enemies that spawn after the change; the rest apply at once.
  // How hard each stage is: multiplies enemy health and flying speed (on top of the dials below). Waves: src/waves.js (forest), src/waves-swamp.js (swamp).
  stageDifficulty: { forest: { hp: 0.75, speed: 1, batStagger: 0 }, swamp: { hp: 0.85, speed: 1, batStagger: 20 } }, // batStagger: bats in a line fly this far left / right of it in turn (px); 0 = single file
  // The slime's goo (src/goo.js): fly = seconds in the air, arc = how high it is lobbed, life / fadeS = how long a puddle stays and fades,
  // rx / ry = half size of the landing mark, splashS = the in-between splash (harmless), hitInset = only this far inside the puddle's edge hurts (more = fairer), bubble = acid bubbles (a new one every everyS from-to seconds, each lasts lifeS, inset = how far from the edge, rise = px it floats up), maxThrowY = no throws when the slime is lower than this.
  // The slime mini-boss (src/miniboss.js): max = most of its puddles at once (in the air too), firstS / everyS = seconds to the first throw and between
  // throws, throwY = a slime lower than this does not throw, lowX / lowY = where the low puddle lands (left, right in turn), sideX / sideDy = the others:
  // this far from the screen edge and this much below the thrower, midDy = the middle one lands this far (plus drift) under the lowest slime, midGap = but at least this far above lowY, drift = how far the ground moves while the blob flies, heartAt = which kill drops a heart.
  miniGoo: { max: 4, firstS: 0.8, everyS: 1.1, throwY: 260, lowX: [75, 165], lowY: 355, sideX: 34, sideDy: 20, midDy: 55, midGap: 75, drift: 40, heartAt: 4 },
  goo: { farX: 65, lower: -60, /* it throws to the other side (this far from that edge), this much higher up the screen than itself (minus = up) */ fly: 1.0, arc: 50, life: 8, fadeS: 0.6, rx: 22, ry: 12, apart: { x: 57, y: 36 }, /* two puddles are never nearer than this, sideways or up and down, so they cannot overlap */ splashS: 0.15, hitInset: 3, bubble: { firstS: 0.1, everyS: [0.3, 0.8], lifeS: 0.6, inset: 5, rise: 5 }, depth: 33.1, maxThrowY: 220, second: { dx: 48, dy: -45, delayS: 0.35 } /* the second puddle: this much nearer the middle and further up, thrown this long after the first */ },
  difficulty: { enemyHp: 1, enemySpeed: 1, shotSpeed: 1, shotDelay: 1, myDamage: 1 }, // shotDelay: more = enemies shoot less often
  enemyBullet: { ball: { file: 'shots/fox-ball-red.png', scale: 1, hitSize: 6 }, /* the big round shot of the ring (FoX71) */ poolSize: 100, speed: 100, hitSize: 3, depth: 35, scale: 1.5, file: 'shots/orb-red.png' }, // the red orb of the "Shmup Shots, Explosions and Pickups 16x16" pack (16x16 drawn at 1.5x = 24 px, half of the 48 px it was shown at by mistake: the swell effect forced every shot to 3x). Remove `file` to get the code-drawn pink orb back (it then uses scale 2) // depth 35: above all effects (sparks 20, texts 30), below the HUD (50)

  // pickupRadius: how close the ship must be to grab a coin (logical px). Bigger than the ship hitbox on purpose.
  // Scatter of enemy coins: scatterFadeSec = the sideways speed fades to 0 in this time; scatterJitter = random part (0.2 = up to 20% more or less);
  // hopGravity = how fast the hop turns back into a fall (px/s per s). poolSize = coins on screen at once (more are not made, so keep it generous).
  coin: { thankDelayMs: 600, /* coins from a rescued cat or an opened box cannot be picked up this long, so she sees them pop out */ fallSpeed: 50, value: 5, poolSize: 64, pickupRadius: 10, scatterFadeSec: 0.6, scatterJitter: 0.2, hopGravity: 160 },

  // Crates: hp, coins and speed are set per crate in src/waves.js. coinSpread / coinHop = the fan of coins from an opened box,
  // same meaning as for enemies (see config enemies and coin.scatterFadeSec). poolSize: max crates at once.
  crate: { coinSpread: 130, coinHop: 75, poolSize: 4,
    glow: { r: 40, color: 0xffb030, alpha: 1, pulseMs: 700, sparkEvery: 0.09, sparkColors: [0xffffff, 0xffe9a8, 0xffc2ea] }, // soft light behind a box and little sparks rising from it
    depth: 33.4, onGround: true, // depth: above the colour wash, so the box is easy to see (was under the tree tops). onGround: the chest scrolls at the ground speed (false = its own speed from waves.js)
    fadeHoldMs: 150, fadeMs: 600 }, // opened chest: stays on its last frame this long, then fades out over fadeMs (0 = vanish at once) // (crate size = its art in src/sprites.js, CRATE, 7x7 art px = 21 px)

  // Pickups dropped by marked carrier enemies (drop: 'weapon' / 'heart' in src/waves.js).
  // Pickup grab radius is coin.pickupRadius. heartScoreIfFull: score given for a heart when already at full hearts.
  pickup: {
    depth: 34, // coins, hearts and the potion (and their shine) draw above the colour wash (33) so the wash does not dim them; enemy shots are at 35
    weaponFallSpeed: 67, heartFallSpeed: z(55), heartScoreIfFull: 50, maxLevel: 8, /* green potions: one per wave in waves 1-8; the level bar has this many parts */
    weaponPoolSize: 4, heartPoolSize: 4, // pickups on screen at once
    haloPoolSize: 48,  // glow pictures alive at once (an animated carrier uses 4, a code-drawn one 1)
    haloPulseMs: 500    // one pulse of the carrier glow
  },

  stage: {
    firstWaveDelay: 1.5, // seconds before the first wave starts
    endDelayMs: 1500,    // after the last enemy is gone and nothing is left to pick up, wait this long, then she flies off and STAGE CLEAR shows
    flyOffDip: 45, flyOffAccel: 430, flyOffGone: 30 // the fly-off: first dip speed (px/s, down), how fast she speeds up (px/s per s), how far above the screen counts as gone
  },

  // The bigger death explosion (src/boom.js), our own effects made bigger. kinds = who gets it (all enemies: bat, ghost, dino, vulture). bigMul = size for the big one (dino).
  // puffs = smoke puffs per death, mainScale / sideScale / coreScale = size of the big, the extra and the white one (x the usual puff),
  // spread = how far the extra ones sit (px), gapMs = delay between them, fps = puff speed (usual 60), depth = above enemies (33.5),
  // under coins (34) and enemy shots (35). flashR / flashMs = white flash, bits* / gravity = falling sparks, ring* = our ring,
  // smoke* = lingering smoke, pool = most puffs at once.
  boom: { kinds: ['grunt', 'zigzag', 'shooter', 'skull', 'slime', 'vulture'], bigMul: 1.35, puffs: 3, mainScale: 1.6, sideScale: 1.1, coreScale: 0.8, spread: 14, gapMs: 70, fps: 40, depth: 33.6,
    flashR: 15, flashMs: 120, bits: 18, bitSpeed: 150, bitLife: 0.8, gravity: 260, ringScale: 2.2, ringMs: 300,
    smoke: 3, smokeR: 8, smokeDrift: 34, smokeMs: 900, pool: 16 },
  particles: { poolSize: 140, perExplosion: 8, speed: z(140), lifeMs: 450 },

  // Game feel (no sound). Every number is a knob; 0 turns most things off.
  feel: {
    // last heart: the screen edges flash this many times with a sound, once (each time she drops to one heart). width = how far in the red reaches (px)
    lastHeart: { flashes: 3, ms: 350, delayMs: 300, width: 30, color: '255,40,40', alpha: 0.85 },
    // a whole group shot down (groups of minN or more): sparkles, a ring and a sound where the last one died, no coins. delayMs: it waits for the death explosion to open up; depth: above that smoke, under coins and enemy shots
    groupWipe: { minN: 3, delayMs: 300, depth: 33.8, bits: 28, speed: 160, size: [3.5, 5.5], ringScale: 4, ringMs: 450, colors: [0xffe36b, 0xffffff, 0xff9ae0] },
    hitStopMs: 60,                          // freeze when the player loses a heart
    bigExplosionCount: 16, bigExplosionSpeedMul: 1.3, // shooter / crate dies
    bigShakeMs: 90, bigShakeAmount: 0.004,
    coinSparkCount: 4, coinSparkSpeedMul: 0.5,
    scorePopScale: 0.3, scorePopMs: 160,    // score text grows by this much and settles back
    muzzleMs: 70, muzzleAlpha: 0.8, muzzleSize: 2, muzzleSpread: 3, // muzzleMs: how long the flash shows (a big burst, then a small one); muzzleSpread is unused now (one flash in the middle)
    // flash at the nose on each volley
    levelFlashMs: 160, levelSparkCount: 8,  // green flash on the ship at a weapon upgrade

    // Sparkle trail behind the broom
    trail: true, trailPoolSize: 110, trailY: 22,   // trailY = how far below the ship centre the sparks start
    trailIdleMs: 90, trailMoveMs: 26,            // time between sparks when still / at full speed (lower = more sparks)
    trailLifeMs: 900, trailSpeed: z(75), // medium length: about speed x life = 45 px behind the witch
    trailSize: [2.2, 4], trailColors: [0xff7ad9, 0xc89cff, 0x8fb4ff, 0x5fe6d0, 0xb15bd6, 0xffffff], // spark size (art px, min..max); colours in order: pink, lilac, blue, mint, violet, white (no red or gold: those are for enemy shots and coins)
    trailSpreadX: 4, trailJitter: 8, trailCarry: 0.12, // sideways start spread (px), random sideways speed, share of the witch's speed the sparks keep

    recoilPx: 1,                            // witch squashes by about this many px on each volley (0 = off)
    recoilMs: 90,

    hitKickPx: 2, hitKickMs: 90,            // enemy is pushed back / shaken this much when hit (0 = off)
    impactSparks: 3,                        // cyan-white sparks where a shot lands (0 = off)
    impactSpeedMul: 0.45, impactSize: 2, impactLifeMul: 0.5,

    ringPoolSize: 16, ringDepth: 19, pickupRingExtraMs: 100, // rings at once; draw depth; pickup rings last this much longer
    ringThick: { from: 4, to: 1 }, // every growing circle: line width in px when it appears and at full size (design rule: thinner as it grows)
    potionRing: { diameter: 76, color: 0x56d6e0 }, // the ring when you grab the weapon potion: grows to 76 px, in the potion's teal-blue. Remove it for the old green ring
    deathRing: true, deathRingMs: 280,      // ring puff when something dies / is picked up
    deathRingScale: 1.45, bigDeathRingScale: 2.4, // final ring size in art pixels x PX (small enemies / imp, crate, pickups)

    popText: false, popTextMs: 650, popTextRise: z(26), popTextSize: 12, popPoolSize: 10, popTextEdge: 14, popTextOffsetY: 24, // floating "+10" at kills and coins
    magnetRadius: 34, magnetTakeDist: 8, magnetSpeed: z(300),  // coins, potions and needed hearts fly to the witch from this far (0 = off). This is MAGNET level 0; the shop raises it (CONFIG.shop)

    hitFlashMs: 140,                        // white-pink screen flash when the witch is hit (0 = off)
    hitFlashStrength: 0.3, flashColor: 0xffcdd7, flashDepth: 25, // start strength 0..1 (low so shots stay visible); depth must stay below enemyBullet.depth
    heartPopMs: 350, heartPopScale: 0.7, heartShakePx: 2, // lost heart pops and shakes in the HUD

    enemyShotPulse: 0, enemyShotPulseMs: 360, // enemy shots swell and shrink a little (0 = off)
    fireFlashScale: 0.9, fireFlashMs: 220, fireFlashAlpha: 0.7,                    // small white ring at an enemy when it fires (0 = off)

    endEaseMs: 300,                         // fade-in of the game over / stage clear screen (0 = instant)
    cloudBoost: 0.25, cloudEase: 4                        // clouds scroll this much faster (extra x) when the witch flies up fast (0 = off)
  },

  // HUD layout (logical px on the 240-wide screen)
  hud: {
    margin: 4,
    medalSize: 16, medalGap: 5, goalBox: 16, // goal icons top left: row height, gap, size of the box every icon is fitted into (px)
    versionSize: 8, versionAlpha: 0.9, versionStroke: 3, versionGap: 2, // version text under the medals (px, 0..1, outline px, gap under medals)
    rowOffset: 22,                  // bars (and wave dots) start this far below the top margin; below the score text even when it pops
    heartStep: z(26), heartY: 6,    // distance between hearts; heart centre below the top margin
    barW: 8, barH: 5, barGap: 1,
    showWaveIndicator: false, // the 10 wave dots under the hearts: false = hidden (Omri, v0.3.2). true brings them back
    pip: 5, pipGap: 2, pipBlinkMs: 350
  }
};

// SWAMP (stage 2): the same engine as the forest (makeForest in PlayScene.js), so it starts as a copy of every forest number and
// only the numbers below are different. Pictures: "Murky Swamp" pack, see CREDITS.md. A name ending in _anim is an 8-frame strip
// (assets/swamp/<name>.png) that plays by itself; any other name is a single picture.
CONFIG.background.swamp = {
  ...CONFIG.background.forest,
  groundColor: 0x444f3c, // murky green-brown from the pack palette (mid-dark, not black, so red shots and gold coins stay easy to see)
  files: {
    trees: ['willow_0_anim', 'willow_1_anim', 'cypress_tree_0_anim', 'cypress_tree_1_anim', 'swamp_tree_0_anim', 'swamp_tree_1_anim', 'swamp_tree_2_anim', 'gnarled_oak_0_anim', 'gnarled_oak_1_anim'], // edge walls + big trees (all drawn 100 px wide)
    bushes: ['reeds_0_anim', 'reeds_1_anim', 'cattails_0_anim', 'cattails_1_anim', 'bog_cotton_0_anim', 'water_hyacinth_0_anim', 'sundew_0_anim', 'pitcher_plants_0_anim', 'glow_mushrooms_0_anim', 'skunk_cabbage_0'], // low plants on the path
    smalls: ['mossy_log_0', 'mossy_log_1', 'fallen_mossy_trunk_0', 'fallen_mossy_trunk_1', 'hollow_stump_0', 'willow_stump_0_anim', 'lily_pads_0', 'toad_pad_0', 'stepping_stones_0', 'stepping_stones_1'], // logs, stumps, pads, stones
    rocks: ['moss_lump_0', 'moss_lump_1', 'moss_boulder_0', 'moss_boulder_1'],   // small rocks
    bigRocks: ['frog_rock_0', 'frog_rock_1', 'moss_boulder_0', 'moss_boulder_1'] // rare big rocks (cat spots)
  },
  animFps: 2.5, animFrames: 8, // animated strips: pictures per second, frames per strip (each one starts at a random frame)
  midBushScale: [1, 1.3], midSmallScale: [1, 1.2], // swamp props keep their own size (a log stays longer than a lily pad): size multiplier (min, max) instead of a fixed width
  midBushCount: 2, midSmallCount: 1,
  rockScale: [1, 1.4], bigRockScale: 1.5,
  patchCount: 8, blobVariants: 6, blobSize: [20, 40], blobCell: 2, // dark still-water pools instead of grass blobs
  blobColor: 0x2d4745, blobColor2: 0x3a5955,                       // pool colour (dark teal) and its lighter specks
  treeShadow: { on: true, angleDeg: 55, lenMul: 0.6, alpha: 0.28, color: 0x0a120c, depth: -9 },
  // Lanterns beside the path (swamp only; depth -8.2 = like the chests: under the tree tops, above shadows and rocks): file = strip in assets/swamp (8 frames), w/h = one frame, glowDx/glowDy = where the lamp is (art px from the picture centre, found from its brightest green pixels; dx flips with the picture).
  // Glow = flat rings, added as light (r in texels, one texel = glow.cell px) in green, flickering in steps (alpha list, stepFps per second). bugs = little lights flying around, bugSize px.
  lanterns: { on: true, count: 3, scale: 0.75, fps: 4, stepFps: 6, depth: -8.2, laneX: [[52, 84], [156, 188]], gapY: [220, 480],
    files: [
      { file: 'bog_lantern_post_1_anim', w: 24, h: 29, glowDx: -2.8, glowDy: -1.8 },
      { file: 'buoy_lantern_0_anim', w: 26, h: 26, glowDx: 0, glowDy: -4.3 },
      { file: 'buoy_lantern_1_anim', w: 26, h: 20, glowDx: 0.6, glowDy: -4.6 },
      { file: 'lantern_1_anim', w: 24, h: 52, glowDx: 1.3, glowDy: -0.6 },
      { file: 'witch_lantern_0_anim', w: 24, h: 41, glowDx: -1.2, glowDy: -7.3 }
    ],
    glow: { cell: 2, rings: [{ r: 2, color: 0xb8ff90, alpha: 0.46 }, { r: 4, color: 0x4fe070, alpha: 0.28 }, { r: 7, color: 0x2fbf6a, alpha: 0.14 }], flicker: [1, 0.8, 1, 0.65, 0.9, 1, 0.75] },
    bugs: 3, bugSize: 1.5, bugSpeed: 0.3, bugColor: 0xe6ff8a }, // bugSize in px (a bit smaller than 2), bugSpeed = how fast they circle (was 0.5)
  light: { on: true, depth: -6, // fog: big, very soft, pale grey-green patches (same code as the forest cloud shadows) drifting over the floor
    shadowCount: 5, shadowVariants: 3, shadowSize: 64, shadowCell: 4, shadowGapY: 300, shadowSpeedMul: 1.5, shadowDrift: 5, shadowAlpha: 0.12, shadowColor: 0xb4c2b0,
    shaftCount: 0, shaftScale: [1, 1], shaftAngleDeg: 0, shaftAlpha: [0, 0], shaftPulse: 0, shaftDrift: 0 } // no light shafts in the swamp
};
