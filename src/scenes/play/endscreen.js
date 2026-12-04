// Stage clear and game over. Methods of PlayScene (added to it in PlayScene.js), so `this` is the scene.
import { popIn } from '../../popin.js';
import { buttonKey, parchmentKey, tileKey, BTN_INK, drawIcon, iconScroll, ICON_H } from '../../buttons.js';
import { sfx, music, ringSound } from '../../sound.js';
import { CONFIG as C, hex } from '../../config.js';
import { goalScale } from '../../sprites.js';
import { FONT, FONT_TITLE, titleShadow, titleCase, fpx } from '../../hud.js';
import { saveMedals, saveBest } from '../../medals.js';
import { loadBank } from '../../bank.js';
import { W, H } from './shared.js';

export class EndscreenPart {
  gameOver() {
    music(null); ringSound(null); sfx('gameOver', 350); // after the hit sound
    this.vx = this.vy = 0; // clouds stop boosting
    if (!this.testRun) saveBest(this.score, this.stageTheme); // the high score also counts when the run ends in a game over (it was only saved on STAGE CLEAR before)
    this.endScreen('GAME OVER', hex(C.menu.pal.title), false);
    this.ship.setVisible(false).setAlpha(1);
  }

  stageClear() {
    music(null); ringSound(null); sfx('stageClear');
    this.vx = this.vy = 0;
    this.medals.finish(this.enemiesKilled, this.cats.allSaved());
    this.syncMedals();
    const isNew = this.testRun ? null : saveMedals(this.medals.state, this.stageTheme);
    if (!this.testRun) saveBest(this.score, this.stageTheme);
    this.endScreen('STAGE CLEAR', hex(C.menu.pal.title), true, isNew);
    this.ship.setAlpha(1);
  }

