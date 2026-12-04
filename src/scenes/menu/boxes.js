// The stage box, settings and credits. Methods of MenuScene (added to it in MenuScene.js), so `this` is the scene.
import { buttonKey, addSlice, BTN_INK, BTN_HOT, drawIcon, iconScroll, ICON_H, drawX, CLOSE_W } from '../../buttons.js';
import { music, volume } from '../../sound.js';
import { drawVolBar, VOL_W } from '../../volbar.js';
import { CONFIG as C, hex } from '../../config.js';
import { goalScale } from '../../sprites.js';
import { FONT, FONT_TITLE, FONT_MONO, titleShadow, titleCase, fpx, drawPlate } from '../../hud.js';
import { goalsOf, loadMedals } from '../../medals.js';
import { latestVersion, refreshFiles } from '../../update.js';
import { CREDITS } from '../../credits.js';
import { W, H, M, P, CTL_KEY, FX_KEY } from './shared.js';

export class BoxesPart {
  // The UPDATE button (in the settings): gets fresh copies of all game files and reloads (also fixes an old saved copy in the browser
  // or the installed app). When the menu opens it asks the server for the newest version number; if it is newer, the button turns
  // red and the cog gets a !.
  makeUpdate(y, keep) {
    const art = this.textures.exists('ui_med-button'), UB = M.updateBtn; // the tan button of the Medieval UI pack (9-slice: the round ends stay, the middle stretches); without the picture the old drawn plate is used
    const ubw = art ? UB.w : M.updateW, ubh = art ? 26 : M.updateH, bx = (W - ubw) / 2, by = y;
    const btn = { btn: true, x: bx - 8, y: by - 4, w: ubw + 16, h: ubh + 8, g: keep(this.add.graphics(), 1), down: false, hot: false, busy: false }; // x / y / w / h = the touch area, bigger than the picture (a thumb needs about 44 phone px)
    btn.img = art ? keep(addSlice(this, bx, by, buttonKey(this), ubw, 26, 10, 10, 0, 0).setOrigin(0, 0), 1) : null;
    btn.label = keep(this.add.text(W / 2, by + ubh / 2, 'Update', { ...FONT, fontSize: fpx(M.updateSize) + 'px', color: hex(P.cream), stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(0.5), 2);
    btn.draw = () => {
      btn.g.clear();
      if (art) {
        const w = Math.max(ubw, 2 * Math.ceil((btn.label.width + 28) / 2)), x = (W - w) / 2; // the button widens when its text needs it (the scroll ends take about 14 px each side)
        btn.img.setSize(w, 26).setX(x); btn.x = x - 8; btn.w = w + 16; // normal, pressed, or hover (a newer version is waiting); dark brown text
        btn.img.setTint(btn.down ? 0xbbbbbb : 0xffffff).setY(by + (btn.down ? 1 : 0)); // pressed: darker and 1 px lower
        btn.label.setColor(btn.hot ? BTN_HOT : BTN_INK).setStroke(BTN_INK, 0); // a newer version waiting: red text
        btn.label.setY(by + ubh / 2 + C.btnTextDy + (btn.down ? 1 : 0));
        return;
      }
      const sink = drawPlate(btn.g, bx, by, M.updateW, M.updateH, { fill: btn.hot ? M.updateHotColor : M.updateColor, border: btn.hot ? M.updateHotBorder : P.pink, down: btn.down, radius: 8 });
      btn.label.setColor(btn.hot ? hex(P.dark) : hex(P.cream)).setStroke(hex(P.shadow), 0); // dark text on the orange plate
      btn.label.setY(by + (M.updateH - M.plateDrop) / 2 + sink + 1);
    };
    btn.draw();
    btn.action = async () => {
      if (btn.busy) return;
      btn.busy = true; btn.label.setText('Updating...'); btn.draw();
      try { await refreshFiles(); window.location.reload(); }
      catch (e) { btn.label.setText('No internet'); btn.draw(); this.time.delayedCall(2200, () => { btn.busy = false; btn.label.setText(btn.hot ? 'New version' : 'Update'); btn.draw(); }); }
    };
    latestVersion().then(v => {
      if (!v || v === C.version || !btn.label.active) return; // same version, offline, or the menu was already left
      btn.hot = true; btn.label.setText('New version'); btn.draw();
      this.gearBadge.setVisible(true); // the ! on the cog
    });
    return btn;
  }

  // The close button of every box: a small scroll with an X in the top right corner (its tap area is bigger than the picture).
  // (right, top) = the box's own right edge and top; keep = the box's way of collecting its objects.
  closeX(right, top, keep, action) {
    const w = CLOSE_W, x = right - w - 8, y = top + 8, art = this.textures.exists('ui_med-button');
    const bt = { btn: true, x: x - 8, y: y - 7, w: w + 16, h: 40, down: false, shown: true, action };
    bt.img = art ? keep(addSlice(this, x, y, 'ui_med-button', w, 26, 10, 10, 0, 0).setOrigin(0, 0), 1) : null;
    const g = keep(this.add.graphics(), 2), cx = x + w / 2, cy = y + 13; // a drawn pixel X (the text font's X reads as another letter)
    drawX(g, cx, cy, art ? BTN_INK : hex(P.cream));
    bt.label = g;
    bt.draw = () => { const sink = bt.down ? 1 : 0; if (bt.img) bt.img.setTint(bt.down ? 0xbbbbbb : 0xffffff).setY(y + sink); g.setY(sink); };
    bt.draw();
    return bt;
  }

  // The settings panel (closed at first), everything centred: CONTROLS (drag / stick) and EFFECTS (full / low) as two buttons side by side,
  // SOUND and MUSIC volume sliders (music at 0: your own music or video can play alone), UPDATE; X closes. All saved. (Tune panel: 5 taps on the version number.)
  makeSettings() {
    const S = M.settings, objs = [], mid = S.x + S.w / 2, ink = hex(S.ink);
    const keep = (o, dz = 0) => { o.setDepth(S.depth + dz).setVisible(false); objs.push(o); return o; };
    const cream = hex(P.cream); // light text on the purple panel; the words on the light buttons stay dark (ink)
    const T = (x, y, s, color = cream) => keep(this.add.text(x, y, s, { ...FONT_MONO, color }).setOrigin(0.5), 2);
    const veil = keep(this.add.graphics(), -1); veil.fillStyle(0x000000, 0.55).fillRect(0, 0, W, H);
    if (this.textures.exists('ui_panel-parchment')) keep(this.add.image(S.x, S.y, this.parchment(S.w, S.h)).setOrigin(0, 0));
    else { const back = keep(this.add.graphics()); back.fillStyle(0x3a1a72, 1).fillRoundedRect(S.x, S.y, S.w, S.h, M.plateRadius); }
    keep(titleShadow(this.add.text(mid, S.y + 28, 'Settings', { ...FONT_TITLE, fontSize: C.titleSize + 'px', color: hex(P.title) }).setOrigin(0.5)), 2); // the ornate title font
    this.panelButtons = [];
    // Omri's flat parchment buttons (80 x 26, 10 px ends). isOn = null: a plain button; else a choice, faded when it is not the chosen one
    const mkBtn = (x, y, w, key, label, action, isOn = null) => {
      const h = 26, bt = { btn: true, x: x - 2, y: y - 4, w: w + 4, h: h + 8, down: false, action, shown: false };
      bt.img = keep(addSlice(this, x, y, key, w, h, 10, 10, 0, 0).setOrigin(0, 0), 1);
      bt.label = T(x + w / 2, y + 12 + C.btnTextDy, label, ink);
      bt.draw = () => {
        const on = !isOn || isOn(), sink = bt.down ? 1 : 0;
        bt.img.setTint(bt.down ? 0xbbbbbb : 0xffffff).setAlpha(on ? 1 : 0.45).setY(y + sink);
        bt.label.setAlpha(on ? 1 : 0.5).setY(y + 12 + C.btnTextDy + sink);
      };
      this.panelButtons.push(bt);
      return bt;
    };
    const pair = (y, options, current, choose) => { // two buttons side by side
      const w = 62, gap = 6, list = options.map(([value, label], i) => mkBtn(mid - w - gap / 2 + i * (w + gap), y, w, i ? 'ui_flat2' : 'ui_flat1', label, () => { choose(value); list.forEach(b => b.draw()); }, () => current() === value));
    };
    T(mid, S.y + 57, 'Controls');
    pair(S.y + 67, [['drag', 'Drag'], ['stick', 'Stick']], () => (C.ship.controls === 'stick' ? 'stick' : 'drag'), v => {
      C.ship.controls = v;
      try { localStorage.setItem(CTL_KEY, v); } catch (e) { /* not saved */ }
    });
    T(mid, S.y + 105, 'Effects');
    pair(S.y + 115, [['full', 'Full'], ['low', 'Low']], () => (this.fxLow ? 'low' : 'full'), v => {
      if (v === (this.fxLow ? 'low' : 'full')) return;
      try { localStorage.setItem(FX_KEY, v); } catch (e) { /* not saved */ }
      this.scene.restart({ settings: true }); // the menu is rebuilt with the new setting, then the settings open again
    });
    this.volBars = [['sound', 'Sound', S.y + 155], ['music', 'Music', S.y + 194]].map(([key, label, y]) => {
      T(mid, y, label);
      const bar = { key, x: Math.round(mid - VOL_W / 2), y: y + 16, g: keep(this.add.graphics(), 1) };
      drawVolBar(bar.g, bar.x, bar.y, volume(key));
      return bar;
    });
    this.panelButtons.push(this.makeUpdate(S.y + 239, keep));
    // Credits: a small button, the scroll drawn at two thirds (its pixels stay even)
    const cw = 56, cx = mid - cw / 2, cy = S.y + 274, credits = { x: cx - 8, y: cy - 6, w: cw + 16, h: 30, down: false, shown: false, action: () => this.openCredits() };
    const cimg = keep(addSlice(this, cx, cy, 'ui_med-button', cw * 1.5, 26, 10, 10, 0, 0).setOrigin(0, 0).setScale(2 / 3), 1);
    credits.label = T(mid, cy + 10, 'Credits', ink).setFontSize(C.smallPx);
    credits.draw = () => { const sink = credits.down ? 1 : 0; cimg.setTint(sink ? 0xbbbbbb : 0xffffff).setY(cy + sink); credits.label.setY(cy + 10 + sink); };
    this.panelButtons.push(credits);
    this.panelButtons.push(this.closeX(S.x + S.w, S.y, keep, () => this.popOut(this.panelBox, this.panelVeil, S.x + S.w / 2, S.y + S.h / 2, () => this.openSettings(false))));
    this.panelVeil = veil; this.panelBox = this.add.container(0, 0, objs.filter(o => o !== veil)).setDepth(S.depth);
    this.panelObjs = objs;
  }

  // The stage box: tap a stage, see its picture and name, its goals with the stars you already have, then a big Play; X closes.
  // The same purple parchment as the shop, settings and end screen.
  openGoals(theme) {
    if (this.modal) return;
    const L = C.lightbox, node = M.path.nodes.find(n => n.theme === theme), keys = goalsOf(theme), saved = loadMedals(theme), objs = [];
    const D = L.depth, P0 = C.boxPad, PIC = P0 - 4, h = 59 + P0 + L.picH + keys.length * L.rowGap, y0 = Math.round((H - h) / 2), art = this.textures.exists('ui_panel-parchment');
    const keep = (o, dz = 0) => { o.setDepth(D + dz); objs.push(o); return o; };
    const T = (x, y, s, size, align, color) => keep(this.add.text(x, y, s, { ...FONT, fontSize: fpx(size) + 'px', color: hex(color), stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(align, 0.5), 2);
    const veil = keep(this.add.graphics().fillStyle(0x000000, 0.55).fillRect(0, 0, W, H), -1);
    if (art) keep(this.add.image(L.x, y0, this.parchment(L.w, h)).setOrigin(0, 0), 0);
    else keep(this.add.graphics().fillStyle(0x3a1a72, 1).fillRoundedRect(L.x, y0, L.w, h, 10), 0);
    // the stage picture in its own ragged frame, the name on it
    if (art && this.textures.exists('stage_' + theme)) keep(this.add.image(W / 2, y0 + PIC, this.tilePicture(theme, L.picW, L.picH)).setOrigin(0.5, 0), 1);
    keep(titleShadow(this.add.text(W / 2, y0 + PIC + L.picH / 2, titleCase(node ? node.name : ''), { ...FONT_TITLE, fontSize: L.titleSize + 'px', color: hex(P.title) }).setOrigin(0.5)), 2); // the ornate title font
    const names = { cats: 'Cats', allCoins: 'Coins', killAll: 'Enemies', noHit: 'No hit' };
    keys.forEach((k, i) => { // a goal not earned yet: the same icon, faded
      const y = y0 + 30 + L.picH + i * L.rowGap, done = saved[k];
      keep(this.add.image(L.x + 34, y, 'goal_' + k + '_earned').setScale(goalScale(this, k, L.iconBox)).setAlpha(done ? 1 : L.dim), 2);
      T(L.x + 52, y, names[k], L.textSize, 0, done ? P.cream : 0xa89cd0);
      keep(this.add.image(L.x + L.w - 30, y, done ? 'star_earned' : 'star_off').setScale(1), 2);
    });
    const art2 = this.textures.exists('ui_med-button');
    const playButton = (by, bw, action) => { // Play: the play triangle (the same as Continue) on a bigger scroll; by = its top
      const bt = { btn: true, x: W / 2 - bw / 2 - 4, y: by - 2, w: bw + 8, h: ICON_H + 4, down: false, action, shown: true }, cy = by + ICON_H / 2;
      bt.img = art2 ? keep(iconScroll(this, buttonKey(this), W / 2, cy, bw), 1) : null;
      bt.label = keep(drawIcon(this.add.graphics(), 'cont', W / 2, cy, art2 ? BTN_INK : hex(P.cream)), 2);
      bt.draw = () => { const sink = bt.down ? 1 : 0; if (bt.img) bt.img.setTint(bt.down ? 0xbbbbbb : 0xffffff).setY(by + sink); bt.label.setY(sink); };
      return bt;
    };
    let box = null;
    const close = () => { if (this.popTween) this.popTween.remove(); objs.forEach(o => o.destroy()); box.destroy(); this.boxObjs = null; this.modal = false; this.panelButtons = this.settingsButtons; };
    const by = y0 + 24 + L.picH + keys.length * L.rowGap;
    const play = playButton(by, L.playW, () => { close(); this.scene.start('Play', { theme }); });
    const back = this.closeX(L.x + L.w, y0, keep, () => this.popOut(box, veil, W / 2, y0 + h / 2, close));
    box = this.add.container(0, 0, objs.filter(o => o !== veil)).setDepth(D);
    this.popIn(box, veil, W / 2, y0 + h / 2);
    this.boxObjs = objs; this.modal = true; this.panelButtons = [play, back];
  }

  // The credits box (settings > Credits): the makers of the art, sounds and fonts (src/credits.js) in one list that scrolls (drag or
  // mouse wheel). It opens ON TOP of the settings, which stay open behind it; X takes only this box away.
  openCredits() {
    const w = 190, h = 270, x = (W - w) / 2, y0 = Math.round((H - h) / 2), mid = W / 2, D = M.settings.depth + 10, objs = [];
    const top = y0 + 53, view = h - 53 - C.boxPad; // the window the list shows through
    const keep = (o, dz = 0) => { o.setDepth(D + dz); objs.push(o); return o; };
    const veil = keep(this.add.graphics().fillStyle(0x000000, 0.45).fillRect(0, 0, W, H), -1);
    if (this.textures.exists('ui_panel-parchment')) keep(this.add.image(x, y0, this.parchment(w, h)).setOrigin(0, 0));
    else keep(this.add.graphics().fillStyle(0x3a1a72, 1).fillRoundedRect(x, y0, w, h, M.plateRadius));
    keep(titleShadow(this.add.text(mid, y0 + 28, 'Credits', { ...FONT_TITLE, fontSize: C.titleSize + 'px', color: hex(P.title) }).setOrigin(0.5)), 2);
    // the list is its own container so it can be clipped to the window; the list, its window and the scroll bar grow and shrink with the box
    const lines = []; let y = top + 6;
    const T = (s, color) => lines.push(this.add.text(mid, y, s, { ...FONT_MONO, color }).setFontSize(C.smallPx).setOrigin(0.5));
    CREDITS.forEach(([what, who]) => {
      if (what) { T(what, '#a89cd0'); y += 11; }
      who.forEach(line => { T(line, hex(P.cream)); y += 11; });
      y += 6;
    });
    const max = Math.max(0, y - top - view);
    const list = this.add.container(0, 0, lines).setDepth(D + 3);
    const clip = this.make.graphics({ add: false }).fillStyle(0xffffff, 1).fillRect(x + 6, top, w - 12, view);
    list.setMask(clip.createGeometryMask());
    const bar = keep(this.add.graphics(), 3);
    const sc = { top, bottom: top + view, x0: x, x1: x + w, at: 0, v: 0, held: false };
    let box = null;
    sc.move = dy => { sc.at = Phaser.Math.Clamp(sc.at + dy, 0, max); };
    const follow = (time, delta) => {
      if (!sc.held && sc.v) { sc.move(sc.v * delta / 1000); sc.v *= Math.exp(-4 * delta / 1000); if (Math.abs(sc.v) < 4) sc.v = 0; } // a little glide after the finger lifts
      const k = box.scaleX;
      list.setScale(k).setPosition(box.x, box.y - sc.at * k);
      lines.forEach(t => { // fade near an edge only while there is more text beyond it
        const ty = t.y - sc.at, up = sc.at > 1 ? (ty - top - 4) / 30 : 1, down = sc.at < max - 1 ? (top + view - 4 - ty) / 30 : 1;
        t.setAlpha(Phaser.Math.Clamp(Math.min(up, down), 0, 1));
      });
      clip.setScale(k).setPosition(box.x, box.y); bar.setScale(k).setPosition(box.x, box.y);
      const th = Math.max(14, view * view / (view + max));
      bar.clear();
      if (max) bar.fillStyle(0xa89cd0, 0.8).fillRect(x + w - 18, top + (view - th) * sc.at / max, 2, th); // where you are in the list
    };
    const gone = () => { this.events.off('update', follow); this.events.off('shutdown', gone); this.scroller = null; };
    const close = () => { gone(); objs.forEach(o => o.destroy()); box.destroy(); list.destroy(); clip.destroy(); this.boxObjs = null; this.panelButtons = this.settingsButtons; };
    const back = this.closeX(x + w, y0, keep, () => { sc.v = 0; this.popOut(box, veil, mid, y0 + h / 2, close); });
    box = this.add.container(0, 0, objs.filter(o => o !== veil && o !== bar)).setDepth(D);
    this.popIn(box, veil, mid, y0 + h / 2);
    follow(0, 0);
    this.events.on('update', follow); this.events.once('shutdown', gone);
    this.scroller = sc; this.boxObjs = objs; this.panelButtons = [back];
  }

  openSettings(on, pop = true) {
    if (on && pop) this.popIn(this.panelBox, this.panelVeil, M.settings.x + M.settings.w / 2, M.settings.y + M.settings.h / 2);
    else { if (this.popTween) this.popTween.remove(); this.panelBox.setScale(1).setPosition(0, 0); this.panelVeil.setAlpha(1); }
    this.modal = on;
    this.panelButtons = this.settingsButtons;
    this.panelObjs.forEach(o => o.setVisible(on));
    this.panelButtons.forEach(b => { b.shown = on; b.label.setVisible(on); b.draw(); });
  }
}
