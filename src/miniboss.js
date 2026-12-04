// The slime mini-boss (Swamp): the slimes of a wave marked `mini` (a cross of five) take turns throwing ONE blob each, and no
// more than CONFIG.miniGoo.max of their puddles are on screen. One is always aimed low and one down the middle, so she has a
// lane to weave through; the others land beside the cross. The one killed at CONFIG.miniGoo.heartAt drops a heart (PlayScene).
import { CONFIG as C } from './config.js';

export class MiniBoss {
  constructor(scene) { this.s = scene; this.t = null; this.turn = 0; this.lowSide = 0; this.highSide = 0; this.kills = 0; this.ready = []; }

  // dt = seconds
  update(dt) {
    const M = C.miniGoo, s = this.s, ready = this.ready;
    ready.length = 0;
    for (const e of s.enemies.children.entries) if (e.active && e.mini && e.onScreen && e.y < M.throwY) ready.push(e);
    if (!ready.length) return;
    if (this.t === null) this.t = M.firstS;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = M.everyS * C.difficulty.shotDelay;
    let mine = 0, low = false, mid = false;
    for (const o of s.goo.list) if (o.mini) { mine++; if (o.low) low = true; if (o.mid) mid = true; }
    if (mine >= M.max) return;
    const e = ready[this.turn++ % ready.length], w = C.game.width;
    let tx, ty;
    const aim = !low ? 'low' : !mid ? 'mid' : 'side';
    if (aim === 'low') { tx = M.lowX[this.lowSide ^= 1]; ty = M.lowY - M.drift; } // drift: the ground carries the landing spot while the blob flies
    else if (aim === 'mid') { // under the cross, but well above the low one
      let bottom = 0;
      for (const r of ready) bottom = Math.max(bottom, r.y);
      tx = w / 2; ty = Math.min(bottom + M.midDy, M.lowY - M.midGap - M.drift);
    }
    else {
      const left = Math.abs(e.x - w / 2) < 1 ? (this.highSide ^= 1) === 1 : e.x > w / 2; // across to the other side; the middle ones take turns
      tx = left ? M.sideX : w - M.sideX; ty = Math.max(15, e.y + M.sideDy);
    }
    const o = s.goo.spit(e.x, e.y - 8, tx, ty, { upDown: true });
    if (!o) return; // no room for another puddle
    o.mini = true; o.low = aim === 'low'; o.mid = aim === 'mid';
    e.squash = 1;
  }
}
