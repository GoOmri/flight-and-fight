// The pause button and pause screen. Methods of PlayScene (added to it in PlayScene.js), so `this` is the scene.
import { popIn, popOut } from '../../popin.js';
import { buttonKey, addSlice, BTN_INK, drawIcon, iconScroll, ICON_SCALE, ICON_H, drawX, CLOSE_W } from '../../buttons.js';
import { sfx, music, pauseSound, volume, setVolume } from '../../sound.js';
import { drawVolBar, volFrom, volHit, VOL_W } from '../../volbar.js';
import { CONFIG as C, hex } from '../../config.js';
import { FONT, FONT_TITLE, titleShadow, fpx, drawPlate } from '../../hud.js';
import { W, H } from './shared.js';

export class PausePart {
  // ---------- pause ----------
  makePauseButton() {
    const B = C.pauseBtn, P = C.menu.pal, s = B.size;
    const g = this.add.graphics().setDepth(52);
    g.fillStyle(B.fill, 0.85).fillRoundedRect(B.x - s / 2, B.y - s / 2, s, s, 4);
    g.lineStyle(1, B.border, 1).strokeRoundedRect(B.x - s / 2 + 0.5, B.y - s / 2 + 0.5, s - 1, s - 1, 4);
    g.fillStyle(B.ink, 1).fillRect(B.x - 5, B.y - 5, 4, 10).fillRect(B.x + 1, B.y - 5, 4, 10); // two bars
    this.pauseBtnGfx = g;
  }

  pauseHit(x, y) { const B = C.pauseBtn; return Math.abs(x - B.x) <= B.hit / 2 && Math.abs(y - B.y) <= B.hit / 2; }

  pauseGame() {
    if (this.paused || this.over) return;
    this.paused = true; this.pauseAt = this.time.now;
    pauseSound(true); sfx('tap');
    this.physics.world.pause(); this.tweens.pauseAll(); this.anims.pauseAll();
    this.dragId = null; this.stickV.set(0, 0); this.stopping = false; this.stickC.set(W / 2, C.stick.restY);
    const P = C.menu.pal, ui = [];
    ui.push(this.add.rectangle(W / 2, H / 2, W, H, C.pauseBtn.veil, C.pauseBtn.veilAlpha).setDepth(70));
    ui.push(titleShadow(this.add.text(W / 2, H / 2 - 80, 'Paused', { ...FONT_TITLE, fontSize: C.endScreen.titleSize + 'px', color: hex(P.title), align: 'center' }).setOrigin(0.5).setDepth(71)));
    const box = this.add.container(0, 0, ui.slice(1)).setDepth(71); // everything but the dark veil
    this.pauseUi = { objs: ui, btnObjs: [], list: [], box };
    this.pauseButtons('main');
  }

