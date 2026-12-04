import { parchmentKey, tileKey } from '../buttons.js';
import { sfx, music, ringSound, pauseSound, setVolume } from '../sound.js';
import { drawVolBar, volFrom, volHit } from '../volbar.js';
import { CONFIG as C, hex } from '../config.js';
import { makeAllTextures, makeGoalIcons, loadGoalArt } from '../sprites.js';
import { FONT, FONT_TITLE, titleCase, fpx, drawPlate } from '../hud.js';
import { goalsOf, loadMedals, loadBest, totalStars, isCleared } from '../medals.js';
import { loadBank, canBuyAny } from '../bank.js';
import { toggleTune } from '../tune.js';
import { testKind } from '../testrun.js';
import { W, H, R, M, DEBUG_PARAMS, P, CTL_KEY, FX_KEY } from './menu/shared.js';
import { BoxesPart } from './menu/boxes.js';
import { ShopPart } from './menu/shop.js';
import { DecorPart } from './menu/decor.js';
import { addParts } from './mixin.js';

// Start menu: a path of stage bubbles going up the screen (Forest at the bottom, then Swamp, then Stage 3, still locked), the logo and UPDATE at the bottom,
// a gear in the top right corner that opens the settings. Press = brighter, release on the same bubble = start that stage.
export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  // The menu is the first scene, so it loads its own Halloween pictures (assets/menu, see CREDITS.md).
  preload() {
    const sky = M.sky;
    this.load.spritesheet('menu_sky', 'assets/' + sky.file + '?v=' + C.version, { frameWidth: sky.frameW, frameHeight: sky.frameH });
    for (const d of M.decor) this.load.spritesheet('menu_' + d.key, 'assets/' + d.file + '?v=' + C.version, { frameWidth: d.frameW, frameHeight: d.frameH });
    this.load.image('menu_logo', 'assets/' + M.logo.file + '?v=' + C.version); // only the letters: they rise and float
    for (const k of ['fight', 'amp', 'flight']) this.load.image('menu_logo_' + k, 'assets/menu/logo-' + k + '.png?v=' + C.version); // the three parts of the letters: "Fight", "&", "Flight" (together they are menu_logo)
    for (const nd of M.path.nodes) if (!nd.locked) this.load.image('stage_' + nd.theme, 'assets/ui/stage-' + nd.theme + '.png?v=' + C.version); // a small picture of each open stage (shown dimmed inside its tile)
    loadGoalArt(this, C.version); // the gold star and the goal icons (made into textures in sprites.js; the game uses the same ones)
    if (M.logo.decor) this.load.image('menu_logo_decor', 'assets/' + M.logo.decor + '?v=' + C.version); // the moon, stars and bats of the logo picture: they stay in the background
    for (const k of ['panel-parchment', 'med-panel', 'med-button', 'med-button2', 'gear']) this.load.image('ui_' + k, 'assets/ui/ui-' + k + '.png?v=' + C.version); // ?v= = the phone must load the newest picture after an update (it kept an old copy of a picture with the same file name) // UI pictures: parchment panel and gear (Fantasy UI pack, catau-games), tan panel and button (Medieval UI pack, Doktoresco)
    this.load.image('ui_flat1', 'assets/ui/regular-scroll-button.png?v=' + C.version); this.load.image('ui_flat2', 'assets/ui/regular-scroll-button-02.png?v=' + C.version); // the flat parchment buttons of the settings
  }

  create() {
    const q = new URLSearchParams(window.location.search);
    if (DEBUG_PARAMS.some(k => q.has(k)) || testKind()) { this.scene.start('Play'); return; } // testKind: only a known ?test= word, a typo opens the normal menu
    try { const s = localStorage.getItem(CTL_KEY); if (s === 'drag' || s === 'stick') C.ship.controls = s; } catch (e) { /* no saved choice */ }
    ringSound(null); pauseSound(false); music('menu');
    this.fxLow = false; try { this.fxLow = localStorage.getItem(FX_KEY) === 'low'; } catch (e) { /* full effects */ } // settings: EFFECTS LOW keeps the menu calm (no sparks, bubbles, fireflies, shooting stars, tilt)
    makeAllTextures(this); // star pictures (made once, skipped when they exist)
    makeGoalIcons(this);   // goal pictures (the lightbox shows them)
    this.cameras.main.setZoom(R).centerOn(W / 2, H / 2).setBackgroundColor(M.bgColor);
    this.addArt();
    this.makeShopSign();
    this.makeBits(); this.startEffects(); this.setupTilt(); // little pictures for the sparks, then cauldron bubbles, witch trail, fireflies, shooting stars, and the tilt parallax
    const txt = (x, y, s, size, stroke, align = 0.5, color = P.cream) => this.add.text(x, y, s, { ...FONT, fontSize: fpx(size) + 'px', color: hex(color), stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(align, 0.5);
    this.txt = txt;
    if (this.textures.exists('menu_logo')) this.makeLogo(); // pixel logo: "Fight & Flight", tilted up in perspective: drops in, floats, and a glint sweeps over it now and then
    else txt(W / 2, M.titleY, 'Fight and Flight', M.titleSize, M.titleStroke);
    const verTxt = txt(W / 2, H - M.versionBottom, 'v' + C.version, M.versionSize, 2).setFontSize(C.smallPx).setAlpha(M.versionAlpha);
    let verTaps = 0, verAt = 0; // 5 quick taps on the version text turn the tuning panel on or off (see tune.js)

    // ---- the path: a line up the middle, bubbles left and right of it. Stage 1 is at the bottom; with more stages than fit, drag up / down to scroll (applyScroll).
    const PA = M.path, bw = PA.bubbleW, bh = PA.bubbleH, stars = totalStars();
    const allOpen = M.openAllStages; // testing: every built stage is open (a stage that is not built yet stays shut)
    const nodes = PA.nodes.map((nd, i) => ({ ...nd, locked: !!nd.locked || (!allOpen && stars < (nd.need || 0)), named: i === 0 || allOpen || isCleared(PA.nodes[i - 1].theme) })); // a stage shows its name once the stage before it was finished (before that: ???) // a stage opens when the stars of all stages together reach its need
    const lastOpen = nodes.reduce((m, nd, i) => (nd.locked ? m : i), 0), farthest = Math.min(nodes.length - 1, lastOpen + PA.lookAhead); // a player can look PA.lookAhead stages beyond the highest open one, no further
    this.scrollMax = Math.max(0, PA.topStop - (PA.bottomCy - farthest * PA.step)); // how far the path can be pulled down (0 = everything fits, no scrolling)
    this.scroll = 0; this.scrollV = 0; this.drag = null;
    const glow = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setDepth(-1); // a soft gold glow along the line, breathing slowly (depth -1: behind the logo and the bubbles, above the sky)
    this.tweens.add({ targets: glow, alpha: 0.55, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const line = this.add.graphics().setDepth(-1);
    this.pathGfx = { glow, line };
    this.bubbles = nodes.map((nd, i) => {
      const cy = PA.bottomCy - i * PA.step, left = nd.side === 'L', x = left ? PA.x - PA.gap - bw : PA.x + PA.gap, y = cy - bh / 2;
      const b = this.makeBubble(nd, x, y, bw, bh, txt);
      b.baseY = y; b.cy = cy; b.left = left; b.alpha = 1;
      return b;
    });
    this.applyScroll(); // draws the line, places and fades the bubbles
    // a little spark runs up the line now and then
    if (!this.textures.exists('menu_spark')) { const cv = this.textures.createCanvas('menu_spark', 5, 5), cx = cv.getContext(); cx.fillStyle = '#ffffff'; cx.fillRect(2, 0, 1, 5); cx.fillRect(0, 2, 5, 1); cv.refresh(); }
    const spark = this.add.image(PA.x, PA.lineBottom, 'menu_spark').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(-1);
    this.tweens.add({ targets: spark, y: PA.lineTop + 6, duration: 2600, repeat: -1, repeatDelay: 1800, delay: 1500, ease: 'Sine.easeInOut', onUpdate: tw => spark.setAlpha(Math.sin(Math.PI * tw.progress)) });
    // the bubbles slide in from their sides, the lowest one first
    if (M.intro.bubbles) this.bubbles.forEach((b, i) => {
      b.cont.x = b.left ? -140 : 140;
      this.tweens.add({ targets: b.cont, x: 0, duration: 650, delay: 200 + i * 140, ease: 'Back.easeOut' });
    });

    // ---- saved coins, top left (drawn over the path, so a bubble scrolled under it does not hide it)
    const bankBack = this.add.graphics(), bankCoin = this.textures.exists('sp_coin') ? this.add.image(M.bankX + 4, M.bankY, 'sp_coin', 0).setScale(0.6) : null; // a coin picture instead of the word
    const bankX = M.bankX + (bankCoin ? 11 : 0), bankTxt = txt(bankX, M.bankY + 1, '', M.bankSize, 2, 0, P.cream).setFontSize(C.smallPx);
    this.showBank = () => { // drawn again after a purchase
      this.shopGlow.setVisible(canBuyAny()); // the cauldron glows only while something can be bought
      bankTxt.setText(String(loadBank()));
      bankBack.clear().fillStyle(P.dark, 0.8).fillRoundedRect(M.bankX - 3, M.bankY - 7, bankX - M.bankX + bankTxt.width + 6, 14, 4);
    };
    this.showBank();

    // ---- gear (top right): opens the settings panel
    const GE = M.gear, gear = { btn: true, x: GE.x - GE.hit / 2, y: GE.y - GE.hit / 2, w: GE.hit, h: GE.hit, down: false };
    gear.img = this.textures.exists('ui_gear') ? this.add.image(GE.x, GE.y, 'ui_gear').setScale(GE.scale) : null; // the medallion; without the picture a code-drawn cog
    if (!gear.img) { gear.g = this.add.graphics(); this.drawGear(gear.g, GE); }
    gear.draw = () => (gear.img || gear.g).setAlpha(gear.down ? 0.65 : 1);
    gear.action = () => this.openSettings(true);
    // a small red pixel mark with a white "!" on the cog while a newer version is waiting (see makeUpdate)
    const bang = this.add.graphics();
    const px = (color, rows) => rows.forEach(([x, y, w, h]) => bang.fillStyle(color, 1).fillRect(x, y, w, h));
    px(P.shadow, [[-3, -5, 6, 10], [-5, -3, 10, 6], [-4, -4, 8, 8]]); // dark rim
    px(0xd8402a, [[-3, -4, 6, 8], [-4, -3, 8, 6]]);                    // red
    px(0xffffff, [[-1, -3, 2, 4], [-1, 2, 2, 2]]);                     // !
    this.gearBadge = this.add.container(GE.x + 11, GE.y - 11, [bang]).setVisible(false);

    // ---- the cauldron (bottom left) and its SHOP word open the shop
    const boiler = this.decorItems.find(i => i.key === 'boiler'), shop = { ...C.shop.button, down: false };
    shop.draw = () => { boiler.s.setTint(shop.down ? 0xbbbbbb : 0xffffff); this.shopSign.setAlpha(shop.down ? 0.65 : 1); }; // alpha: text tint does not work in canvas mode
    shop.action = () => this.openShop();

    this.modal = false; this.boxObjs = null; // boxObjs: set while the goals box or the shop is open
    this.buyAt = -Infinity; // time of the last purchase
    this.buttons = [...this.bubbles.filter(b => !b.locked), gear, shop];
    this.makeSettings();
    this.settingsButtons = this.panelButtons;
    if (this.scene.settings.data && this.scene.settings.data.settings) { this.scene.settings.data = {}; this.openSettings(true, false); } // reopened after EFFECTS changed: no pop

    // Input: remember which button was pressed; release on the same button uses it. Handlers are removed on shutdown.
    const hit = p => (this.modal ? this.panelButtons : this.buttons).find(c => { const px = p.x / R, py = p.y / R; return px >= c.x && px <= c.x + c.w && py >= c.y && py <= c.y + c.h && (c.st === undefined || (c.alpha > 0.35 && py < PA.viewBottom)); }); // a stage bubble can only be hit while it is visible enough and above the fade
    this.pressed = null;
    const setPressed = c => { if (this.pressed) { this.pressed.down = false; this.pressed.draw(); } this.pressed = c; if (c) { c.down = true; c.draw(); } };
    let held = null; // the volume slider under the finger
    const volTouch = p => {
      if (!held) return;
      const v = volFrom(p.x / R, held.x);
      if (setVolume(held.key, v)) { drawVolBar(held.g, held.x, held.y, v); if (held.key === 'sound') sfx('coin'); }
    };
    const onDown = p => {
      held = this.modal && !this.boxObjs ? this.volBars.find(b => volHit(p.x / R, p.y / R, b.x, b.y)) || null : null;
      volTouch(p);
      const sc = this.scroller, py0 = p.y / R;
      if (sc && py0 > sc.top && py0 < sc.bottom && p.x / R > sc.x0 && p.x / R < sc.x1) { sc.held = true; sc.v = 0; sc.last = py0; sc.lastT = this.time.now; } // the credits list is picked up
      if (!this.modal && Math.abs(p.x / R - W / 2) < 40 && Math.abs(p.y / R - (H - M.versionBottom)) < 12) {
        verTaps = this.time.now - verAt < 800 ? verTaps + 1 : 1; verAt = this.time.now;
        if (verTaps >= 5) { verTaps = 0; verTxt.setText(toggleTune() ? 'TUNE ON' : 'TUNE OFF'); this.time.delayedCall(1500, () => verTxt.active && verTxt.setText('v' + C.version)); }
      }
      if (!this.modal) this.sparks(p.x / R, p.y / R); // a small burst of sparks wherever the player touches
      setPressed(hit(p) || null);
      this.scrollV = 0;
      if (!this.modal && this.scrollMax > 0 && p.y / R < PA.viewBottom) this.drag = { y0: p.y / R, s0: this.scroll, moved: false, last: p.y / R, lastT: this.time.now }; // maybe the start of a scroll
    };
    const onMove = p => {
      if (p.isDown) volTouch(p);
      const sc = this.scroller;
      if (sc && sc.held && p.isDown) {
        const py = p.y / R, dy = sc.last - py, now = this.time.now, dt = (now - sc.lastT) / 1000;
        sc.move(dy); if (dt > 0) sc.v = 0.6 * sc.v + 0.4 * (dy / dt); sc.last = py; sc.lastT = now;
        return;
      }
      const d = this.drag;
      if (d) {
        const py = p.y / R, dy = py - d.y0;
        if (!d.moved && Math.abs(dy) > 6) { d.moved = true; setPressed(null); } // dragged: it is a scroll, not a tap
        if (d.moved) {
          const raw = d.s0 + dy, over = M.path.overMax; // past either end the path follows the finger only a third as far (a rubber band), and springs back on release
          this.scroll = raw < 0 ? Math.max(-over, raw * 0.35) : (raw > this.scrollMax ? Math.min(this.scrollMax + over, this.scrollMax + (raw - this.scrollMax) * 0.35) : raw);
          const now = this.time.now, dt = (now - d.lastT) / 1000;
          if (dt > 0) this.scrollV = 0.6 * this.scrollV + 0.4 * ((py - d.last) / dt);
          d.last = py; d.lastT = now;
          this.applyScroll();
          return;
        }
      }
      if (this.pressed && hit(p) !== this.pressed) setPressed(null); // finger slid off: cancel
    };
    const onWheel = (p, over, dx, dy) => { if (this.scroller) { this.scroller.move(dy * 0.4); return; } if (!this.modal && this.scrollMax > 0) { this.scroll = Phaser.Math.Clamp(this.scroll - dy * 0.4, 0, this.scrollMax); this.applyScroll(); } }; // mouse wheel on a computer
    const onUp = p => {
      held = null;
      if (this.scroller && this.scroller.held) { this.scroller.held = false; if (this.time.now - this.scroller.lastT > 90) this.scroller.v = 0; }
      const d = this.drag; this.drag = null;
      if (d && d.moved) { if (this.time.now - d.lastT > 90) this.scrollV = 0; setPressed(null); return; } // the finger lifts: the path keeps gliding a little (update)
      const c = this.pressed, same = c && hit(p) === c;
      setPressed(null);
      if (!same) return;
      if (c.btn && !this.modal) this.bounce(c); // a little pop on UPDATE and the gear
      sfx('tap'); if (c.action) c.action(); else if (c.st) this.openGoals(c.st.theme); // a stage tile opens the goals box, PLAY starts the stage
    };
    this.input.on('pointerdown', onDown);
    this.input.on('pointermove', onMove);
    this.input.on('pointerup', onUp);
    this.input.on('wheel', onWheel);
    this.input.on('pointerupoutside', () => { this.drag = null; if (this.scroller) this.scroller.held = false; setPressed(null); });
    this.events.once('shutdown', () => {
      this.input.off('pointerdown', onDown); this.input.off('pointermove', onMove);
      this.input.off('pointerup', onUp); this.input.off('pointerupoutside'); this.input.off('wheel', onWheel);
      this.pressed = null;
    });
  }

  // Places everything that scrolls: the line (drawn in thin slices so each has its own opacity), the little arms and the bubbles. Anything near the top or the bottom (the witch's hat) fades out.
  applyScroll() {
    const PA = M.path, S = this.scroll, g = this.pathGfx.line, gl = this.pathGfx.glow, bh = PA.bubbleH;
    const bottomAt = y => (y < PA.fadeStart ? 1 : Math.max(0, 1 - (y - PA.fadeStart) / (PA.lineBottom - PA.fadeStart))); // 1 = full, 0 = gone
    const topAt = (y, len) => Math.min(1, Math.max(0, y / len));
    g.clear(); gl.clear();
    for (let y = 0; y < PA.lineBottom; y += 2) { // the line has no top end (it runs off the screen); at the bottom it dissolves in a smooth gradient (fadeStart to lineBottom) just above the logo
      const k = bottomAt(y + 1);
      if (k <= 0.01) continue;
      g.fillStyle(PA.lineColor, k).fillRect(PA.x - PA.lineW / 2, y, PA.lineW, 2);
      gl.fillStyle(PA.lineColor, 0.14 * k).fillRect(PA.x - PA.lineW / 2 - 3, y, PA.lineW + 6, 2); // glow: 1 px less on each side than before
      gl.fillStyle(PA.lineColor, 0.22 * k).fillRect(PA.x - PA.lineW / 2 - 1, y, PA.lineW + 2, 2);
    }
    for (const b of this.bubbles) {
      const cy = b.cy + S, a = bottomAt(cy) * topAt(cy, PA.fadeTopBubble);
      b.cont.y = S; b.cont.setAlpha(a); b.cont.setVisible(a > 0.01);
      b.y = b.baseY + S; b.alpha = a;
      if (a > 0.01) g.fillStyle(PA.lineColor, a).fillRect(b.left ? b.x + b.w : PA.x, cy - PA.lineW / 2, PA.gap, PA.lineW); // little arm from the line to the bubble
    }
  }

  // Every frame (no finger down): the path keeps gliding after a drag and slows down; past an end it is pulled back to the end (the bounce).
  update(time, delta) {
    this.tiltStep(delta);
    if (!this.scrollMax || this.drag) return;
    const hi = this.scrollMax, out = this.scroll < 0 || this.scroll > hi;
    if (!out && Math.abs(this.scrollV) < 2) return;
    const dt = Math.min(delta, 50) / 1000;
    this.scroll += this.scrollV * dt;
    if (this.scroll < 0 || this.scroll > hi) {
      const target = Phaser.Math.Clamp(this.scroll, 0, hi);
      this.scrollV *= Math.exp(-14 * dt);
      this.scroll += (target - this.scroll) * (1 - Math.exp(-10 * dt));
      if (Math.abs(this.scroll - target) < 0.2) { this.scroll = target; this.scrollV = 0; }
    } else this.scrollV *= Math.exp(-M.path.friction * dt);
    this.applyScroll();
  }

  // One stage bubble: a plate with a colour tab, the name, the earned medals and the best score. A locked stage is faded and says SOON.
  makeBubble(nd, x, y, w, h, txt) {
    const art = this.textures.exists('ui_panel-parchment'); // the purple parchment (same as the settings); a locked stage is the same, darker; without the picture the old drawn plate
    const g = this.add.graphics();
    const b = { st: { theme: nd.theme }, locked: !!nd.locked, x, y, w, h, g, down: false, items: [] };
    // an open stage: its picture sits inside the ragged edge (tilePicture)
    const pictured = art && !b.locked && this.textures.exists('stage_' + nd.theme);
    const img = art ? this.add.image(x, y, pictured ? this.tilePicture(nd.theme, w, h) : this.parchment(w, h)).setOrigin(0, 0) : null;
    const add = (o, oy) => { b.items.push({ o, oy }); return o; }; // texts and medals sink with the plate when pressed
    const B = M.bubble, cx = x + w / 2, ink = art ? B.ink : P.cream, shadow = 0; // no outline: the thin font stays thin
    const title = (ty, s, color) => this.add.text(cx, ty, titleCase(s), { ...FONT_TITLE, fontSize: B.titleSize + 'px', color: hex(color) }).setOrigin(0.5); // stage names
    b.draw = () => {
      g.clear();
      const sink = art ? (b.down ? 1 : 0) : drawPlate(g, x, y, w, h, { fill: b.locked ? M.lockedFill : P.purple, border: b.locked ? M.lockedBorder : P.pink, down: b.down, radius: M.cardRadius });
      if (art) {
        img.setTint(b.down ? 0xcccccc : (b.locked ? B.lockedTint : 0xffffff)); img.y = y + sink;
        if (!b.locked) g.fillStyle(B.inset, 1).fillRoundedRect(x + 8, y + 24 + sink, w - 16, 22, 3); // a dark strip behind the medals so the grey ones can be seen on the tan
      }
      b.items.forEach(i => i.o.setY(i.oy + sink));
    };
    if (b.locked) {
      add(nd.named ? title(y + 24, nd.name, art ? B.lockedInk : M.lockedText) : txt(cx, y + 24, '???', B.nameSize, shadow, 0.5, art ? B.lockedInk : M.lockedText), y + 24); // '???' stays in the plain font (unreadable in the ornate one)
      if (nd.need) { // the stars still needed: a small star and a number, no words
        const star = add(this.add.image(cx - 12, y + 45, 'star_earned').setScale(0.7).setTint(0x9a9a9a), y + 45);
        add(txt(cx + 10, y + 45, String(nd.need), B.nameSize + 2, shadow, 0.5, art ? B.lockedInk : M.lockedText), y + 45);
      }
    } else {
      add(title(y + 16, nd.name, B.nameShadow), y + 16); // drop shadow: a dark copy 2 px lower, behind the name
      add(title(y + 14, nd.name, ink), y + 14);
      const medals = loadMedals(nd.theme), best = loadBest(nd.theme), keys = goalsOf(nd.theme), n = keys.length;
      keys.forEach((k, j) => {
        const im = add(this.add.image(0, y + 35, 'star_' + (medals[k] ? 'earned' : 'off')).setScale(B.medalScale), y + 35);
        im.x = cx + (j - (n - 1) / 2) * (im.displayWidth + B.medalGap);
      });
      if (best > 0) add(txt(cx, y + h - 13, 'Best ' + best, 10, shadow, 0.5, art ? B.bestInk : P.cyan).setFontSize(16 * B.bestPx / 3), y + h - 13);
    }
    b.cont = this.add.container(0, 0, [img, g, ...b.items.map(i => i.o)].filter(Boolean)); // order: panel, stage picture, strip, texts and medals
    b.draw();
    return b;
  }

  // The logo: drops in with a bounce, then floats up and down; every few seconds a bright band sweeps over its letters (pre-drawn frames made from the logo itself, so it works in WebGL and CANVAS).
  makeLogo() {
    const L = M.logo, SH = M.logoShine, src = this.textures.get('menu_logo').getSourceImage();
    if (this.textures.exists('menu_logo_decor')) { // the moon, stars, dots and bats of the logo picture: not part of the letters, they pop up one after the other in a circle (clockwise from the moon), then stay in the background
      const tex = this.textures.get('menu_logo_decor');
      (L.decorParts || []).forEach((r, i) => {
        const key = 'decor' + i; if (!tex.has(key)) tex.add(key, 0, r[0], r[1], r[2], r[3]);
        const at = L.decorAt && L.decorAt[i]; // a decoration can be moved to its own spot (screen x, y of its centre), e.g. the moon
        const im = this.add.image(at ? at[0] : L.x + (r[0] + r[2] / 2 - src.width / 2) * L.scale, at ? at[1] : L.y + (r[1] + r[3] / 2) * L.scale, 'menu_logo_decor', key).setScale(0);
        const sc = (L.decorScale && L.decorScale[i]) || L.scale; // a piece can have its own size too (the moon)
        if (L.decorPop) this.tweens.add({ targets: im, scale: sc, duration: 420, delay: L.decorDelay + i * L.decorStepMs, ease: 'Back.easeOut' }); else im.setScale(sc); // off: the moon and stars are simply there
      });
      if (!L.decorParts) this.add.image(L.x, L.y, 'menu_logo_decor').setOrigin(0.5, 0).setScale(L.scale);
    }
    const parts = ['fight', 'amp', 'flight'].map(k => 'menu_logo_' + k).filter(k => this.textures.exists(k)); // the words fly in one after the other; without the parts the whole logo rises at once
    const words = (parts.length === 3 ? parts : ['menu_logo']).map(k => this.add.image(L.x, H + 10, k).setOrigin(0.5, 0).setScale(L.scale));
    if (words.length === 3) this.children.moveBelow(words[1], words[0]); // stacking (Omri's order): & at the bottom, Fight over it, Flight on top
    const keys = [];
    if (SH.on) try {
      const w = src.width, h = src.height, base = document.createElement('canvas'); base.width = w; base.height = h;
      const bx = base.getContext('2d'); bx.drawImage(src, 0, 0);
      const px = bx.getImageData(0, 0, w, h).data, span = w + h * 0.5 + SH.band * 2;
      for (let f = 0; f < SH.frames; f++) {
        const key = 'logo_shine_' + f; keys.push(key);
        if (this.textures.exists(key)) continue;
        const cv = this.textures.createCanvas(key, w, h), ctx = cv.getContext(), out = ctx.createImageData(w, h), c = -SH.band + span * f / (SH.frames - 1);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4, a = px[i + 3], t = Math.abs(x + y * 0.5 - c) / (SH.band / 2);
          if (a < 20 || t >= 1) continue; // only logo pixels inside the band
          const k = (1 - t) * SH.strength;
          out.data[i] = px[i] + (255 - px[i]) * k; out.data[i + 1] = px[i + 1] + (255 - px[i + 1]) * k; out.data[i + 2] = px[i + 2] + (255 - px[i + 2]) * k; out.data[i + 3] = a;
        }
        ctx.putImageData(out, 0, 0); cv.refresh();
      }
    } catch (e) { keys.length = 0; } // no shine if the picture cannot be read
    const shine = keys.length ? this.add.image(L.x, H + 10, keys[0]).setOrigin(0.5, 0).setScale(L.scale).setVisible(false) : null;
    const all = shine ? [...words, shine] : words; // everything that floats together
    words.forEach((im, i) => this.tweens.add({ targets: im, y: L.y, duration: L.riseMs, delay: 150 + i * L.wordStepMs, ease: 'Back.easeOut', easeParams: [L.overshoot], // each word rises from below the screen and settles with a little overshoot
      onComplete: () => { if (i === words.length - 1) this.tweens.add({ targets: all, y: L.y + SH.float, duration: SH.floatMs / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); } }));
    if (shine) shine.y = L.y; // (the glint picture sits at the final spot, hidden until the first sweep)
    if (shine) this.time.addEvent({ delay: SH.everyMs, startAt: SH.everyMs - SH.firstMs, loop: true, callback: () => {
      let k = 0; shine.setVisible(true).setTexture(keys[0]);
      this.time.addEvent({ delay: SH.frameMs, repeat: keys.length - 1, callback: () => { shine.setTexture(keys[Math.min(k++, keys.length - 1)]); } });
      this.time.delayedCall(SH.frameMs * (keys.length + 1), () => shine.setVisible(false));
    } });
  }

  // The gear: a small pixel-art cog drawn in code (art pixel = GE.px game px).
  drawGear(g, GE) {
    const n = GE.art, c = (n - 1) / 2, px = GE.px, x0 = GE.x - n * px / 2, y0 = GE.y - n * px / 2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dx = i - c, dy = j - c, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const body = d <= n * 0.38 && d >= n * 0.16, tooth = d > n * 0.38 && d <= n * 0.5 && Math.cos(8 * a) > 0.2;
      if (!body && !tooth) continue;
      g.fillStyle(dx + dy > 1 ? GE.shade : GE.color, 1).fillRect(x0 + i * px, y0 + j * px, px, px);
    }
  }

  // A box that has just opened grows from 70% to full size with a small bounce, around (cx, cy). Its objects sit in one container
  // (kept at their normal places), so only the container is scaled; the dark veil behind it just fades in.
  popIn(box, veil, cx, cy) {
    if (this.popTween) this.popTween.remove();
    const set = k => { if (box.active) box.setScale(k).setPosition(cx * (1 - k), cy * (1 - k)); };
    set(0.7); veil.setAlpha(0);
    this.tweens.add({ targets: veil, alpha: 1, duration: 150 });
    this.popTween = this.tweens.addCounter({ from: 0.7, to: 1, duration: 240, ease: 'Back.easeOut', onUpdate: t => set(t.getValue()), onComplete: () => set(1) });
  }

  parchment(w, h) { return parchmentKey(this, w, h); }

  tilePicture(theme, w, h) { return tileKey(this, theme, w, h); }

  // Closing a box = popIn played backwards (a little bigger, then down to 70%; the veil fades out at the end). No taps meanwhile; done() removes it.
  popOut(box, veil, cx, cy, done) {
    if (this.popTween) this.popTween.remove();
    this.panelButtons = [];
    this.tweens.killTweensOf(veil);
    this.tweens.add({ targets: veil, alpha: 0, duration: 150, delay: 90 });
    this.popTween = this.tweens.addCounter({ from: 1, to: 0.7, duration: 240, ease: 'Back.easeIn', onUpdate: t => { const k = t.getValue(); if (box.active) box.setScale(k).setPosition(cx * (1 - k), cy * (1 - k)); }, onComplete: done });
  }
}

addParts(MenuScene, BoxesPart, ShopPart, DecorPart);
