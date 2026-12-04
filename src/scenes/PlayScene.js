import { sfx, music, ringSound, pauseSound } from '../sound.js';
import { CONFIG as C, hex } from '../config.js';
import { makeAllTextures, makeGoalIcons, loadGoalArt, PX } from '../sprites.js';
import { STAGE1 } from '../waves.js';
import { STAGE2 } from '../waves-swamp.js';
import { Goo } from '../goo.js';
import { MiniBoss } from '../miniboss.js';
import { Boss, loadBossArt } from '../boss.js';
import { WaveRunner, initPath, followPath } from '../waves-runner.js';
import { Cats, loadCatArt } from '../cats.js';
import { Hud, FONT, fpx } from '../hud.js';
import { Tune, tuneEnabled } from '../tune.js';
import { makeBoldShot, boldScale } from '../shots.js';
import { Medals, goalsOf } from '../medals.js';
import { addBank, loadLevel, upgradeValue } from '../bank.js';
import { bgName, W, H, R, DEG, TAU, DEATH_TINTS, WITCH_TINTS, GREEN_TINTS, COIN_TINTS } from './play/shared.js';
import { BackgroundPart } from './play/background.js';
import { EffectsPart } from './play/effects.js';
import { EndscreenPart } from './play/endscreen.js';
import { ControlsPart } from './play/controls.js';
import { PausePart } from './play/pause.js';
import { addParts } from './mixin.js';
import { testKind, startTest } from '../testrun.js';

export class PlayScene extends Phaser.Scene {
  constructor() { super('Play'); }

  init(data) {
    this.startData = data && data.theme ? { theme: data.theme } : undefined; // passed again on restart
    this.bg = bgName(this.startData && this.startData.theme);
    this.stageTheme = this.bg === 'swamp' ? 'swamp' : 'forest'; // which saved medals / best score belong to this run
    this.stageWaves = this.stageTheme === 'swamp' ? STAGE2 : STAGE1; // every stage has its own wave list
  }

  // Loads the witch sheet (assets/witch, art by Svetlana Kushnariova and Jordan Irwin, see CREDITS.md).
  preload() {
    const w = new URLSearchParams(window.location.search).get('witch') === '1' ? 1 : (new URLSearchParams(window.location.search).get('witch') === '2' ? 2 : C.ship.witch);
    const SP = C.enemies.sprites; // animated enemy sheets (assets/enemies); types without an entry keep the code-drawn picture
    for (const t in SP) this.load.spritesheet('en_' + t, 'assets/enemies/' + SP[t].file + '?v=' + C.version, { frameWidth: SP[t].frameW, frameHeight: SP[t].frameH, spacing: SP[t].spacing || 0 });
    this.load.spritesheet('witch', 'assets/witch/witch-' + w + '.png' + '?v=' + C.version, { frameWidth: 24, frameHeight: 32 });
    loadCatArt(this, C.version); // the cats (assets/cats)
    if (this.stageTheme === C.boss.stage) loadBossArt(this);
    loadGoalArt(this, C.version); // goal icons and the star (the menu loads them too)
    if (!this.textures.exists('stage_' + this.stageTheme)) this.load.image('stage_' + this.stageTheme, 'assets/ui/stage-' + this.stageTheme + '.png?v=' + C.version); // its picture, on top of the end screen
    if (!this.textures.exists('ui_panel-parchment')) this.load.image('ui_panel-parchment', 'assets/ui/ui-panel-parchment.png?v=' + C.version); // the box of the end screen
    if (!this.textures.exists('ui_gear')) this.load.image('ui_gear', 'assets/ui/ui-gear.png?v=' + C.version); // the Options picture button
    if (!this.textures.exists('ui_med-button')) this.load.image('ui_med-button', 'assets/ui/ui-med-button.png?v=' + C.version); // the menu's button (a stage started from the menu has it already)
    if (!this.textures.exists('ui_med-button2')) this.load.image('ui_med-button2', 'assets/ui/ui-med-button2.png?v=' + C.version);
    const K = C.sprites; // coin / heart / chest / puff strips (assets/pickups, assets/fx); a thing without an entry keeps its code-drawn picture
    const strip = (key, d) => this.textures.exists(key) || this.load.spritesheet(key, 'assets/' + d.file + '?v=' + C.version, { frameWidth: d.frameW, frameHeight: d.frameH });
    if (K.coin) strip('sp_coin', K.coin);
    if (K.heartPickup) for (const n of ['idle', 'drop', 'collect', 'shine']) if (K.heartPickup[n]) strip('sp_heart_' + n, K.heartPickup[n]);
    if (K.crate) { strip('sp_crate_idle', K.crate.idle); strip('sp_crate_break', K.crate.break); }
    if (K.poof) strip('sp_poof', K.poof);
    if (K.weaponGem) strip('sp_gem', K.weaponGem);
    if (K.stunned) strip('sp_stunned', K.stunned);
    if (C.bullet.fire) strip('sp_fire', C.bullet.fire);
    if (C.enemyBullet.file) this.load.image('eb_pic', 'assets/' + C.enemyBullet.file + '?v=' + C.version); // enemy shot picture (shmup pack, capttainjack); without it the code-drawn orb is used
    if (C.enemyBullet.ball) this.load.image('eb_ball', 'assets/' + C.enemyBullet.ball.file + '?v=' + C.version); // the ring shooter's shot
    const LN = this.bg === 'swamp' ? C.background.swamp.lanterns : null; // swamp lanterns (8-frame strips, see makeLanterns)
    if (LN) LN.files.forEach((f, i) => this.load.spritesheet('lan_' + i, 'assets/swamp/' + f.file + '.png' + '?v=' + C.version, { frameWidth: f.w, frameHeight: f.h }));
    if (this.bg === 'swamp') { // swamp pictures (assets/swamp, pack "Murky Swamp", see CREDITS.md): only the ones listed in config are loaded
      const A = C.background.swamp.files;
      new Set([...A.trees, ...A.bushes, ...A.smalls, ...A.rocks, ...A.bigRocks]).forEach(n => this.load.image('sw-' + n, 'assets/swamp/' + n + '.png' + '?v=' + C.version));
    } else {
      // Forest background sheets (assets/forest, licence UNKNOWN for now, see CREDITS.md)
      this.load.image('forestPlants', 'assets/forest/plants.png' + '?v=' + C.version);
      this.load.image('forestRocks', 'assets/forest/rocks.png' + '?v=' + C.version);
    }
  }

