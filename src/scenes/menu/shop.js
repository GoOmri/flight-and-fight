// The upgrade shop. Methods of MenuScene (added to it in MenuScene.js), so `this` is the scene.
import { addSlice } from '../../buttons.js';
import { sfx } from '../../sound.js';
import { CONFIG as C, hex } from '../../config.js';
import { FONT_TITLE, FONT_MONO, titleShadow } from '../../hud.js';
import { loadBank, loadLevel, nextPrice, buyUpgrade } from '../../bank.js';
import { W, H, R, M, P } from './shared.js';

export class ShopPart {
  // The shop (tap the cauldron): the coin total, one row per upgrade of CONFIG.shop.upgrades (name, level bar, price, BUY), CLOSE.
  // It is built when opened and thrown away when closed. While it is open only its own buttons take taps.
  openShop() {
    if (this.modal) return;
    const S = C.shop, B = S.panel, list = S.upgrades, h = B.headH + list.length * B.rowH + B.footH, y0 = Math.round((H - h) / 2), mid = B.x + B.w / 2;
    const objs = [], buttons = [], rows = [], cream = hex(P.cream), gold = hex(P.cream), ink = hex(M.settings.ink);
    const keep = (o, dz = 0) => { o.setDepth(B.depth + dz); objs.push(o); return o; }; // made from back to front
    const T = (x, y, s, color = cream, ox = 0.5) => keep(this.add.text(x, y, s, { ...FONT_MONO, color }).setFontSize(C.smallPx).setOrigin(ox, 0.5), 2);
    const veil = keep(this.add.graphics().fillStyle(0x000000, 0.55).fillRect(0, 0, W, H), -1);
    if (this.textures.exists('ui_panel-parchment')) keep(this.add.image(B.x, y0, this.parchment(B.w, h)).setOrigin(0, 0));
    else keep(this.add.graphics().fillStyle(0x3a1a72, 1).fillRoundedRect(B.x, y0, B.w, h, M.plateRadius));
    keep(titleShadow(this.add.text(B.x + 16, y0 + 44, 'Upgrades', { ...FONT_TITLE, fontSize: C.titleSize + 'px', color: hex(P.title) }).setOrigin(0, 0.5)), 2); // left, on the coin counter's line
    const total = T(0, y0 + 49, '', gold, 0).setFontSize(16); // the saved coins: a coin picture and the number, centred above the price buttons (text 1.5 px low: the font draws high)
    const totalCoin = this.textures.exists('sp_coin') ? keep(this.add.image(0, y0 + 47, 'sp_coin', 0).setScale(0.9), 2) : null;
    const mkBtn = (x, y, w, label, action) => { // the flat parchment button of the settings; off = faded
      const bt = { x: x - 4, y: y - 5, w: w + 8, h: 36, down: false, off: false, action };
      const img = keep(addSlice(this, x, y, 'ui_flat1', w, 26, 10, 10, 0, 0).setOrigin(0, 0), 1), text = T(x + w / 2, y + 12 + C.btnTextDy, label, ink);
      bt.text = text; bt.coin = null;
      bt.draw = () => {
        const sink = bt.down && !bt.off ? 1 : 0;
        img.setTint(sink ? 0xbbbbbb : 0xffffff).setAlpha(bt.off ? 0.4 : 1).setY(y + sink);
        text.setAlpha(bt.off ? 0.4 : 1).setY(y + 12 + C.btnTextDy + sink);
        if (bt.coin) bt.coin.setAlpha(bt.off ? 0.4 : 1).setY(y + 13 + sink);
      };
      buttons.push(bt);
      return bt;
    };
    const left = B.x + 16, right = B.x + B.w - 16;
    const refresh = () => {
      total.setText(String(loadBank()));
      const cw = totalCoin ? totalCoin.displayWidth + 3 : 0, from = right - B.buyW / 2 - (cw + total.width) / 2; // centre of the button column
      total.setX(from + cw);
      if (totalCoin) totalCoin.setX(from + totalCoin.displayWidth / 2);
      for (const r of rows) {
        const level = loadLevel(r.u.id), price = nextPrice(r.u.id);
        this.drawTube(r.tube, left, r.tubeY, level / r.u.prices.length);
        r.count.setText(level + '/' + r.u.prices.length);
        const coin = r.buy.coin, text = r.buy.text, mx = right - B.buyW / 2; // the middle of the scroll
        text.setText(price === null ? 'Max' : String(price)).setX(mx + (price === null || !coin ? 0 : 6));
        if (coin) coin.setVisible(price !== null).setX(text.x - text.width / 2 - 7);
        r.buy.off = price === null || loadBank() < price;
        r.buy.draw();
      }
      this.showBank();
    };
    list.forEach((u, i) => {
      const y = y0 + B.headH + i * B.rowH;
      T(left, y + 12, u.name, cream, 0);
      const row = { u, tubeY: y + 23, tube: keep(this.add.graphics(), 1) };
      row.count = T(left + B.tube.w, y + 12, '', gold, 1);
      row.buy = mkBtn(right - B.buyW, y + 8, B.buyW, '', () => {
        if (this.time.now - this.buyAt < S.buyGapMs || !buyUpgrade(u.id)) return; // a double tap buys once
        this.buyAt = this.time.now; sfx('coin'); refresh();
      });
      if (this.textures.exists('sp_coin')) row.buy.coin = keep(this.add.image(0, y + 21, 'sp_coin', 0).setScale(0.6), 2);
      rows.push(row);
    });
    let box = null;
    buttons.push(this.closeX(B.x + B.w, y0, keep, () => this.popOut(box, veil, mid, y0 + h / 2, () => {
      objs.forEach(o => o.destroy()); box.destroy(); this.boxObjs = null; this.modal = false; this.panelButtons = this.settingsButtons;
      this.showBank();
    })));
    refresh();
    box = this.add.container(0, 0, objs.filter(o => o !== veil)).setDepth(B.depth);
    this.popIn(box, veil, mid, y0 + h / 2);
    this.boxObjs = objs; this.modal = true; this.panelButtons = buttons;
  }

  // An upgrade level as a glass tube of glowing potion: filled = 0 (empty) to 1 (full). Plain rectangles, so it also works in canvas mode.
  drawTube(g, x, y, filled) {
    const U = C.shop.panel.tube, w = U.w, h = U.h, inX = x + 2, inY = y + 2, inW = w - 4, inH = h - 4;
    const R = (color, rx, ry, rw, rh, alpha = 1) => g.fillStyle(color, alpha).fillRect(rx, ry, rw, rh);
    const fw = Math.round(inW * filled);
    g.clear();
    if (fw) { R(U.liquid, x - 1, y - 2, fw + 6, h + 4, 0.18); R(U.liquid, x - 3, y, fw + 10, h, 0.12); } // soft glow around the filled part
    R(U.rim, x + 2, y, w - 4, h); R(U.rim, x, y + 2, w, h - 4); // the glass, corners cut
    R(U.empty, inX, inY, inW, inH);
    if (!fw) return;
    R(U.liquid, inX, inY, fw, inH);
    R(U.shine, inX, inY + 1, fw, 1);
    if (filled < 1) R(U.edge, inX + Math.max(0, fw - 2), inY, Math.min(2, fw), inH);
    for (const [bx, by] of [[7, 4], [22, 3], [36, 5], [51, 4], [67, 3], [82, 5], [96, 4]]) if (bx + 2 < fw) R(U.bubble, inX + bx, inY + by, 2, 2);
  }
}
