// The scrolling ground, trees and lanterns. Methods of PlayScene (added to it in PlayScene.js), so `this` is the scene.
import { CONFIG as C, hex } from '../../config.js';
import { findSprites } from '../../forestArt.js';
import { ROCKS } from '../../rocks.js';
import { ANIM_FRAMES, W, H, TAU } from './shared.js';

export class BackgroundPart {
  // ---------- setup ----------
  makeBackground() {
    const B = C.background;
    const bg = this.bg;
    if (bg !== 'sky') { this.makeForest(bg === 'swamp' ? 'swamp' : 'forest'); return; }
    const sky = this.add.graphics().setDepth(-10);
    const steps = 32;
    for (let i = 0; i < steps; i++) {
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(B.skyTop), Phaser.Display.Color.IntegerToColor(B.skyBottom), steps, i);
      sky.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      sky.fillRect(0, (H / steps) * i, W, H / steps + 1);
    }
    const layer = (key, count, scale, alpha, speed, depth) => {
      const items = [];
      for (let i = 0; i < count; i++) {
        const s = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), key)
          .setScale(scale).setAlpha(alpha).setDepth(depth);
        items.push(s);
      }
      return { items, speed };
    };
    this.layers = [
      layer('cloudFar', B.farCount, 4, 0.35, B.farScroll, -9),
      layer('cloudNear', B.nearCount, 6, 0.6, B.nearScroll, -8)
    ];
  }

  // Lighter grass blobs for the forest floor: random roundish shapes with a grainy edge, drawn once as small pixel textures
  // (one texel = F.blobCell game px). Several variants, each a wobbly oval; the edge cells are dropped at random so it looks like grass, not a stamp.
  makeBlobTextures() {
    const F = this.bgF;
    for (let v = 0; v < F.blobVariants; v++) {
      const key = 'blob-' + v;
      if (this.textures.exists(key)) continue;
      const wTex = Phaser.Math.Between(F.blobSize[0], F.blobSize[1]), hTex = Math.round(wTex * Phaser.Math.FloatBetween(0.55, 1.0));
      const cv = this.textures.createCanvas(key, wTex, hTex), ctx = cv.getContext('2d');
      const p1 = Math.random() * TAU, p2 = Math.random() * TAU, p3 = Math.random() * TAU;
      const col = '#' + F.blobColor.toString(16).padStart(6, '0'), col2 = '#' + F.blobColor2.toString(16).padStart(6, '0');
      for (let y = 0; y < hTex; y++) for (let x = 0; x < wTex; x++) {
        const dx = (x + 0.5 - wTex / 2) / (wTex / 2), dy = (y + 0.5 - hTex / 2) / (hTex / 2);
        const a = Math.atan2(dy, dx), r = Math.hypot(dx, dy);
        const edge = 0.72 + 0.14 * Math.sin(2 * a + p1) + 0.1 * Math.sin(3 * a + p2) + 0.06 * Math.sin(5 * a + p3); // wobbly outline
        if (r > edge) continue;
        if (r > edge - 0.16 && Math.random() < (r - (edge - 0.16)) / 0.16 * 0.8) continue; // grainy edge
        ctx.fillStyle = (r < edge * 0.55 && Math.random() < 0.12) ? col2 : col; // a few lighter specks inside
        ctx.fillRect(x, y, 1, 1);
      }
      cv.refresh();
    }
  }

  // Forest seen from above: a plain green floor with props (patches, bushes, stumps, trees) that scroll down and are reused.
  // theme = 'forest' or 'swamp': the numbers come from config.background[theme]. The swamp has F.files (its own pictures, some animated).
  makeForest(theme) {
    const F = C.background[theme];
    this.bgF = F;
    this.add.rectangle(0, 0, W, H, F.groundColor).setOrigin(0, 0).setDepth(-10);
    // The kit hands out pictures: kit.tree() / bush() / small() / rock() / bigRock() each return {key, frame, sway (forest tree), n (frames of an animation)}.
    let kit;
    const pick = a => a[Math.floor(Math.random() * a.length)];
    if (F.files) kit = this.makeSwampKit(F, pick);
    else kit = this.makeForestKit(F, pick);
    this.makeBlobTextures();
    const range = r => r[0] + Math.random() * (r[1] - r[0]);
    // scaleRange (swamp props) = multiplier of the picture size; else the picture is scaled to this width on screen
    const sized = (s, wRange, scaleRange) => s.setScale(scaleRange ? range(scaleRange) : range(wRange) / s.width);
    // Gives the sprite a picture of the kit (and tells the scroll code whether it sways / animates).
    const use = (s, e) => {
      s.setTexture(e.key, e.frame); s.treeName = e.sway || null; s.animN = e.n || 0;
      if (s.swayPh === undefined) s.swayPh = Math.random() * 8;
    };
    this.rockKit = kit; // the cats sit on the same rocks as the background
    this.makeBackgroundLayers(F, kit, use, sized, range, pick);
  }

  // Forest pictures: cut the sheet once, build the tree sway atlas, return the kit.
  makeForestKit(F, pick) {
    const tex = this.textures.get('forestPlants');
    if (!tex.has('tree-0-0')) {
      const img = tex.getSourceImage();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, cv.width, cv.height).data;
      const add = (name, b) => tex.add(name, 0, b.x, b.y, b.w, b.h);
      findSprites(d, cv.width, cv.height, 0, 690).forEach((row, r) => row.forEach((b, i) => add('tree-' + r + '-' + i, b)));
      findSprites(d, cv.width, cv.height, 690, cv.width).forEach((row, k) => row.forEach((b, i) => add((k % 2 === 0 ? 'bush-' : 'small-') + (k >> 1) + '-' + i, b)));
    }
    const rows = F.treeRows, wts = F.treeRowWeights, wsum = wts.reduce((a, b) => a + b, 0);
    const pickRow = () => { let n = Math.random() * wsum; for (let i = 0; i < rows.length; i++) { n -= wts[i]; if (n < 0) return rows[i]; } return rows[0]; };
    const frames = (key, prefix) => this.textures.get(key).getFrameNames().filter(n => n.startsWith(prefix));
    const treeNames = frames('forestPlants', 'tree-'), bushNames = frames('forestPlants', 'bush-'), smallNames = frames('forestPlants', 'small-');
    // Tree sway: every tree picture has 3 versions (leaning left, straight, leaning right) made by shifting whole pixel rows (top the most).
    // The trees step between them a few times a second, each with its own timing, so the sway stays pixel-sharp (no smooth rotation).
    this.makeTreeSwayAtlas(treeNames.filter(n => rows.includes(+n.split('-')[1])));
    const rockTex = this.textures.get('forestRocks');
    if (!rockTex.has('big-0')) {
      ROCKS.big.forEach((r, i) => rockTex.add('big-' + i, 0, r[0], r[1], r[2], r[3]));
      ROCKS.small.forEach((r, i) => rockTex.add('small-' + i, 0, r[0], r[1], r[2], r[3]));
    }
    // Entries are made once here, so picking one later allocates nothing. By colour row: {0: [...], 2: [...], 4: [...]}.
    const byRow = (names, mk) => { const o = {}; rows.forEach(r => { o[r] = names.filter(n => +n.split('-')[1] === r).map(mk); }); return o; };
    const treeE = byRow(treeNames, n => ({ key: 'treeSway', frame: n + '|1', sway: n }));
    const bushE = byRow(bushNames, n => ({ key: 'forestPlants', frame: n })), smallE = byRow(smallNames, n => ({ key: 'forestPlants', frame: n }));
    const rockE = ROCKS.small.map((r, i) => ({ key: 'forestRocks', frame: 'small-' + i })), bigE = ROCKS.big.map((r, i) => ({ key: 'forestRocks', frame: 'big-' + i }));
    return { tree: () => pick(treeE[pickRow()]), bush: () => pick(bushE[pickRow()]), small: () => pick(smallE[pickRow()]), rock: () => pick(rockE), bigRock: () => pick(bigE) };
  }

  // Swamp pictures: every file of config.background.swamp.files is a texture 'sw-<name>'. A name ending in _anim is a strip of
  // animFrames pictures side by side: cut it into frames a0, a1, ... (the strip is as high as one picture).
  makeSwampKit(F, pick) {
    const made = {};
    const ent = n => {
      if (made[n]) return made[n];
      const key = 'sw-' + n, tex = this.textures.get(key);
      if (!n.endsWith('_anim')) return (made[n] = { key, frame: '__BASE', n: 0 });
      const img = tex.getSourceImage(), fw = img.width / F.animFrames;
      if (!tex.has('a0')) for (let i = 0; i < F.animFrames; i++) tex.add('a' + i, 0, i * fw, 0, fw, img.height);
      return (made[n] = { key, frame: 'a0', n: F.animFrames });
    };
    const list = names => names.map(ent);
    const treeE = list(F.files.trees), bushE = list(F.files.bushes), smallE = list(F.files.smalls), rockE = list(F.files.rocks), bigE = list(F.files.bigRocks);
    return { tree: () => pick(treeE), bush: () => pick(bushE), small: () => pick(smallE), rock: () => pick(rockE), bigRock: () => pick(bigE) };
  }

  // The scrolling background itself (floor, pools, edge walls, path props, rocks, light), the same for every theme.
  makeBackgroundLayers(F, kit, use, sized, range, pick) {
    // EDGE WALLS: tree tops on the left (side -1) and right (side +1). The tree centre is off screen, only the canopy reaches in.
    const edgeItems = [];
    const placeEdge = (s, first, i) => {
      use(s, kit.tree());
      sized(s, F.edgeWidth);
      const inset = range(F.edgeInset);
      s.x = s.side < 0 ? inset - s.displayWidth / 2 : W - inset + s.displayWidth / 2;
      s.setFlipX(Math.random() < 0.5);
      if (first) { s.y = H + 60 - i * (F.edgeStepY[0] + F.edgeStepY[1]) / 2 + Phaser.Math.Between(-6, 6); return; }
      let top = Infinity; // the highest tree top of this side: the new one goes above it (and fully above the screen)
      for (const o of edgeItems) if (o !== s && o.side === s.side && o.y < top) top = o.y;
      s.y = Math.min(top - range(F.edgeStepY), -s.displayHeight / 2);
    };
    for (const side of [-1, 1]) for (let i = 0; i < F.edgeCount; i++) {
      const e0 = kit.tree();
      const s = this.add.image(0, 0, e0.key, e0.frame).setDepth(-8);
      s.side = side;
      placeEdge(s, true, i);
      this.addTreeShadow(s);
      edgeItems.push(s);
    }

    // MIDDLE PATH: a few single props that come back from above after a random gap.
    // One function places every single prop of the path (rocks, trees, bushes, stumps, firs) so that they do not sit on top of
    // each other (only a bush under a tree now and then, F.bushUnderTreeChance) and so that neighbours zigzag left and right
    // (diagonal look, F.zigzag = chance that the next prop goes to the other side of the path than the last one).
    const placed = [];
    let lastSide = 1;
    const isRock = o => o.kind === 'rock' || o.kind === 'bigrock';
    const placeFree = (s, first, gap) => {
      const under = Math.random() < F.bushUnderTreeChance;
      const clash = (x, y) => placed.some(o => {
        if (o === s) return false;
        if (under && ((s.kind === 'bush' && o.kind === 'tree') || (s.kind === 'tree' && o.kind === 'bush'))) return false;
        if (isRock(s) && isRock(o) && Math.hypot(o.x - x, o.y - y) < Math.max(s.kind === 'bigrock' ? F.bigRockMinDist : F.rockMinDist, o.kind === 'bigrock' ? F.bigRockMinDist : F.rockMinDist)) return true;
        return Math.abs(o.x - x) < (s.displayWidth + o.displayWidth) / 2 + F.propGap && Math.abs(o.y - y) < (s.displayHeight + o.displayHeight) / 2 + F.propGap;
      });
      const x0 = F.midMargin + s.displayWidth / 2, x1 = W - F.midMargin - s.displayWidth / 2;
      let x = 0, y = 0, side = 1;
      for (let t = 0; t < 30; t++) {
        side = Math.random() < F.zigzag ? -lastSide : (Math.random() < 0.5 ? -1 : 1);
        // left third / right third, the middle is left free. Big trees keep their whole picture out of the centre lane (F.treeLaneHalf).
        if (s.kind === 'tree') { // the tree's centre is at least treeLaneHalf from the middle line and at least treeEdge from the screen edge
          x = side < 0 ? Phaser.Math.Between(F.treeEdge, W / 2 - F.treeLaneHalf) : Phaser.Math.Between(W / 2 + F.treeLaneHalf, W - F.treeEdge);
        } else if (isRock(s)) { // rocks too stay to the sides: centre at least rockLaneHalf from the middle line (they may sit under the canopy edge)
          x = side < 0 ? Phaser.Math.Between(F.rockEdge, W / 2 - F.rockLaneHalf) : Phaser.Math.Between(W / 2 + F.rockLaneHalf, W - F.rockEdge);
        } else {
          x = side < 0 ? Phaser.Math.Between(x0, Math.max(x0, W * 0.44)) : Phaser.Math.Between(Math.min(x1, W * 0.56), x1);
        }
        y = first ? Phaser.Math.Between(-20, H) : -s.displayHeight / 2 - Math.random() * gap;
        if (!clash(x, y)) break;
        if (t === 29) y -= 200; // no free spot found: wait a bit longer above the screen
      }
      lastSide = side; s.x = x; s.y = y;
    };
    const placeMid = (s, first) => placeFree(s, first, F.midGapY);
    const mid = (count, next, wRange, scaleRange, depth, kind) => { // next() = the kit function that gives a picture
      const items = [];
      const choose = s => { use(s, next()); sized(s, wRange, scaleRange); s.setFlipX(Math.random() < 0.5); };
      for (let i = 0; i < count; i++) {
        const e0 = next();
        const s = this.add.image(0, 0, e0.key, e0.frame).setDepth(depth);
        s.kind = kind; placed.push(s);
        choose(s); placeMid(s, true);
        if (kind === 'tree') this.addTreeShadow(s);
        items.push(s);
      }
      return { items, speed: F.scroll, respawn: s => { choose(s); placeMid(s, false); }, depth };
    };
    const patch = () => 'blob-' + Math.floor(Math.random() * F.blobVariants);
    const patches = [];
    for (let i = 0; i < F.patchCount; i++) {
      const s = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(0, H), patch()).setScale(F.blobCell).setDepth(-9.5);
      patches.push(s);
    }
    // ROCKS on the path floor: a few small ones, kept apart from each other, and a big one only now and then (cats will sit on the big ones).
    const rocks = [];
    const chooseRock = s => {
      use(s, s.big ? kit.bigRock() : kit.rock());
      s.setScale(s.big ? F.bigRockScale : range(F.rockScale)).setFlipX(Math.random() < 0.5);
    };
    const placeRock = (s, first) => placeFree(s, first, s.big ? F.bigRockGapY : F.rockGapY);
    const addRocks = (count, big) => {
      for (let i = 0; i < count; i++) {
        const e0 = big ? kit.bigRock() : kit.rock();
        const s = this.add.image(0, 0, e0.key, e0.frame).setDepth(big ? -9.1 : -9.2);
        s.big = big; s.kind = big ? 'bigrock' : 'rock'; chooseRock(s);
        rocks.push(s); placed.push(s);
        if (big) placeFree(s, false, F.bigRockGapY * 0.5); // the first big rock comes soon, later ones are rarer
        else placeRock(s, true);
      }
    };
    addRocks(F.rockCount, false);
    addRocks(F.bigRockCount, true);
    this.layers = [
      { items: rocks, speed: F.scroll, respawn: s => { chooseRock(s); placeRock(s, false); } },
      { items: patches, speed: F.scroll, respawn: s => { s.setTexture(patch()).setFlipX(Math.random() < 0.5); s.x = Phaser.Math.Between(0, W); s.y = -s.displayHeight / 2 - Math.random() * 140; } },
      mid(F.midSmallCount, kit.small, F.midSmallWidth, F.midSmallScale, -9, "small"),
      mid(F.midBushCount, kit.bush, F.midBushWidth, F.midBushScale, -8.5, "bush"),
      mid(F.midTreeCount, kit.tree, F.midTreeWidth, null, -7.5, "tree"),
      { items: edgeItems, speed: F.scroll, respawn: s => placeEdge(s, false), depth: -8, depthK: 0.0003 } // depthK: lower on screen = drawn in front
    ];

    // LIGHT: soft cloud shadows drifting over the floor (they scroll faster than the floor, like clouds high above) and a few
    // pale light shafts that fade in and out. All below the witch, enemies and shots, so nothing gameplay is ever darkened or hidden.
    const Lt = F.light;
    this.shafts = [];
    if (Lt.on) {
      this.makeLightTextures();
      const leaf = () => 'cloud-' + Math.floor(Math.random() * Lt.shadowVariants);
      const placeShadow = (s, first) => { s.x = Phaser.Math.Between(0, W); s.y = first ? Phaser.Math.Between(0, H) : -s.displayHeight / 2 - Math.random() * Lt.shadowGapY; };
      const shadows = [];
      for (let i = 0; i < Lt.shadowCount; i++) {
        const s = this.add.image(0, 0, leaf()).setScale(Lt.shadowCell).setAlpha(Lt.shadowAlpha).setDepth(Lt.depth);
        placeShadow(s, true); shadows.push(s);
      }
      this.layers.push({ items: shadows, speed: F.scroll * Lt.shadowSpeedMul, dx: Lt.shadowDrift, respawn: s => { s.setTexture(leaf()).setFlip(Math.random() < 0.5, Math.random() < 0.5); placeShadow(s, false); } });
      for (let i = 0; i < Lt.shaftCount; i++) {
        const s = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(60, H - 60), 'shaft').setScale(Lt.shaftScale[0], Lt.shaftScale[1])
          .setRotation(Phaser.Math.DegToRad(Lt.shaftAngleDeg)).setAlpha(0).setDepth(Lt.depth + 0.1);
        s.phase = Math.random() * TAU; s.rate = Lt.shaftPulse * (0.7 + Math.random() * 0.6);
        this.shafts.push(s);
      }
    }
  }

  // Textures for the light effects, drawn once in code. Cloud shadow = overlapping big soft discs (one texel = shadowCell game px).
  // Shaft = a narrow soft-edged pale stripe that fades out at both ends.
  makeLightTextures() {
    const Lt = this.bgF.light;
    for (let v = 0; v < Lt.shadowVariants; v++) {
      const key = 'cloud-' + v;
      if (this.textures.exists(key)) continue;
      // A cloud shadow: 4-6 overlapping big discs with soft edges (alpha falls off towards the rim), drawn in a few strength steps.
      const n = Lt.shadowSize, cv = this.textures.createCanvas(key, n, n), ctx = cv.getContext('2d');
      const discs = [];
      const cnt = Phaser.Math.Between(4, 6);
      for (let i = 0; i < cnt; i++) discs.push({ x: n * (0.3 + Math.random() * 0.4), y: n * (0.3 + Math.random() * 0.4), r: n * (0.16 + Math.random() * 0.14) });
      const rgb = [(Lt.shadowColor >> 16) & 255, (Lt.shadowColor >> 8) & 255, Lt.shadowColor & 255].join(',');
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let a = 0;
        for (const c of discs) a = Math.max(a, 1 - Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) / c.r); // 1 in the middle of a disc, 0 at its rim
        if (a <= 0) continue;
        a = Math.min(1, a * 2.2); // a wide even middle, a soft edge
        ctx.fillStyle = 'rgba(' + rgb + ',' + (Math.round(a * 5) / 5).toFixed(2) + ')'; // 5 steps: a gentle pixel-art banding
        ctx.fillRect(x, y, 1, 1);
      }
      cv.refresh();
    }
    if (!this.textures.exists('shaft')) {
      const w = 16, h = 128, cv = this.textures.createCanvas('shaft', w, h), ctx = cv.getContext('2d');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const a = (1 - Math.abs(x + 0.5 - w / 2) / (w / 2)) * Math.sin(Math.PI * (y + 0.5) / h); // soft in x and at both ends in y
        ctx.fillStyle = 'rgba(255,244,200,' + Math.max(0, a).toFixed(3) + ')';
        ctx.fillRect(x, y, 1, 1);
      }
      cv.refresh();
    }
  }

  // One atlas with 3 versions of every tree picture we use: leaning left (-), straight, leaning right (+). Row y of the picture is shifted
  // sideways by a whole number of pixels: px x ((1 - y/height) ^ curve), so the top moves most and the foot stays put. Made once.
  makeTreeSwayAtlas(names) {
    const S = this.bgF.sway;
    if (this.textures.exists('treeSway')) return;
    const src = this.textures.get('forestPlants'), img = src.getSourceImage();
    const fr = names.map(n => { const f = src.get(n); return { n, x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight }; });
    const pad = S.px, cw = Math.max(...fr.map(f => f.w)) + 2 * pad, ch = Math.max(...fr.map(f => f.h)) + 2;
    const per = Math.floor(2048 / cw), rowsN = Math.ceil(fr.length * 3 / per);
    const cv = this.textures.createCanvas('treeSway', per * cw, rowsN * ch), ctx = cv.getContext('2d');
    const cuts = [];
    let k = 0;
    fr.forEach(f => [-1, 0, 1].forEach((dir, v) => {
      const ox = (k % per) * cw, oy = Math.floor(k / per) * ch; k++;
      for (let y = 0; y < f.h; y++) {
        const shift = Math.round(dir * S.px * Math.pow(1 - y / f.h, S.curve));
        ctx.drawImage(img, f.x, f.y + y, f.w, 1, ox + pad + shift, oy + y, f.w, 1);
      }
      cuts.push([f.n + '|' + v, ox, oy, f.w + 2 * pad, f.h]);
    }));
    cv.refresh();
    cuts.forEach(c => cv.add(c[0], 0, c[1], c[2], c[3], c[4]));
  }

  // The tree steps through left - straight - right - straight - left ...; every tree has its own start (swayPh).
  swayTree(s) {
    const S = this.bgF.sway;
    if (s.animN) { // animated strip: all frames in a loop, each sprite with its own start
      const f = ANIM_FRAMES[Math.floor(this.time.now / 1000 * this.bgF.animFps + s.swayPh) % s.animN];
      if (s.frame.name !== f) s.setFrame(f);
      return;
    }
    if (!S.on) return;
    const name = s.treeName + '|' + [1, 2, 1, 0][Math.floor(this.time.now / 1000 * S.fps + s.swayPh) & 3];
    if (s.frame.name !== name) s.setFrame(name);
  }

  // Tree shadows: the tree's own picture, filled dark, flattened and tipped over from its base so it lies up and to the side (the sun is
  // low in the lower left). It follows the tree, so it moves down with the scroll. Below the trees, above the floor.
  addTreeShadow(tree) {
    const TS = this.bgF.treeShadow;
    if (!TS.on) return;
    tree.shadow = this.add.image(0, 0, tree.texture.key, tree.frame.name).setOrigin(0.5, 1).setTintFill(TS.color).setAlpha(TS.alpha).setDepth(TS.depth);
    this.syncTreeShadow(tree);
  }

  syncTreeShadow(tree) {
    const TS = this.bgF.treeShadow, sh = tree.shadow;
    if (!sh) return;
    if (sh.texture !== tree.texture) sh.setTexture(tree.texture.key, tree.frame.name);
    else if (sh.frame.name !== tree.frame.name) sh.setFrame(tree.frame.name);
    sh.setFlipX(tree.flipX).setScale(tree.scaleX, tree.scaleY * TS.lenMul).setRotation(Phaser.Math.DegToRad(TS.angleDeg))
      .setPosition(tree.x, tree.y + tree.displayHeight / 2); // pivot = the bottom centre of the tree picture
  }

  // Light shafts fade in and out slowly and drift sideways.
  updateShafts(dt) {
    const Lt = this.bgF.light;
    for (const s of this.shafts) {
      s.phase += dt * s.rate;
      s.setAlpha(Lt.shaftAlpha[0] + (Math.sin(s.phase) + 1) / 2 * (Lt.shaftAlpha[1] - Lt.shaftAlpha[0]));
      s.x += Lt.shaftDrift * dt;
      if (s.x > W + 40) s.x = -40;
    }
  }

  // Virtual stick art: a faint ring and a knob, above the game, below the end screen.
  // SWAMP LANTERNS: a few lanterns (all 5 pictures, mixed) stand beside the path and scroll with the ground. Each has a soft GREEN glow
  // (stepped rings, hard edges, flickers in steps) and 3 little bugs flying around it on whole pixels. Everything snaps to the pixel grid.
  makeLanterns() {
    this.lanterns = [];
    const LN = this.bg === 'swamp' ? C.background.swamp.lanterns : null;
    if (!LN || !LN.on) return;
    LN.files.forEach((f, i) => { if (!this.anims.exists('lan_' + i)) this.anims.create({ key: 'lan_' + i, frames: this.anims.generateFrameNumbers('lan_' + i, { start: 0, end: 7 }), frameRate: LN.fps, repeat: -1 }); });
    if (!this.textures.exists('lanternGlow')) { // rings of flat colour, one texel = glowCell game px (so the edges are chunky pixels, never smooth)
      const G = LN.glow, n = G.rings[G.rings.length - 1].r * 2 + 1, cv = this.textures.createCanvas('lanternGlow', n, n), ctx = cv.getContext('2d');
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const d = Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2), ring = G.rings.find(r => d <= r.r);
        if (!ring) continue;
        ctx.fillStyle = hex(ring.color); ctx.globalAlpha = ring.alpha; ctx.fillRect(x, y, 1, 1);
      }
      cv.refresh();
    }
    if (!this.textures.exists('bugDot')) { const bc = this.textures.createCanvas('bugDot', 1, 1); bc.getContext('2d').fillStyle = hex(LN.bugColor); bc.getContext('2d').fillRect(0, 0, 1, 1); bc.refresh(); } // a coloured dot made once (no tint, so it is coloured in CANVAS too)
    for (let i = 0; i < LN.count; i++) {
      const L = { spr: this.add.sprite(0, 0, 'lan_0', 0).setDepth(LN.depth), glow: this.add.image(0, 0, 'lanternGlow').setScale(LN.glow.cell).setBlendMode(Phaser.BlendModes.ADD).setDepth(LN.depth - 0.05), bugs: [], ph: Math.random() * 10, side: i % 2 ? 1 : -1 };
      for (let b = 0; b < LN.bugs; b++) L.bugs.push({ s: this.add.image(0, 0, 'bugDot').setScale(LN.bugSize).setDepth(LN.depth + 0.1), r: 4 + Math.random() * 5, w: (0.8 + Math.random() * 1.2) * (Math.random() < 0.5 ? -1 : 1), p: Math.random() * TAU, k: 1 + Math.random() * 0.8 });
      this.lanterns.push(L);
      this.placeLantern(L, true, i);
    }
  }

  placeLantern(L, first, i = 0) {
    const LN = C.background.swamp.lanterns, k = Phaser.Math.Between(0, LN.files.length - 1), f = LN.files[k];
    L.f = f; L.spr.setTexture('lan_' + k, 0).play('lan_' + k); L.spr.anims.setCurrentFrame(L.spr.anims.currentAnim.frames[Phaser.Math.Between(0, 7)]);
    L.spr.setScale(LN.scale).setFlipX(Math.random() < 0.5);
    L.side = -L.side;
    const lane = LN.laneX[L.side < 0 ? 0 : 1];
    L.fx = Phaser.Math.Between(lane[0], lane[1]);
    L.fy = first ? H * (0.15 + 0.35 * i) + Phaser.Math.Between(-20, 20) : -f.h * LN.scale - Phaser.Math.Between(LN.gapY[0], LN.gapY[1]);
  }

  updateLanterns(dt, time) {
    const LN = C.background.swamp.lanterns, G = LN.glow;
    const step = Math.floor(time / 1000 * LN.stepFps); // everything that wiggles changes in steps, like pixel art frames
    for (const L of this.lanterns) {
      L.fy += this.bgF.scroll * this.cloudMul * dt; // the exact position is kept here: the sprite only gets the rounded one (writing it back made the lantern drift against the ground)
      if (L.fy > H + L.f.h * LN.scale) this.placeLantern(L, false);
      const x = Math.round(L.fx), y = Math.round(L.fy), gy = Math.round(y + L.f.glowDy * LN.scale), gx = Math.round(x + L.f.glowDx * LN.scale * (L.spr.flipX ? -1 : 1));
      L.spr.setPosition(x, y);
      L.glow.setPosition(gx, gy).setAlpha(G.flicker[(step + Math.floor(L.ph)) % G.flicker.length]);
      for (const b of L.bugs) {
        const a = b.p + step * b.w * LN.bugSpeed;
        b.s.setPosition(Math.round(gx + Math.cos(a) * b.r), Math.round(gy + Math.sin(a * b.k) * b.r * 0.7)).setAlpha(((step + Math.floor(b.p * 3)) % 5 === 0) ? 0.35 : 1);
      }
    }
  }

  scrollBackground(dt) {
    const F = C.feel; // clouds rush by faster when the witch flies up
    const want = 1 + F.cloudBoost * Phaser.Math.Clamp(-this.vy / C.ship.bankSpeed, 0, 1);
    this.cloudMul += (want - this.cloudMul) * (1 - Math.exp(-F.cloudEase * dt));
    for (const L of this.layers) for (const s of L.items) {
      s.y += L.speed * this.cloudMul * dt;
      if (L.dx) { s.x += L.dx * dt; if (s.x > W + 40) s.x = -40; } // slow sideways drift (leaf shadows)
      if (L.depthK) s.setDepth(L.depth + s.y * L.depthK);
      if (L.respawn) { if (s.y - s.displayHeight / 2 > H) L.respawn(s); } // forest: reuse the picture at the top
      if (s.treeName || s.animN) this.swayTree(s);
      if (s.shadow) this.syncTreeShadow(s);
      else if (s.y > H + 40) { s.y = -40; s.x = Phaser.Math.Between(0, W); }
    }
    if (this.shafts && this.shafts.length) this.updateShafts(dt);
  }
}