  // the buttons of the pause screen: the main page, or the options page (sound, music)
  pauseButtons(page) {
    const B = C.pauseBtn, P = C.menu.pal, CR = hex(P.cream), ui = this.pauseUi.btnObjs;
    ui.forEach(o => o.destroy()); ui.length = 0;
    const rows = page === 'main' ? [['cont', 'Continue'], ['options', 'Options'], ['restart', 'Restart'], ['menu', 'Menu']]
      : [['sound', 'Sound'], ['music', 'Music']];
    this.pauseUi.list = rows.map(([id, label], i) => {
      const y = H / 2 - 25 + i * (page === 'main' ? B.iconStep : B.btnH + B.gap);
      if (id === 'sound' || id === 'music') { // a label with a volume bar under it
        const bx = Math.round(W / 2 - VOL_W / 2), by = y + 6, g = this.add.graphics().setDepth(72);
        drawVolBar(g, bx, by, volume(id));
        ui.push(g, this.add.text(W / 2, y - 9, label, { ...FONT, fontSize: fpx(B.textSize) + 'px', color: CR, stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(0.5).setDepth(72));
        return { id, bar: true, bx, by, g };
      }
      const bw = id === 'cont' ? B.mainW : B.iconW, art = this.textures.exists('ui_med-button'); // the main button is the biggest
      if (art) ui.push(iconScroll(this, buttonKey(this), W / 2, y + 1, bw).setDepth(71));
      else { const gg = this.add.graphics().setDepth(71); drawPlate(gg, W / 2 - bw / 2, y - B.btnH / 2, bw, B.btnH, { fill: B.fill, border: B.border, down: false }); ui.push(gg); }
      const ink = art ? BTN_INK : CR;
      if (id === 'options' && this.textures.exists('ui_gear')) ui.push(this.add.image(W / 2, y + 1, 'ui_gear').setScale(ICON_SCALE).setDepth(72)); // the settings cog itself
      else if (id === 'options') ui.push(this.add.text(W / 2, y + C.btnTextDy, label, { ...FONT, fontSize: fpx(B.textSize) + 'px', color: ink }).setOrigin(0.5).setDepth(72));
      else ui.push(drawIcon(this.add.graphics().setDepth(72), id, W / 2, y + 1, ink));
      return { id, x: W / 2, y, w: bw + 8, h: ICON_H + 4 };
    });
    if (page !== 'main') { // the options close with the same X as every box, up beside the title
      const x = C.endScreen.x + C.endScreen.w - 8 - CLOSE_W, y = H / 2 - 93, art = this.textures.exists('ui_med-button');
      if (art) ui.push(addSlice(this, x, y, 'ui_med-button', CLOSE_W, 26, 10, 10, 0, 0).setOrigin(0, 0).setDepth(71));
      ui.push(drawX(this.add.graphics().setDepth(72), x + CLOSE_W / 2, y + 13, art ? BTN_INK : CR));
      this.pauseUi.list.push({ id: 'back', x: x + CLOSE_W / 2, y: y + 13, w: 40, h: 40 });
    }
    this.pauseUi.box.add(ui);
    popIn(this, this.pauseUi.box, W / 2, H / 2);
  }

  // a drag of the volume slider that was taken hold of (pause screen)
  pauseVolume(x) {
    const b = this.pauseUi.held;
    if (!b) return;
    const v = volFrom(x, b.bx);
    if (setVolume(b.id, v)) { drawVolBar(b.g, b.bx, b.by, v); if (b.id === 'sound') sfx('coin'); }
  }

  pauseTap(x, y) {
    if (this.pauseUi.closing) return;
    this.pauseUi.held = this.pauseUi.list.find(b => b.bar && volHit(x, y, b.bx, b.by)) || null;
    this.pauseVolume(x);
    const b = this.pauseUi.list.find(b => !b.bar && Math.abs(x - b.x) <= b.w / 2 && Math.abs(y - b.y) <= b.h / 2);
    if (!b) return;
    sfx('tap');
    if (b.id === 'cont') { this.pauseUi.closing = true; this.pauseUi.held = null; popOut(this, this.pauseUi.box, W / 2, H / 2, () => this.resumeGame()); } // the box shrinks away, then the game goes on
    else if (b.id === 'options') this.pauseButtons('options');
    else if (b.id === 'back') this.pauseButtons('main');
    else if (b.id === 'restart') { this.anims.resumeAll(); this.scene.restart(this.startData); } // start the stage again (the run so far is lost, nothing saved)
    else if (b.id === 'menu') { this.anims.resumeAll(); this.scene.start('Menu'); } // a pause never saves anything: leaving loses the run
  }

  resumeGame() {
    if (!this.paused) return;
    const d = this.time.now - this.pauseAt; // time deadlines move by the time spent paused
    this.invulnUntil += d; this.stunUntil += d; this.shipFlashUntil += d;
    [...this.pauseUi.objs, ...this.pauseUi.btnObjs, this.pauseUi.box].forEach(o => o.destroy()); this.pauseUi = null;
    this.physics.world.resume(); this.tweens.resumeAll(); this.anims.resumeAll();
    this.paused = false;
    pauseSound(false);
  }
}