  // Shared end screen (game over / stage clear): a purple parchment box. Stage clear: the stars on top, one row per goal with
  // what was done, then score and coins. Game over: score and coins. Buttons AGAIN and MENU (a tap elsewhere does nothing).
  endScreen(title, col, stats, isNew) {
    this.over = true;
    this.restartAt = this.time.now + C.ship.restartDelayMs;
    this.ship.body.enable = false;
    this.enemies.children.iterate(e => { if (e && e.active) e.body.setVelocity(0, 0); });
    this.enemyBullets.children.iterate(b => { if (b && b.active) this.kill(b); });
    this.bullets.children.iterate(b => { if (b && b.active) this.kill(b); });
    this.muzzle.forEach(m => m.setVisible(false));
    const E = C.endScreen, P = C.menu.pal, CR = hex(P.cream), DIM = '#a89cd0';
    const ease = C.feel.endEaseMs, live = ease > 0; // live = things move (stars land, numbers count)
    const keys = stats ? this.goalKeys : [];
    // the same layout as the stage box: picture with the title, one short row per goal with its own star, then score and coins
    const P0 = C.boxPad, PIC = P0 - 4, h = (stats ? 195 + P0 + keys.length * E.rowGap : 187 + P0), y0 = Math.round((H - h) / 2), left = E.x + P0, right = E.x + E.w - P0, mid = E.x + E.w / 2;
    const veil = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55).setDepth(60);
    const parts = [], add = o => { parts.push(o); return o; }; // everything in the box, drawn in this order
    const t = (x, y, s, size, color, ox = 0.5) => add(this.add.text(x, y, s, { ...FONT, fontSize: fpx(size) + 'px', color, stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(ox, 0.5));
    const art0 = this.textures.exists('ui_panel-parchment');
    if (art0) add(this.add.image(E.x, y0, parchmentKey(this, E.w, h)).setOrigin(0, 0));
    else add(this.add.rectangle(E.x, y0, E.w, h, 0x3a1a72).setOrigin(0, 0));
    if (art0 && this.textures.exists('stage_' + this.stageTheme)) add(this.add.image(mid, y0 + PIC, tileKey(this, this.stageTheme, E.picW, E.picH)).setOrigin(0.5, 0));
    add(titleShadow(this.add.text(mid, y0 + PIC + E.picH / 2, titleCase(title), { ...FONT_TITLE, fontSize: E.titleSize + 'px', color: col }).setOrigin(0.5)));
    let y = y0 + 30 + E.picH, starsDone = 0, coinsFrom = null;
    if (stats) {
      const hits = this.hitsTaken, starX = E.x + E.w - 30;
      const names = { cats: 'Cats', allCoins: 'Coins', killAll: 'Enemies', noHit: 'No hit' };
      const values = { cats: this.cats.saved + '/' + this.cats.total, allCoins: this.coinsCollected + '/' + this.coinsSpawned, // coins, not score: what flies into the Bank below
        killAll: this.enemiesKilled + '/' + this.enemiesSpawned, noHit: hits + (hits === 1 ? ' hit' : ' hits') };
      keys.forEach(k => {
        const done = this.medals.state[k] === 'earned';
        add(this.add.image(E.x + 34, y, 'goal_' + k + '_earned').setScale(goalScale(this, k, E.iconBox)).setAlpha(done ? 1 : E.dim));
        t(E.x + 52, y, names[k], 10, done ? CR : DIM, 0);
        const fresh = !!(isNew && isNew[k]); // a new star: the count moves up and "New" sits under it (no room beside it)
        const val = add(this.add.text(starX - 16, fresh ? y - 5 : y, values[k], { ...FONT, fontSize: C.smallPx + 'px', color: done ? CR : DIM, stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(1, 0.5));
        if (k === 'allCoins') coinsFrom = { x: val.x - val.width / 2, y: fresh ? y - 5 : y };
        const star = add(this.add.image(starX, y, done ? 'star_earned' : 'star_off').setScale(E.starScale));
        if (done && live) { // the earned stars land one after the other
          star.setVisible(false);
          this.time.delayedCall(ease + starsDone * E.starGapMs, () => { star.setVisible(true); sfx('coin'); this.tweens.add({ targets: star, scale: { from: E.starScale * 2, to: E.starScale }, duration: 260, ease: 'Back.easeOut' }); });
        }
        if (done) starsDone++;
        if (fresh) this.newTags.push(add(this.add.text(starX - 16, y + 6, 'New', { ...FONT, fontSize: C.smallPx + 'px', color: hex(P.orange), stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(1, 0.5)));
        y += E.rowGap;
      });
      add(this.add.rectangle(mid, y - 8, E.w - 2 * P0, 1, 0x9a6ad8));
      y += 8;
    }
    // the score and the saved coins, both counting up
    const count = (from, to, delay, show, end) => {
      if (!live || from === to) { show(to); return null; }
      show(from);
      return this.tweens.addCounter({ from, to, delay, duration: E.countMs, onUpdate: tw => show(Math.round(tw.getValue())), onComplete: () => { show(to); if (end) end(); } });
    };
    t(left, y, 'Score', 10, CR, 0);
    const scoreText = t(right, y, '', 10, CR, 1);
    count(0, this.score, ease, v => scoreText.setText(String(v)));
    y += 22;
    t(left, y, 'Bank', 10, CR, 0);
    const small = (color) => add(this.add.text(right, y, '', { ...FONT, fontSize: C.smallPx + 'px', color, stroke: hex(P.shadow), strokeThickness: 0}).setOrigin(1, 0.5));
    const gainText = small(hex(P.orange)), totalText = small(CR); // the coin numbers are small, like the coin beside them
    const coin = this.textures.exists('sp_coin') ? add(this.add.image(right, y, 'sp_coin', 0).setScale(0.6)) : null;
    const showTotal = v => { // from the right: +gained, the total, the coin picture
      gainText.setText(this.coinsBanked ? '+' + this.coinsBanked : '');
      totalText.setText(String(v)).setX(right - (gainText.text ? gainText.width + 8 : 0));
      if (coin) coin.setX(totalText.x - totalText.width - 8);
    };
    const bank = loadBank() + (this.testRun ? this.coinsBanked : 0), gained = this.coinsBanked, countDelay = ease + starsDone * E.starGapMs;
    const counting = count(bank - gained, bank, countDelay, showTotal, () => sfx('coin'));
    const flying = [];
    if (live && coin) for (let n = 0; n < Math.min(E.coinsFly, gained); n++) { // coins fly into the total
      const f = add(this.add.image(coinsFrom ? coinsFrom.x + (n % 3) * 6 : mid - 20 + (n % 3) * 20, coinsFrom ? coinsFrom.y + (n % 2) * 4 : y + 28, 'sp_coin', 0).setScale(0.6).setVisible(false)); // from the Coins row
      flying.push(f);
      this.tweens.add({ targets: f, x: coin.x, y, delay: countDelay + n * 70, duration: 520, ease: 'Quad.easeIn', onStart: () => f.setVisible(true), onComplete: () => f.setVisible(false) });
    }
    // a run that stops counting while the box is open (a test cheat): drop the animation and show the final numbers
    this.bankDraw = () => { if (counting) counting.remove(); flying.forEach(f => { this.tweens.killTweensOf(f); f.setVisible(false); }); showTotal(loadBank()); };
    // the buttons
    const by = y + 38, art = this.textures.exists('ui_med-button');
    const pairX = mid - (E.againW + E.btnSpace + E.btnW) / 2; // the two picture buttons, centred together
    this.endBtns = [['restart', pairX + E.againW / 2, E.againW, () => this.scene.restart(this.startData)], ['menu', pairX + E.againW + E.btnSpace + E.btnW / 2, E.btnW, () => this.scene.start('Menu')]].map(([id, x, w, action]) => { // Restart is the main button: wider
      if (art) add(iconScroll(this, buttonKey(this), x, by, w));
      else add(this.add.rectangle(x, by, w, ICON_H, 0x3b1478));
      add(drawIcon(this.add.graphics(), id, x, by, art ? BTN_INK : CR));
      return { x, y: by, w: w + E.btnSpace, h: ICON_H + 4, action };
    });
    const box = this.add.container(0, 0, parts).setDepth(61);
    if (live) {
      veil.setAlpha(0); box.setAlpha(0);
      this.tweens.add({ targets: veil, alpha: 0.55, duration: ease });
      this.tweens.add({ targets: box, alpha: 1, duration: ease, ease: 'Quad.easeOut' });
    }
    popIn(this, box, W / 2, H / 2, ease + 240); // it pops in while it fades in
  }
}