  create() {
    makeAllTextures(this);
    makeBoldShot(this); // the enemy shot that stands out (src/shots.js)
    ringSound(null); pauseSound(false); music(this.bg === 'forest' ? 'forest' : null); // only the forest has its own music so far
    if (C.sprites.poof) { // death smoke in the main colour of each enemy (and the chest): a tinted copy of the poof sheet per type, made once (no tint at draw time, so it also works in CANVAS mode)
      const smoke = { ...Object.fromEntries(Object.keys(C.enemies.sprites).map(t => [t, C.enemies.sprites[t].smokeColor !== undefined ? C.enemies.sprites[t].smokeColor : this.mainColour('en_' + t)])), crate: DEATH_TINTS.crate[0] };
      for (const t in smoke) {
        this.makeTintSheet('sp_poof', 'sp_poof_' + t, smoke[t]);
        if (!this.anims.exists('poof_' + t)) this.anims.create({ key: 'poof_' + t, frames: this.anims.generateFrameNumbers('sp_poof_' + t, { start: 0, end: C.sprites.poof.frames - 1 }), frameRate: C.sprites.poof.fps, repeat: 0 });
      }
    }
    this.makeShineTextures(); // muzzle flash and coin shine pictures (pixel patterns drawn once)
    this.makeRingPictures();
    const WG = C.sprites.weaponGem; // the weapon potion is turned green by shifting every colour's hue once (a recoloured copy, so it works in WebGL and CANVAS)
    if (WG && WG.hueShift) this.makeHueSheet('sp_gem', 'sp_gem_g', WG.hueShift, WG.hueRange, WG.valueMul, WG.satMul);
    if (C.bullet.fire && C.bullet.fire.hueShift) this.makeHueSheet('sp_fire', 'sp_fire_b', C.bullet.fire.hueShift);
    for (const t in C.enemies.sprites) this.makeWhiteSheet('en_' + t); // white copies of the enemy sheets for the hit flash (works in WebGL and in the older CANVAS mode)
    for (const t in C.enemies.sprites) { // one flap/bob loop per sprite type, made once (textures and animations persist across restarts)
      const d = C.enemies.sprites[t], key = 'en_' + t + '_loop';
      if (!this.anims.exists(key)) this.anims.create({ key, frames: d.frames.map(f => ({ key: 'en_' + t, frame: f })), frameRate: d.fps, repeat: -1 });
    }
    const K = C.sprites, mkAnim = (key, tex, d, repeat) => { // pickup / fx animations, made once
      if (!this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, { start: 0, end: d.frames - 1 }), frameRate: d.fps, repeat });
    };
    if (K.stunned) mkAnim('stunned', 'sp_stunned', K.stunned, -1);
    if (C.bullet.fire) mkAnim('fire_shot', this.textures.exists('sp_fire_b') ? 'sp_fire_b' : 'sp_fire', C.bullet.fire, -1);
    if (K.coin) mkAnim('coin_spin', 'sp_coin', K.coin, -1);
    if (K.heartPickup) { mkAnim('heart_idle', 'sp_heart_idle', K.heartPickup.idle, -1); mkAnim('heart_drop', 'sp_heart_drop', K.heartPickup.drop, 0); mkAnim('heart_collect', 'sp_heart_collect', K.heartPickup.collect, 0); }
    if (K.crate) { mkAnim('crate_idle', 'sp_crate_idle', K.crate.idle, -1); mkAnim('crate_break', 'sp_crate_break', K.crate.break, 0); }
    if (K.poof) mkAnim('poof', 'sp_poof', K.poof, 0);
    if (K.weaponGem) mkAnim('gem_spin', this.textures.exists('sp_gem_g') ? 'sp_gem_g' : 'sp_gem', K.weaponGem, -1);
    // The canvas is R times bigger than the game (sharp text); the camera zooms back so all numbers stay logical.
    this.cameras.main.setZoom(R).centerOn(W / 2, H / 2);
    this.score = 0;
    this.freezeMs = 0;    // hit-stop: game is frozen while > 0
    this.shipFlashUntil = 0; this.muzzleUntil = 0;
    this.recoil = 0; this.trailT = 0; this.trailN = 0; this.vx = 0; this.vy = 0; this.cloudMul = 1; // feel state
    this.hearts = C.ship.hearts;
    this.over = false; this.endBtns = []; this.bankDraw = null; this.newTags = [];
    this.invulnUntil = 0;
    this.nextShot = 0;
    // Debug helpers (type them after the web address): ?wave=N starts the stage at wave N (1-10); ?god=1 = no damage (hits still counted).
    const q = new URLSearchParams(window.location.search);
    this.god = q.get('god') === '1';
    this.testRun = testKind(); // ?test=... (src/testrun.js): saves nothing
    const miniWave = this.stageWaves.findIndex(w => w.groups.some(g => g.mini)) + 1; // 0: this stage has no mini-boss
    const startWave = Phaser.Math.Clamp((this.testRun === 'boss' ? this.stageWaves.length + 1 : this.testRun === 'mini' ? miniWave : this.testRun === 'late' ? 7 : parseInt(q.get('wave'), 10)) || C.testing.wave, 1, this.stageWaves.length + (this.stageTheme === C.boss.stage ? 1 : 0)) - 1; // ?wave=N, or the tune panel's TEST tab (one past the last wave = straight to the boss)
    this.weaponLevel = C.testing.level >= 0 ? Math.min(C.pickup.maxLevel, C.testing.level) : Math.min(C.pickup.maxLevel, startWave - (this.testRun === 'late' ? 1 : 0)); /* the mini-boss wave drops no potion */ // wave=N starts with weapon level N-1 so later waves can be tried fairly
    this.runner = new WaveRunner(this.stageWaves, startWave, C.stage.firstWaveDelay);
    this.hooks = { enemy: (cg, i) => { if (this.cats) this.cats.onWave(cg.w); this.spawnEnemy(cg, i); }, // a cat appears when the first enemy of its wave spawns
       crate: cc => this.spawnCrate(cc) };
    this.enemyCount = 0;  // enemies alive now
    this.leaving = false; // true while she flies off the top at the end of the stage
    this.clearAt = 0;     // time when STAGE CLEAR shows (0 = not yet)
    // Counters for the medals later (shown only on the result screen for now)
    this.enemiesSpawned = 0; this.enemiesKilled = 0; this.coinsSpawned = 0; this.coinsCollected = 0; this.hitsTaken = 0;
    this.coinsBanked = 0; // coins of this run that went into the saved bank
    this.refreshUpgrades(); // bought levels (Cauldron shop)

    this.makeBackground();
    this.makeLanterns();
    this.makePools();
    this.makeShip();
    const waveTotals = this.stageWaves.map(w => w.groups.reduce((n, g) => n + g.n, 0));
    this.goalKeys = goalsOf(this.stageTheme).filter(k => k !== 'cats' || C.cats.atWave.some(w => w >= startWave)); // the goals (stars) of this stage (a run that starts late, by the tune jump, has no cats)
    const bossCount = this.stageTheme === C.boss.stage ? 1 : 0; // the boss counts for the kill-all star
    this.medals = new Medals(waveTotals.slice(startWave).reduce((a, b) => a + b, 0) + bossCount, this.goalKeys);
    makeGoalIcons(this); // goal pictures (after the coin and heart sheets are loaded)
    this.hud = new Hud(this, waveTotals, startWave);
    this.hud.setLevel(this.weaponLevel);
    this.cats = new Cats(this, startWave); // 3 cats to rescue (src/cats.js)
    this.boss = bossCount ? new Boss(this) : null; // after the last wave (src/boss.js)

    // Input: relative drag. The ship moves by the same amount as the finger (or held mouse) moves.
    // Touching somewhere else does not move the ship. Only one pointer steers; others are ignored.
    this.dragId = null;
    this.dragFrom = new Phaser.Math.Vector2();  // finger position at touch start
    this.lastFinger = new Phaser.Math.Vector2(); this.dragLive = false; // drag control: finger position last frame, and whether the touch dead zone has been left
    this.shipFrom = new Phaser.Math.Vector2();  // ship position at touch start
    this.finger = new Phaser.Math.Vector2();    // finger position now
    // Controls: 'stick' = virtual stick (the ring appears where the thumb lands, the witch flies where you push),
    // 'drag' = the code above. Choose in config.ship.controls or with ?ctl=stick / ?ctl=drag.
    // 'mouse' = the witch follows the mouse pointer (no click needed). It is the automatic choice on a desktop browser (a mouse: hover + fine pointer), never on a phone. ?ctl=mouse forces it, ?ctl=stick / ?ctl=drag force the others.
    const desktop = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    const ctl = q.get('ctl') || (C.ship.mouseOnDesktop && desktop ? 'mouse' : C.ship.controls);
    this.stickMode = ctl === 'stick';
    this.mouseMode = ctl === 'mouse';
    this.mouseSeen = false; // the witch waits where she is until the mouse has moved over the game
    this.stickC = new Phaser.Math.Vector2(W / 2, C.stick.restY); // ring centre
    this.stickV = new Phaser.Math.Vector2();                     // witch speed from the stick
    this.stopT = new Phaser.Math.Vector2(); this.stopping = false; // soft stop: where she settles after the thumb is lifted
    this.makeStickArt();
    // Tuning panel (only with ?tune=1): gear under the hearts, opens a panel and pauses the game
    this.tune = tuneEnabled() ? new Tune(this,
      () => { this.physics.world.pause(); this.dragId = null; this.stickV.set(0, 0); this.stopping = false; this.stickC.set(W / 2, C.stick.restY); },
      () => this.physics.world.resume()) : null;
    this.paused = false; this.pauseUi = null;
    this.makePauseButton();
    this.game.events.on('hidden', this.pauseGame, this); // the phone app goes to the background: pause by itself
    this.events.once('shutdown', () => { this.game.events.off('hidden', this.pauseGame, this); this.anims.resumeAll(); });
    this.input.on('pointerdown', p => {
      if (this.paused) { this.pauseTap(p.x / R, p.y / R); return; } // the pause screen takes every touch
      if (this.tune && this.tune.press(p.x / R, p.y / R)) return; // the panel used this touch
      if (!this.over && this.pauseHit(p.x / R, p.y / R)) { this.pauseGame(); return; }
      if (this.over) { // the end screen: only its two buttons do something
        if (this.time.now <= this.restartAt) return;
        const b = this.endBtns.find(b => Math.abs(p.x / R - b.x) <= b.w / 2 && Math.abs(p.y / R - b.y) <= b.h / 2);
        if (b) { sfx('tap'); b.action(); }
        return;
      }
      if (this.dragId !== null) return;
      this.dragId = p.id;
      this.dragFrom.set(p.x / R, p.y / R); // pointer is in canvas pixels, the game is R times smaller
      this.finger.copy(this.dragFrom);
      this.shipFrom.set(this.target.x, this.target.y); // from the target, so no jump while the ship is still catching up
      this.lastFinger.copy(this.finger); this.dragLive = false; // drag: the witch only follows after the thumb has moved dragSlopPx
      if (this.stickMode) this.stickC.copy(this.finger); // the ring appears under the thumb
    });
    this.input.on('pointermove', p => {
      if (this.paused) { if (p.isDown && this.pauseUi) this.pauseVolume(p.x / R); return; } // drag a volume slider
      if (this.mouseMode) { this.mouseSeen = true; return; }
      if (p.id !== this.dragId || !p.isDown || this.over) return;
      this.finger.set(p.x / R, p.y / R);
      // (drag: the witch is moved in moveShip from the finger's movement each frame)
    });
    const release = p => { if (this.tune) this.tune.release(); if (p.id === this.dragId) { this.dragId = null; if (this.stickMode) this.stickC.set(W / 2, C.stick.restY); } };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);

    // ?debug=1: a small line under the version (drawing mode, speed, controls) so a problem on one device can be read off the screen
    this.dbg = q.get('debug') ? this.add.text(4, 38, '', { fontSize: '8px', color: '#ffffff', stroke: '#000000', strokeThickness: 0}).setDepth(90) : null;
    this.dbgAt = 0;
    const glOk = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })(); // can this browser make a WebGL picture at all?
    this.dbgInfo = () => 'v' + C.version + ' ' + (this.game.config.renderType === Phaser.WEBGL ? 'WEBGL' : 'CANVAS') + ' gl:' + (glOk ? 'yes' : 'no') + ' ' + Math.round(this.game.loop.actualFps) + 'fps ' + (this.mouseMode ? 'mouse' : (this.stickMode ? 'stick' : 'drag'));

    // Collisions
    this.physics.add.overlap(this.bullets, this.enemies, (b, e) => this.bulletHitsEnemy(b, e));
    this.physics.add.overlap(this.bullets, this.crates, (b, c) => this.bulletHitsCrate(b, c));
    this.physics.add.overlap(this.ship, this.enemyBullets, (s, b) => { this.kill(b); this.hurtPlayer(); });
    this.physics.add.overlap(this.ship, this.enemies, (s, e) => { if (e.onScreen && this.hurtPlayer() && C.ship.ramKillsEnemy) this.crashEnemy(e); });
    this.physics.add.overlap(this.ship, this.coins, (s, c) => {
      this.kill(c); sfx('coin'); this.coinsCollected++; this.addScore(C.coin.value);
      if (!this.testRun) addBank(1); this.coinsBanked++; // saved at once, so dying or leaving keeps it
      this.pop(c.x, c.y, '+' + C.coin.value);
      this.burst(c.x, c.y, C.feel.coinSparkCount, COIN_TINTS, C.feel.coinSparkSpeedMul, 3); // coin pop
    }, (s, c) => !(c.wait > 0) && this.pulledIn(c));
    this.physics.add.overlap(this.ship, this.weaponUps, (s, p) => { this.kill(p); this.weaponUp(); }, (s, p) => this.pulledIn(p));
    this.physics.add.overlap(this.ship, this.heartUps, (s, p) => { this.kill(p); this.heartUp(p.x, p.y); }, (s, p) => this.hearts < C.ship.hearts && this.pulledIn(p)); // with all hearts full the heart is not picked up: it keeps falling and can be caught after a hit
    // (crates are in no ship overlap: the ship flies through them)
    if (this.testRun) startTest(this, this.testRun);
  }

  makePools() {
    const mk = (key, size) => this.physics.add.group({ defaultKey: key, maxSize: size });
    this.bullets = mk('pbullet', C.bullet.poolSize);
    this.enemyBullets = mk('ebullet', C.enemyBullet.poolSize);
    this.enemies = mk('grunt', C.enemies.poolSize);
    this.goo = new Goo(this); // the slime's blobs and puddles
    this.mini = new MiniBoss(this);
    this.coins = mk('coin', C.coin.poolSize);
    if (this.shinePost) this.events.off('postupdate', this.shinePost); // (never call off() without the function: it would remove EVERY postupdate listener, physics included)
    // the shine follows its coin / potion / heart AFTER physics moved them (before, it was one frame behind: visible on fast coins)
    // no children = the groups of the last run, while the next stage still loads (this crashed: swamp, menu, forest)
    this.shinePost = () => { if (!this.coins || !this.coins.children) return; const t = this.time.now; this.updateShine(t); this.updateHeartShine(t); };
    this.events.on('postupdate', this.shinePost);
    this.shinePools = { coin: [], heart: [], potion: [] }; this.heartShineSp = null; // beams + glow + twinkle for every drop, made on demand
    this.crates = mk('crate', C.crate.poolSize);
    this.weaponUps = mk('weaponUp', C.pickup.weaponPoolSize);
    this.heartUps = mk('heartUp', C.pickup.heartPoolSize);
    this.sparks = this.add.group({ defaultKey: 'square', maxSize: C.particles.poolSize });
    this.flashPool = this.add.group({ defaultKey: 'square', maxSize: 30 }); // white hit-flash copies of enemies
    this.halos = this.add.group({ defaultKey: 'square', maxSize: C.pickup.haloPoolSize }); // glowing outlines of carriers
    this.glows = this.add.group({ defaultKey: 'enemyGlow', maxSize: C.enemies.glow.poolSize }); // a soft dark aura behind every enemy (not bosses)
    this.trail = this.add.group({ defaultKey: 'square', maxSize: C.feel.trailPoolSize }); // broom sparkles (own pool so bursts never starve it)
    this.fxGroups = [this.sparks, this.trail];
    // screen flash: one reused rectangle, below the enemy shots so it never hides them
    this.flash = this.add.rectangle(W / 2, H / 2, W, H, C.feel.flashColor, 1).setDepth(C.feel.flashDepth).setAlpha(0);
    this.flashT = 0;
    // colour wash over the whole play field so art from different packs looks like one palette (a flat colour at low strength; shots, coins and the HUD stay above it). ?tint=0 turns it off.
    const TN = C.tint, tq = new URLSearchParams(window.location.search).get('tint'), tb = new URLSearchParams(window.location.search).get('tintblend');
    if (TN && TN.on && tq !== '0' && TN[this.stageTheme]) this.add.rectangle(W / 2, H / 2, W, H, TN[this.stageTheme].color, TN[this.stageTheme].alpha).setBlendMode(tb !== null ? Number(tb) : (TN[this.stageTheme].blend || 0)).setDepth(TN.depth); // ?tintblend=4 = OVERLAY (only the CANVAS mode draws it: use ?render=canvas), 2 = multiply, 3 = screen
    this.rings = this.add.group({ defaultKey: 'fxRing', maxSize: C.feel.ringPoolSize });  // expanding ring puffs
    const K = C.sprites, mkFx = (n, tex) => { // one-shot animation sprites, made once; each hides itself when its animation ends
      const a = [];
      for (let i = 0; i < n; i++) a.push(this.add.sprite(0, 0, tex, 0).setActive(false).setVisible(false).on('animationcomplete', (anim, frame, sp) => { // a broken chest stays on its last frame, then fades out (crate.fadeHoldMs / fadeMs); everything else hides at once
        const hide = () => sp.setActive(false).setVisible(false);
        if (anim.key === 'crate_break' && C.crate.fadeMs > 0) this.tweens.add({ targets: sp, alpha: 0, delay: C.crate.fadeHoldMs, duration: C.crate.fadeMs, onComplete: hide });
        else hide();
      }));
      return a;
    };
    this.poofPool = K.poof ? mkFx(K.poof.poolSize, 'sp_poof') : [];
    this.boomPool = mkFx(C.boom.pool, K.poof ? 'sp_poof' : '__DEFAULT'); // the puffs of the bigger explosion (src/boom.js)
    if (K.poof) { this.makeTintSheet('sp_poof', 'sp_poof_core', 0xffffff); if (!this.anims.exists('poof_core')) this.anims.create({ key: 'poof_core', frames: this.anims.generateFrameNumbers('sp_poof_core', { start: 0, end: K.poof.frames - 1 }), frameRate: K.poof.fps, repeat: 0 }); } // its white middle
    this.fxPool = K.crate || K.heartPickup ? mkFx(K.fxPoolSize, K.crate ? 'sp_crate_break' : 'sp_heart_collect') : [];
    this.pops = []; // floating score texts, made once and reused
    for (let i = 0; i < C.feel.popPoolSize; i++) {
      this.pops.push(this.add.text(0, 0, '', { ...FONT, fontSize: fpx(C.feel.popTextSize) + 'px', color: hex(C.menu.pal.cream), stroke: hex(C.menu.pal.shadow), strokeThickness: 0})
        .setOrigin(0.5).setDepth(30).setVisible(false));
    }
    // muzzle flash: two small white pixels at the nose, shown for a few ms on every volley
    this.muzzle = [0].map(() => this.add.image(0, 0, 'muzzleA').setScale(C.feel.muzzleSize).setAlpha(C.feel.muzzleAlpha).setDepth(C.ship.depth + 0.1).setVisible(false));
  }

  makeShip() {
    const SS = C.ship.spriteScale;
    // The witch is an animated sheet (3 columns x 4 rows of 24x32; rows: back view, flying right, front, flying left).
    const A = this.anims, fps = C.ship.animFps;
    const defs = { witch_n: [0, 1, 2, 1], witch_e: [3, 4, 5, 4], witch_w: [9, 10, 11, 10] };
    for (const key in defs) {
      if (!A.exists(key)) A.create({ key, frames: defs[key].map(f => ({ key: 'witch', frame: f })), frameRate: fps, repeat: -1 });
    }
    this.witchAnim = 'witch_n';
    this.ship = this.physics.add.sprite(W / 2, C.ship.startY, 'witch', 1).setScale(SS).setDepth(C.ship.depth); // above the colour tint (33)
    { // the muzzle flash must never sit above her sprite (a taller hat): find the top row of the art once and keep the flash a few px below it
      this.muzzleDy = C.ship.muzzleY;
      try {
        const fr = this.textures.getFrame('witch', 1), cv = document.createElement('canvas'); cv.width = fr.cutWidth; cv.height = fr.cutHeight;
        const cx = cv.getContext('2d'); cx.drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
        const d = cx.getImageData(0, 0, cv.width, cv.height).data; let top = 0;
        outer: for (; top < cv.height; top++) for (let x = 0; x < cv.width; x++) if (d[(top * cv.width + x) * 4 + 3] > 20) break outer;
        this.muzzleDy = Math.min(C.ship.muzzleY, (cv.height / 2 - top) * SS - 3);
      } catch (e) { /* keep the config value */ }
    }
    this.ship.play('witch_n');
    const ST = C.sprites.stunned; // stars and sparks circling over her head for a moment after a hit
    this.stunUntil = 0;
    this.stunFx = ST ? this.add.sprite(0, 0, 'sp_stunned', 0).setScale(ST.scale).setDepth(C.ship.depth + 0.2).setVisible(false) : null;
    const hb = 2 * C.ship.hitRadius / SS; // body size is in art pixels; centred on the sprite (hitbox stays tiny whatever the sprite size)
    this.ship.body.setSize(hb, hb);
    this.target = new Phaser.Math.Vector2(this.ship.x, this.ship.y); // where the finger wants the ship
  }

  // Ease the ship toward the target (light inertia, no overshoot) and bank it a little.
  // The finger sets the TARGET: ship start + finger movement x sensitivity. The ship eases toward it in moveShip().
  aimTarget() {
    const S = C.ship;
    this.target.x = Phaser.Math.Clamp(this.shipFrom.x + (this.finger.x - this.dragFrom.x) * S.dragSensitivity, S.margin, W - S.margin);
    this.target.y = Phaser.Math.Clamp(this.shipFrom.y + (this.finger.y - this.dragFrom.y) * S.dragSensitivity, S.margin, H - S.margin);
  }

  // ---------- helpers ----------
  spawn(group, key, x, y, scale = PX) {
    const o = group.get(x, y, key);
    if (!o) return null; // pool full: skip, never create more
    o.setTexture(key).setActive(true).setVisible(true).setScale(scale).clearTint().setAlpha(1);
    o.kick = 0; o.ox = 0; o.oy = 0; // hit knock-back state
    o.body.enable = true;
    o.body.reset(x, y);
    o.body.setSize(o.width, o.height);
    return o;
  }

  kill(o) {
    o.setActive(false).setVisible(false);
    o.body.enable = false;
    o.body.setVelocity(0, 0);
  }

  // Start a one-shot animation sprite from a pool (no new objects). Returns it, or null when the pool is busy.
  playFx(pool, tex, anim, x, y, scale, depth, tint) {
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      if (s.active) continue;
      s.setTexture(tex).setPosition(x, y).setScale(scale).setDepth(depth).setAlpha(1).setActive(true).setVisible(true);
      if (tint === null || tint === undefined) s.clearTint(); else s.setTint(tint);
      s.play(anim);
      return s;
    }
    return null;
  }

  addScore(n) { this.score += n; this.hud.setScore(this.score, true); }
  syncMedals() { this.hud.setMedals(this.medals.state); }

  // ---------- gameplay ----------
  update(time, delta) {
    if (this.paused) return; // pause screen open: everything waits
    if (this.tune) { this.tune.update(time); if (this.tune.open) return; } // panel open = game paused
    if (this.freezeMs > 0 && !this.over) { // hit-stop: everything waits
      this.freezeMs -= delta;
      if (this.freezeMs <= 0) this.physics.world.resume();
      return;
    }
    const dt = Math.min(delta, 50) / 1000;
    this.scrollBackground(dt);
    this.updateLanterns(dt, time); // world things scroll with the ground ALWAYS (also on the game over screen)
    this.hud.update(dt, time);
    if (this.dbg && time > this.dbgAt) { this.dbgAt = time + 500; this.dbg.setText(this.dbgInfo()); }
    if (this.over) { // game over: the world keeps scrolling, so chests (not pickups, not enemies) keep moving with it too
      const ground = this.bgF.scroll * this.cloudMul * dt;
      this.crates.children.iterate(c => { if (c && c.active) { c.y += ground; c.body.reset(c.x, c.y); } });
      this.enemies.children.iterate(e => { if (e && e.active && e.ground) { e.y += ground; e.body.reset(e.x, e.y); } }); // the slime stays on its ground
      this.goo.update(dt, ground);
      this.enemies.children.iterate(e => { if (e && e.active) this.decorEnemy(e, time); }); // outlines and flash copies keep following their enemies
      this.cats.update(dt); // cats and their rocks keep scrolling with the ground too (a cat that scrolls off now is not counted as lost)
      this.updateCrateGlow(time, dt);
      this.updateFx(dt); return;
    }

    if (this.leaving) { this.flyOff(time, dt); return; }
    this.moveShip(dt);
    this.updateShipFeel(dt);
    this.autoFire(time);
    this.runner.update(dt, this.enemyCount, this.hooks);
    this.cats.update(dt);
    this.updateEnemies(time, dt);
    if (this.boss) this.boss.update(dt, time);
    const feet = this.ship.body.center;
    this.mini.update(dt);
    if (this.goo.update(dt, this.bgF.scroll * this.cloudMul * dt, feet.x, feet.y)) this.hurtPlayer();
    this.updateCrates(time, dt);
    this.updateCrateGlow(time, dt);
    this.updateCoins(dt);
    this.cullOffscreen(time);
    if (!this.clearAt && this.runner.finished && (!this.boss || this.boss.done) && this.cats.idle() && this.enemyCount === 0 && this.crates.countActive(true) === 0 && this.coins.countActive(true) === 0 && this.weaponUps.countActive(true) === 0 && this.heartUps.countActive(true) === 0) this.clearAt = time + C.stage.endDelayMs;
    if (this.clearAt && time >= this.clearAt) this.startFlyOff();
    this.updateFx(dt);

    // invulnerability blink
    if (time < this.invulnUntil) {
      this.ship.setAlpha(Math.floor(time / C.ship.blinkMs) % 2 ? 0.25 : 1);
    } else this.ship.setAlpha(1);
    if (time < this.shipFlashUntil) this.ship.setTintFill(0xb8ffd0); else this.ship.clearTint(); // level-up flash
    if (this.muzzle[0].visible) { if (time >= this.muzzleUntil) this.muzzle.forEach(m => m.setVisible(false)); else this.muzzle[0].setTexture(this.muzzleUntil - time > C.feel.muzzleMs / 2 ? 'muzzleA' : 'muzzleB'); } // big burst, then a small one
  }

  // End of the stage (last wave done, nothing left to pick up): the player lets go, she stops shooting, dips a little and shoots off the top.
  startFlyOff() {
    this.leaving = true;
    this.leaveV = C.stage.flyOffDip; // px/s, positive = down: the small wind-up
    this.dragId = null; if (this.stickC) this.stickC.set(W / 2, C.stick.restY);
    this.vx = this.vy = 0; this.recoil = 0;
    this.muzzle.forEach(m => m.setVisible(false));
    this.enemyBullets.children.iterate(b => { if (b && b.active) this.kill(b); }); // nothing can hit her now
    this.goo.clear();
    this.ship.setAlpha(1).clearTint().setFrame(1).setAngle(0).setScale(C.ship.spriteScale);
  }

  flyOff(time, dt) {
    this.leaveV -= C.stage.flyOffAccel * dt;
    this.ship.y += this.leaveV * dt;
    this.vy = Math.min(0, this.leaveV); // the clouds rush by and the broom trail thickens as she speeds up
    this.updateShipFeel(dt);
    this.cats.update(dt);
    this.updateFx(dt);
    if (this.ship.y < -C.stage.flyOffGone) this.stageClear();
  }

  // Broom sparkle trail (more sparks when moving) and the small recoil squash.
  updateShipFeel(dt) {
    const F = C.feel, S = C.ship, SS = S.spriteScale, sh = this.ship;
    if (F.recoilPx > 0) {
      this.recoil = Math.max(0, this.recoil - dt * 1000 / F.recoilMs);
      const k = F.recoilPx / (this.ship.height * SS) * this.recoil; // ship.height = witch art height in art px; k = fraction of the height
      sh.setScale(SS * (1 + k * 0.7), SS * (1 - k));
    }
    if (!F.trail) return;
    this.trailT -= dt;
    if (this.trailT > 0) return;
    const speed = Phaser.Math.Clamp(Math.hypot(this.vx, this.vy) / S.bankSpeed, 0, 1);
    this.trailT = Phaser.Math.Linear(F.trailIdleMs, F.trailMoveMs, speed) / 1000;
    this.emit(this.trail, sh.x + Phaser.Math.Between(-F.trailSpreadX, F.trailSpreadX), sh.y + F.trailY, -this.vx * F.trailCarry + Phaser.Math.Between(-F.trailJitter, F.trailJitter), F.trailSpeed - this.vy * F.trailCarry,
      F.trailLifeMs / 1000, Phaser.Math.FloatBetween(F.trailSize[0], F.trailSize[1]) * SS, F.trailColors[this.trailN++ % F.trailColors.length], C.ship.depth - 0.02, true); // colours go round in order, so the stream looks striped and colourful
  }

  // The saved upgrade levels, read at the start of a run (and again when the tune panel resets them).
  refreshUpgrades() {
    this.magnetLevel = loadLevel('magnet');
    this.damageMul = upgradeValue('damage', loadLevel('damage'), 1);
    this.fireMul = upgradeValue('fire', loadLevel('fire'), 1); // x the time between shots
  }
  magnetRadius() { const base = C.feel.magnetRadius; return base > 0 ? Math.max(base, upgradeValue('magnet', this.magnetLevel, base)) : 0; }

  // Coins, potions and (when a heart is missing) hearts close to the witch fly to her (magnet).
  updateCoins(dt) {
    const F = C.feel, R = this.magnetRadius();
    this.coins.children.iterate(c => { if (c && c.active && c.wait > 0) c.wait -= dt * 1000; }); // a cat's or box's coins: not yet pickable
    this.coins.children.iterate(c => { // the little hop of scattered coins turns back into the normal fall
      if (!c || !c.active || !c.hopping || c.mag) return;
      const vy = Math.min(C.coin.fallSpeed, c.body.velocity.y + C.coin.hopGravity * dt);
      c.body.setVelocityY(vy);
      c.hopping = vy < C.coin.fallSpeed;
    });
    if (R <= 0) return;
    const sh = this.ship;
    const need = this.hearts < C.ship.hearts;
    for (const grp of [this.coins, this.weaponUps, this.heartUps]) grp.children.iterate(c => {
      if (!c || !c.active || (grp === this.coins && c.wait > 0)) return;
      if (grp === this.heartUps && !need) { // all hearts full: no pull; one already on its way falls on again
        if (c.mag) { c.mag = false; c.setScale(c.s0); c.body.setVelocity(0, c.baseV); }
        return;
      }
      const dx = sh.x - c.x, dy = sh.y - c.y, d = Math.hypot(dx, dy);
      if (!c.mag && d < R) { c.mag = true; c.s0 = c.scaleX; c.body.setDragX(0); }
      if (!c.mag) return;
      if (d > 0.5) c.body.setVelocity(dx / d * F.magnetSpeed, dy / d * F.magnetSpeed);
      c.setScale(c.s0 * Phaser.Math.Clamp(0.3 + 0.7 * d / R, 0.3, 1)); // it shrinks as it is sucked into her
    });
  }

  // a magnet-pulled pickup is only taken once it has reached the middle of the witch
  pulledIn(o) { return !o.mag || Math.hypot(this.ship.x - o.x, this.ship.y - o.y) <= C.feel.magnetTakeDist; }

  // Fire one volley of the current weapon level (see weaponLevels in config.js).
  autoFire(time) {
    if (time < this.nextShot) return;
    const lv = C.weaponLevels[this.weaponLevel], sp = C.bullet.speed;
    const wait = lv.fireRateMs * this.fireMul * C.bullet.gap * C.bullet.refSpeed / sp; // spacing stays the same when only the speed changes
    // Shots only leave on a screen frame. Counting from when this shot was DUE (not from this frame) keeps the average right, so every FIRE SPEED level counts.
    this.nextShot = (time - this.nextShot < wait ? this.nextShot : time) + wait;
    for (const sh of lv.pattern) {
      const fs = C.bullet.fire;
      const b = this.spawn(this.bullets, fs ? (this.textures.exists('sp_fire_b') ? 'sp_fire_b' : 'sp_fire') : 'pbullet', this.ship.x + sh.dx, this.ship.y - C.ship.shotY, fs ? fs.scale : PX);
      if (!b) continue;
      b.setDepth(C.bullet.depth); // the witch's shots are above the colour tint too
      if (fs) { b.body.setSize(fs.hitW, fs.hitH); b.play('fire_shot'); } else b.anims.stop();
      const a = sh.deg * DEG;
      b.setRotation(a);
      b.dmg = (sh.dmg === undefined ? lv.damage : sh.dmg) * this.damageMul * C.difficulty.myDamage;
      b.body.setVelocity(Math.sin(a) * sp, -Math.cos(a) * sp);
    }
    const F = C.feel;
    this.muzzle.forEach((m, i) => m.setPosition(this.ship.x + (this.muzzle.length > 1 ? (i ? F.muzzleSpread : -F.muzzleSpread) : 0), this.ship.y - this.muzzleDy).setVisible(true));
    this.muzzleUntil = time + F.muzzleMs;
    sfx('shoot');
    this.recoil = 1;
  }

  spawnEnemy(cg, i) {
    const g = cg.g, cfg = C.enemies[g.type];
    this.hud.waveSpawned(cg.w);
    const sp = C.enemies.sprites[g.type]; // animated sheet or null (code-drawn)
    const e = this.spawn(this.enemies, sp ? 'en_' + g.type : g.type, cg.p.sx, cg.p.sy);
    if (!e) return;
    e.sp = sp || null; e.lastX = e.x; e.setDepth(C.enemies.depth); // above the colour tint
    if (sp) {
      e.setScale(sp.scale).setFlipX(false);
      e.body.setSize(sp.hitW, sp.hitH);
      e.play('en_' + g.type + '_loop');
    } else e.anims.stop(); // pooled sprite may still hold an animation from an earlier life
    const hard = C.stageDifficulty[this.stageTheme];
    e.side = g.type === 'grunt' && g.n > 1 ? (i % 2 ? 1 : -1) * C.stageDifficulty[this.stageTheme].batStagger : 0; e.nx = -1; e.ny = 0; // bats in a line: one left of it, the next right
    e.ground = g.type === 'slime'; e.mini = !!g.mini; e.squash = 0; // a ground enemy rides on the ground like a chest
    initPath(e, cg.p, e.ground ? this.bgF.scroll : g.spd * hard.speed * C.difficulty.enemySpeed);
    if (e.ground) e.setFlipX(cg.p.sx < W / 2); // look to the middle
    e.kind = g.type; e.hp = Math.max(1, Math.round(cfg.hp * hard.hp * C.difficulty.enemyHp)); e.flashUntil = 0; e.flashSpr = null; e.onScreen = false;
    e.fire = g.fire || null; e.armed = false; e.fireT = 0; e.volley = 0;
    e.coin = g.type === 'shooter' || g.type === 'skull' || g.type === 'slime' || (g.coinEvery > 0 && (i + 1) % g.coinEvery === 0); // shooters always drop coins; how many is in config enemies
    e.wave = cg.w; e.group = cg; // cg.shot counts the ones shot down
    e.drop = g.drop && i === g.n - 1 ? g.drop : null; // the last enemy of a marked group is the carrier
    e.halo = null; e.halos = null; e.glow = null;
    const GL = C.enemies.glow;
    if (GL.on && !cfg.noGlow) { // soft aura behind the enemy; the carrier outline stays stronger
      e.glow = this.glows.get(e.x, e.y, 'enemyGlow');
      if (e.glow) e.glow.setTexture('enemyGlow').setActive(true).setVisible(true).setBlendMode(GL.blend).setDepth(C.enemies.depth + GL.depth).setAlpha(GL.alpha).setScale(Math.max(e.displayWidth, e.displayHeight) * GL.sizeMul / (GL.texels * 2)).setTint(cfg.glowColor != null ? cfg.glowColor : this.enemyGlowColor(e, GL.color));
    }
    if (e.drop) {
      const key = 'ring_' + g.type + '_' + e.drop;
      if (sp) { // animated enemy: the outline is 4 solid-colour copies of its current frame, pushed up/down/left/right by haloPx. They follow the real shape, so the outline always fits (green = weapon, pink-white = heart)
        const H = C.enemies.haloPx, offs = [[-H, 0], [H, 0], [0, -H], [0, H]];
        e.halos = offs.map(o => { const h = this.halos.get(e.x, e.y, key); if (!h) return null; h.ox = o[0]; h.oy = o[1]; return h.setTexture('en_' + g.type, e.frame.name).setActive(true).setVisible(true).setScale(sp.scale).setTintFill(C.enemies.haloTint[e.drop]).setDepth(C.enemies.depth - 0.5); }).filter(Boolean);
      } else {
        e.halo = this.halos.get(e.x, e.y, key);
        if (e.halo) e.halo.setTexture(key).setActive(true).setVisible(true).setScale(PX).clearTint().setDepth(C.enemies.depth);
      }
    }
    this.hud.waveAlive(cg.w, 1);
    this.enemyCount++; this.enemiesSpawned++;
  }

  spawnCrate(cc) {
    const sp = C.sprites.crate;
    const c = this.spawn(this.crates, sp ? 'sp_crate_idle' : 'crate', cc.p.sx, cc.p.sy, sp ? sp.scale : PX);
    if (!c) return;
    if (sp) { c.body.setSize(sp.hitW, sp.hitH); c.play('crate_idle'); c.anims.setCurrentFrame(c.anims.currentAnim.frames[Phaser.Math.Between(0, sp.idle.frames - 1)]); } else c.anims.stop();
    c.setDepth(C.crate.depth); // on the ground: under the tree tops (they are at -8 and up), above shadows and rocks
    initPath(c, cc.p, C.crate.onGround ? this.bgF.scroll : cc.c.spd); // on the ground: moves exactly like the ground scrolls
    c.hp = cc.c.hp; c.coins = cc.c.coins; c.flashUntil = 0; c.onScreen = false;
  }

  removeEnemy(e) {
    if (e.flashSpr) { e.flashSpr.setActive(false).setVisible(false); e.flashSpr = null; }
    if (e.glow) { e.glow.setActive(false).setVisible(false); e.glow = null; }
    if (e.halo) { e.halo.setActive(false).setVisible(false); e.halo = null; }
    if (e.halos) { e.halos.forEach(h => h.setActive(false).setVisible(false)); e.halos = null; }
    this.hud.waveAlive(e.wave, -1);
    this.kill(e); this.enemyCount--;
  }

  // An enemy flew away or crashed: it was not killed (no kill-all medal, a notch on its wave pip).
  enemyLost(e) {
    this.medals.enemyLost(); this.hud.waveEscaped(e.wave); this.syncMedals();
    this.removeEnemy(e);
  }

  // An enemy can only be hit or hurt while its centre is inside the screen.
  inside(o) { return o.x > 0 && o.x < W && o.y > 0 && o.y < H; }

  // Everything that rides on an enemy: its white hit flash copy and its carrier outline. Runs every frame, also on the game over screen
  // (the enemy keeps animating there, so these must keep following it).
  decorEnemy(e, time) {
    const flashing = time < e.flashUntil;
    if (e.sp) { if (flashing) this.syncFlash(e); else if (e.flashSpr) { e.flashSpr.setActive(false).setVisible(false); e.flashSpr = null; } }
    else if (flashing) e.setTintFill(0xffffff); else e.clearTint();
    const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * TAU / C.pickup.haloPulseMs));
    if (e.halos) e.halos.forEach(h => h.setFrame(e.frame.name).setFlipX(e.flipX).setPosition(e.x + h.ox, e.y + h.oy).setAlpha(pulse)); // same frame and flip as the enemy, shifted 4 ways
    if (e.halo) e.halo.setPosition(e.x, e.y).setAlpha(pulse);
    if (e.glow) e.glow.setPosition(e.x, e.y);
  }

  updateEnemies(time, dt) {
    this.enemies.children.iterate(e => {
      if (!e || !e.active) return;
      if (e.ground) e.spd = this.bgF.scroll * this.cloudMul; // exactly the ground's speed right now
      if (!this.kickMove(e, dt)) { this.enemyLost(e); return; } // flew away
      e.onScreen = this.inside(e);
      if (e.ground) { // the squash after a throw
        e.squash = Math.max(0, e.squash - dt * 4);
        e.setScale(e.sp.scale * (1 + 0.25 * e.squash), e.sp.scale * (1 - 0.3 * e.squash));
      }
      const canFire = e.ground ? e.y < C.goo.maxThrowY : e.wait > 0; // shooters fire only while stopped, the slime while it is high enough above her
      if (e.fire && canFire && e.onScreen) {
        if (!e.armed) { e.armed = true; e.fireT = e.fire.first * C.difficulty.shotDelay; }
        e.fireT -= dt;
        if (e.fireT <= 0) { this.enemyShoot(e); e.fireT += e.fire.every * C.difficulty.shotDelay; }
      }
      if (e.sp && e.sp.faceVelocity) { // side-view art faces right: flip when moving left (the hit shake is left out)
        const bx = e.x - e.ox, dx = bx - e.lastX; e.lastX = bx;
        if (dx > 0.05) e.setFlipX(false); else if (dx < -0.05) e.setFlipX(true);
      }
      this.decorEnemy(e, time);
    });
  }

  // followPath plus the little knock-back / shake after a hit. The offset is taken off first, so it never builds up.
  kickMove(o, dt) {
    const F = C.feel;
    o.x -= o.ox; o.y -= o.oy;
    const px = o.x, py = o.y;
    const ok = followPath(o, dt);
    let sx = 0, sy = 0;
    if (o.side) { // beside its path, at a right angle to where it is going
      const dx = o.x - px, dy = o.y - py, d = Math.hypot(dx, dy);
      if (d > 0.01) { o.nx = -dy / d; o.ny = dx / d; }
      sx = o.nx * o.side; sy = o.ny * o.side;
    }
    if (o.kick > 0 && ok) {
      o.kick = Math.max(0, o.kick - dt * 1000 / F.hitKickMs);
      o.ox = (Math.random() - 0.5) * F.hitKickPx * o.kick; o.oy = -F.hitKickPx * o.kick;
    } else { o.ox = 0; o.oy = 0; }
    o.ox += sx; o.oy += sy;
    o.x += o.ox; o.y += o.oy;
    return ok;
  }

  // A soft pulsing light behind every box and little sparks rising from it, so it is noticed.
  updateCrateGlow(time, dt) {
    const G = C.crate.glow;
    if (!this.textures.exists('crate_glow')) {
      const cv = this.textures.createCanvas('crate_glow', 64, 64), cx = cv.getContext(), g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
      const rgb = [16, 8, 0].map(b => (G.color >> b) & 255).join(','); // the colour is painted in: a tint does nothing in CANVAS mode
      g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.5, 'rgba(' + rgb + ',0.5)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      cx.fillStyle = g; cx.fillRect(0, 0, 64, 64); cv.refresh(); cv.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    const list = this.crates.children.entries;
    list.forEach(c => {
      if (!c.aura || c.aura.scene !== this) c.aura = this.add.image(0, 0, 'crate_glow').setScale(G.r / 32).setDepth(C.crate.depth - 0.02).setBlendMode(Phaser.BlendModes.ADD);
      c.aura.setVisible(c.active);
      if (!c.active) return;
      c.aura.setPosition(c.x, c.y).setAlpha(G.alpha * (0.7 + 0.3 * Math.sin(time * TAU / G.pulseMs / 2)));
      c.sparkT = (c.sparkT || 0) - dt;
      if (c.sparkT <= 0) {
        c.sparkT = G.sparkEvery;
        this.emit(this.sparks, c.x + (Math.random() - 0.5) * 30, c.y + (Math.random() - 0.5) * 16, 0, -22, 0.8, 3, G.sparkColors[(Math.random() * G.sparkColors.length) | 0], C.crate.depth + 0.05, true, 0, true);
      }
    });
  }

  updateCrates(time, dt) {
    const ground = this.bgF.scroll * this.cloudMul; // the ground's speed right now (it rushes when she flies up)
    const tint = C.sprites.crate ? C.sprites.crate.tint : null;
    this.crates.children.iterate(c => {
      if (!c || !c.active) return;
      if (C.crate.onGround) c.spd = ground; // stuck to the ground
      if (!this.kickMove(c, dt)) { this.kill(c); this.coinLost(); return; } // fell off the bottom: lost with its coins
      c.onScreen = this.inside(c);
      if (time < c.flashUntil) c.setTintFill(0xffffff);
      else if (tint !== null && tint !== undefined) c.setTint(tint); else c.clearTint();
    });
  }

  enemyShoot(e) {
    const f = e.fire, n = f.shots;
    if (f.goo) { const G = C.goo; // not at her: across to the other side and a bit lower, where the puddle stays as an obstacle
      const left = e.x < W / 2, x0 = e.x, y0 = e.y - 8, tx = left ? W - G.farX : G.farX, ty = Math.max(15, e.y + G.lower);
      this.goo.spit(x0, y0, tx, ty); e.squash = 1;
      this.time.delayedCall(G.second.delayS * 1000, () => { if (this.goo) this.goo.spit(x0, y0, tx + (left ? -1 : 1) * G.second.dx, Math.max(15, ty + G.second.dy)); }); // a second blob a moment later, nearer the middle
      return; }
    const ball = f.ball && this.textures.exists('eb_ball') ? C.enemyBullet.ball : null; // the big round shot
    const oy = f.ball ? 0 : 14; // a ring starts at the enemy's middle, other shots a bit below it
    let base = f.aim === 'player' ? Math.atan2(this.ship.y - (e.y + oy), this.ship.x - e.x) : Math.PI / 2;
    if (f.turn && e.volley % 2) base += Phaser.Math.DegToRad(f.turn); // every second volley is turned, so its shots fill the gaps of the one before
    e.volley++;
    const hit = ball ? ball.hitSize : C.enemyBullet.hitSize;
    if (C.feel.fireFlashScale > 0) this.ring(e.x, e.y + oy, 0xffffff, C.feel.fireFlashScale, C.feel.fireFlashMs, C.feel.fireFlashAlpha); // telegraph
    for (let i = 0; i < n; i++) {
      const b = this.spawn(this.enemyBullets, ball ? 'eb_ball' : this.textures.exists('eb_pic') ? (this.textures.exists('eb_bold') ? 'eb_bold' : 'eb_pic') : 'ebullet', e.x, e.y + oy, ball ? ball.scale : this.textures.exists('eb_pic') ? C.enemyBullet.scale : 2);
      if (!b) return;
      b.setDepth(C.enemyBullet.depth); // above all play effects, below the HUD
      b.body.setSize(hit, hit); // only the bright core hurts
      const a = base + (i - (n - 1) / 2) * Phaser.Math.DegToRad(f.spread || 0), v = (f.spd || C.enemyBullet.speed) * C.difficulty.shotSpeed;
      b.body.setVelocity(Math.cos(a) * v, Math.sin(a) * v);
    }
  }

  // The coins of one dead enemy or opened box (cfg = { coins, coinSpread, coinHop }): a fan to both sides with a small hop. The whole fan is
  // pushed inward near a screen edge, so no coin ends up off screen.
  dropEnemyCoins(x, y, cfg) {
    const n = cfg.coins, K = C.coin, m = C.ship.margin, fade = K.scatterFadeSec;
    const rnd = () => 1 + K.scatterJitter * (Math.random() * 2 - 1);
    const x0 = Phaser.Math.Clamp(x, m, W - m);
    const reach = n > 1 ? cfg.coinSpread * (1 + K.scatterJitter) * fade / 2 : 0; // farthest a coin can drift sideways (px)
    const shift = (Math.max(0, m - (x0 - reach)) - Math.max(0, x0 + reach - (W - m))) * 2 / fade; // as a speed
    const maxHop = Math.sqrt(2 * K.hopGravity * Math.max(0, y - m)); // never hop out of the top
    for (let i = 0; i < n; i++) {
      const vx = n > 1 ? cfg.coinSpread * (2 * i / (n - 1) - 1) * rnd() + shift : 0;
      this.dropCoin(x, y, vx, fade, Math.min(cfg.coinHop * rnd(), maxHop), cfg.delay || 0);
    }
  }

  dropCoin(x, y, vx, fadeSec, hop = 0, wait = 0) {
    const m = C.ship.margin;
    const sp = C.sprites.coin;
    const c = this.spawn(this.coins, sp ? 'sp_coin' : 'coin', Phaser.Math.Clamp(x, m, W - m), y, sp ? sp.scale : PX);
    if (!c) return;
    c.setDepth(C.pickup.depth); // above the colour wash
    if (sp) { c.play('coin_spin'); c.anims.setCurrentFrame(c.anims.currentAnim.frames[Phaser.Math.Between(0, sp.frames - 1)]); } else c.anims.stop(); // each coin starts at a random frame
    const hb = 2 * C.coin.pickupRadius / (sp ? sp.scale : PX); // generous pickup area (same size on screen whatever the picture)
    c.body.setSize(hb, hb);
    c.body.setVelocity(vx, hop > 0 ? -hop : C.coin.fallSpeed);
    c.mag = false; c.hopping = hop > 0; c.wait = wait;
    c.body.setDragX(Math.abs(vx) / fadeSec); // sideways speed fades to 0 in fadeSec
    this.coinsSpawned++;
  }

  coinLost() { this.medals.coinLost(); this.syncMedals(); }

  // A pickup (weapon badge / heart) that falls like a coin. Same generous grab radius.
  dropPickup(group, key, fallSpeed, x, y) {
    const m = C.ship.margin;
    const gem = group === this.weaponUps ? C.sprites.weaponGem : null; // animated green gem (weapon upgrade) or the code-drawn potion
    const sp = group === this.heartUps ? C.sprites.heartPickup : gem; // animated heart (Drop, then Idle), gem, or the code-drawn picture
    const p = this.spawn(group, gem ? (this.textures.exists('sp_gem_g') ? 'sp_gem_g' : 'sp_gem') : sp ? 'sp_heart_drop' : key, Phaser.Math.Clamp(x, m, W - m), y, sp ? sp.scale : PX);
    if (!p) return;
    p.setDepth(C.pickup.depth); // above the colour wash
    p.mag = false;
    if (gem && gem.angle) p.setAngle(gem.angle); // the weapon potion is tilted to the right
    const hb = 2 * C.coin.pickupRadius / (sp ? sp.scale : PX);
    p.body.setSize(hb, hb);
    p.dropping = !!sp && !gem;
    if (gem) { p.play('gem_spin'); p.anims.setCurrentFrame(p.anims.currentAnim.frames[Phaser.Math.Between(0, gem.frames - 1)]); } // loops, random start frame
    else if (sp) p.play('heart_drop'); else p.anims.stop();
    p.body.setVelocity(0, fallSpeed); p.baseV = fallSpeed; p.bobPh = Math.random() * TAU;
  }

  weaponUp() {
    sfx('potion');
    if (this.weaponLevel < C.pickup.maxLevel) { this.weaponLevel++; sfx('levelUp', 180); }
    this.hud.setLevel(this.weaponLevel);
    this.shipFlashUntil = this.time.now + C.feel.levelFlashMs;
    this.burst(this.ship.x, this.ship.y, C.feel.levelSparkCount, GREEN_TINTS, 1, 3);
    if (C.feel.potionRing) this.ring(this.ship.x, this.ship.y, C.feel.potionRing.color, 1, C.feel.deathRingMs + C.feel.pickupRingExtraMs + 80, 0.9, C.feel.potionRing.diameter / 2); // grows big
    else if (C.feel.deathRing) this.ring(this.ship.x, this.ship.y, 0x2ee86a, C.feel.bigDeathRingScale, C.feel.deathRingMs + C.feel.pickupRingExtraMs);
  }

  heartUp(px, py) {
    sfx('heart');
    const sp = C.sprites.heartPickup;
    if (this.hearts < C.ship.hearts) { this.hearts++; this.hud.setHearts(this.hearts); } else { this.addScore(C.pickup.heartScoreIfFull); this.pop(this.ship.x, this.ship.y - C.feel.popTextOffsetY, '+' + C.pickup.heartScoreIfFull); }
    if (sp) this.playFx(this.fxPool, 'sp_heart_collect', 'heart_collect', px, py, sp.scale, sp.collectDepth, null); // the heart jumps and bursts where it was grabbed (replaces the pink ring)
    else if (C.feel.deathRing) this.ring(this.ship.x, this.ship.y, 0xffc9e3, C.feel.bigDeathRingScale, C.feel.deathRingMs + C.feel.pickupRingExtraMs);
  }

  cullOffscreen(time) {
    this.bullets.children.iterate(b => { if (b && b.active && b.y < -20) this.kill(b); });
    const bold = this.textures.exists('eb_bold'), pulse = C.feel.enemyShotPulse, pm = C.feel.enemyShotPulseMs; // the shot picture beats between two sizes (shots.js), the code-drawn orb swells
    this.enemyBullets.children.iterate(b => {
      if (b && b.active && b.texture.key === 'eb_ball') { /* keeps its own size */ }
      else if (b && b.active && bold) b.setScale(boldScale(this, C.enemyBullet.scale, time, b.x * 3));
      else if (b && b.active && pulse > 0) b.setScale((this.textures.exists('eb_pic') ? C.enemyBullet.scale : PX) * (1 + pulse * Math.sin(time * TAU / pm + b.x * 0.2))); // gentle swell around the shot's OWN size (it used to reset every shot to 3x)
      if (b && b.active && (b.y > H + 20 || b.y < -20 || b.x < -20 || b.x > W + 20)) this.kill(b);
    });
    this.coins.children.iterate(c => { if (c && c.active && c.y > H + 20) { this.kill(c); this.coinLost(); } });
    for (const grp of [this.weaponUps, this.heartUps]) grp.children.iterate(p => {
      if (!p || !p.active) return;
      if (p.y > H + 20) this.kill(p);
      else if (p.dropping && !p.anims.isPlaying) { p.dropping = false; p.play('heart_idle'); } // the Drop animation ended: loop Idle while it keeps falling
    });
  }

  bulletHitsEnemy(b, e) {
    if (!b.active || !e.active || !e.onScreen) return;
    this.impact(b.x, b.y);
    this.kill(b);
    this.damageEnemy(e, b.dmg, true);
  }

  damageEnemy(e, dmg, flash) {
    if (!e.active) return;
    e.hp -= dmg;
    sfx(e.hp > 0 ? 'enemyHit' : 'enemyDie');
    if (e.hp > 0) { if (flash) { e.flashUntil = this.time.now + C.enemies.hitFlashMs; if (e.sp) this.syncFlash(e); else e.setTintFill(0xffffff); } if (C.feel.hitKickPx > 0) e.kick = 1; return; } // white at once, not only on the next update
    const big = e.kind === 'shooter' || e.kind === 'skull' || e.kind === 'slime';
    this.explode(e.x, e.y, big, DEATH_TINTS[e.kind], true, e.kind);
    this.pop(e.x, e.y - 6, '+' + C.enemies[e.kind].score);
    if (big) this.bigShake();
    if (e.coin) this.dropEnemyCoins(e.x, e.y, C.enemies[e.kind]);
    if (e.drop === 'weapon') this.dropPickup(this.weaponUps, 'weaponUp', C.pickup.weaponFallSpeed, e.x, e.y);
    else if (e.drop === 'heart') this.dropPickup(this.heartUps, 'heartUp', C.pickup.heartFallSpeed, e.x, e.y);
    this.addScore(C.enemies[e.kind].score);
    this.enemiesKilled++;
    if (e.mini && ++this.mini.kills === C.miniGoo.heartAt) this.dropPickup(this.heartUps, 'heartUp', C.pickup.heartFallSpeed, e.x, e.y);
    const cg = e.group;
    if (cg) { cg.shot = (cg.shot || 0) + 1; if (cg.shot === cg.g.n && cg.g.n >= C.feel.groupWipe.minN) { const x = e.x, y = e.y; this.time.delayedCall(C.feel.groupWipe.delayMs, () => this.groupWipe(x, y)); } }
    this.medals.onKill(this.enemiesKilled); this.syncMedals();
    this.removeEnemy(e);
  }

  // Crates are not enemies: no score, no kill count. Opening one spills its coins.
  bulletHitsCrate(b, c) {
    if (!b.active || !c.active || !c.onScreen) return;
    this.impact(b.x, b.y);
    this.kill(b);
    c.hp -= b.dmg;
    if (c.hp > 0) { c.flashUntil = this.time.now + C.enemies.hitFlashMs; if (C.feel.hitKickPx > 0) c.kick = 1; return; }
    sfx('boxOpen');
    this.explode(c.x, c.y, true, DEATH_TINTS.crate, true, 'crate');
    const cs = C.sprites.crate;
    if (cs) this.playFx(this.fxPool, 'sp_crate_break', 'crate_break', c.x, c.y, cs.scale, cs.breakDepth, cs.tint); // chest bursts at the same moment as the coins
    this.bigShake();
    this.dropEnemyCoins(c.x, c.y, { coins: c.coins, coinSpread: C.crate.coinSpread, coinHop: C.crate.coinHop, delay: C.coin.thankDelayMs });
    for (let i = 0; i < 30; i++) { // colourful pieces fly out of the opened box
      const a = Math.random() * TAU, v = 50 + Math.random() * 110, col = C.cats.ringColors[i % C.cats.ringColors.length];
      this.emit(this.sparks, c.x, c.y, Math.cos(a) * v, Math.sin(a) * v - 40, 0.6 + Math.random() * 0.5, 2 + Math.random() * 2, col, 33.8, true, 140, true);
    }
    this.kill(c);
  }

  crashEnemy(e) {
    if (!e.active) return;
    this.explode(e.x, e.y, false, DEATH_TINTS[e.kind], true, e.kind);
    this.enemyLost(e); // no score, no coin, not a kill
  }

  // returns true only if a heart was really lost
  // a cat was saved / lost (called by src/cats.js)
  onCatSaved(n, total) { if (n >= total && this.medals.state.cats === 'pending') this.medals.state.cats = 'earned'; this.syncMedals(); }
  onCatLost() { this.medals.catLost(); this.syncMedals(); }

  hurtPlayer() {
    if (this.over || this.leaving || this.time.now < this.invulnUntil) return false;
    this.hitsTaken++;
    sfx('hurt');
    this.cats.hurt(); // a hit while hovering over a cat costs its ring a part
    this.medals.playerHit(); this.syncMedals();
    if (!this.god && !(C.testing.god > 0)) { this.hearts--; this.hud.setHearts(this.hearts); }
    this.invulnUntil = this.time.now + C.ship.invulnMs;
    if (this.stunFx && this.hearts > 0) { this.stunUntil = this.time.now + C.ship.invulnMs; this.stunFx.play('stunned'); } // stars last as long as she blinks
    this.cameras.main.shake(C.ship.hitShakeMs, C.ship.hitShakeAmount);
    this.explode(this.ship.x, this.ship.y, false, WITCH_TINTS, false); // no smoke puff for the witch
    if (C.feel.hitFlashMs > 0) this.flashT = 1; // white-pink screen flash (own rectangle, fades out in updateFx)
    if (this.hearts <= 0) this.gameOver();
    else { this.freezeMs = C.feel.hitStopMs; this.physics.world.pause(); } // hit-stop
    if (this.hearts === 1 && !this.god) this.lastHeartWarning();
    return true;
  }

  // Tune panel, TEST tab (it checks first that the run has not ended).
  testFinish() { this.ship.setVisible(false); this.stageClear(); } // hidden: in a real clear she has flown off the top
  testLose() { this.hearts = 0; this.hud.setHearts(0); this.gameOver(); }
  refreshBank() { if (this.bankDraw) this.bankDraw(); } // the end screen shows the new total
  // the tune panel erased all saved progress: forget what this run already put in the bank, drop the upgrades, update the end screen
  progressReset() {
    this.coinsBanked = 0;
    this.refreshUpgrades();
    this.refreshBank();
    this.newTags.forEach(o => o.setVisible(false)); // NEW beside a star: it is not saved any more
  }
}

addParts(PlayScene, BackgroundPart, EffectsPart, EndscreenPart, ControlsPart, PausePart);
