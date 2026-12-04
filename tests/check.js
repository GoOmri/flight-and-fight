// The automatic check: loads the real game in a frame, drives it frame by frame (much faster than real time) and reports errors.
// Open tests/check.html on the local preview server. It only checks that things run and finish, not how they look, sound or feel.
const FRAME_MS = 1000 / 60, SAVE_COPY = 'check_saved_progress';
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.[\d.]+|10\.[\d.]+)$/.test(location.hostname);
const frame = document.getElementById('game'), list = document.getElementById('list'), sum = document.getElementById('sum'), button = document.getElementById('go');
let win, clock, errors = [];

// index.html calls this before the game starts, so no early error is missed
window.__checkHook = w => {
  w.addEventListener('error', e => errors.push(e.message || 'file did not load: ' + ((e.target && (e.target.src || e.target.href)) || '?')), true);
  w.addEventListener('unhandledrejection', e => errors.push('promise: ' + (e.reason && e.reason.message || e.reason)));
  for (const k of ['error', 'warn']) {
    const real = w.console[k].bind(w.console);
    w.console[k] = (...a) => { errors.push('console ' + k + ': ' + a.map(String).join(' ')); real(...a); };
  }
};

// a pause that a hidden tab does not slow down (timers are slowed there)
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- saved progress ----------
function keepProgress() {
  if (localStorage.getItem(SAVE_COPY) !== null) return; // a copy from an interrupted run is the real one
  localStorage.setItem(SAVE_COPY, JSON.stringify({ ...localStorage }));
}
function restoreProgress() {
  const copy = localStorage.getItem(SAVE_COPY);
  if (copy === null) return;
  frame.src = 'about:blank';
  localStorage.clear();
  for (const [k, v] of Object.entries(JSON.parse(copy))) localStorage.setItem(k, v);
}
function cleanProgress() { // every part starts like a new player, sound off
  for (const k of Object.keys(localStorage)) if (k !== SAVE_COPY) localStorage.removeItem(k);
  localStorage.setItem('ff_vol_sound', '0');
  localStorage.setItem('ff_vol_music', '0');
}

// ---------- driving the game ----------
const scene = key => win.__game.scene.getScene(key);
const active = key => win.__game.scene.isActive(key);

async function run(frames, each, until) {
  for (let i = 0; i < frames; i++) {
    if (until && until()) return true;
    if (each) each();
    clock += FRAME_MS;
    win.__game.step(clock, FRAME_MS);
    if (errors.length > 20) throw new Error('too many errors, stopped');
    if (i % 60 === 59) await breathe();
  }
  return until ? until() : true;
}
async function must(what, until, seconds, each) {
  if (!await run(seconds * 60, each, until)) throw new Error(what + ' did not happen in ' + seconds + ' game seconds');
}
// loading pictures takes real time, so wait for the scene while stepping slowly
async function waitScene(key) {
  for (const from = Date.now(); Date.now() - from < 40000;) { // real seconds: the first load after a change can be slow
    await run(3);
    if (active(key) && scene(key).sys.settings.status === 5) { await run(30); return; } // 5 = running
    await sleep(30);
  }
  throw new Error(key + ' screen did not open');
}

async function loadGame(address = '') {
  frame.src = 'about:blank';
  await sleep(100);
  frame.src = '../index.html?check=' + Date.now() + (address ? '&' + address : '');
  for (let i = 0; i < 300 && !(frame.contentWindow.__game && frame.contentWindow.__game.isBooted); i++) await sleep(50);
  win = frame.contentWindow;
  if (!win.__game) throw new Error('the game did not start');
  win.__game.loop.sleep(); // only this page moves the game on
  win.__game.events.off('hidden'); // a hidden tab must not pause the run
  clock = win.performance.now();
  const start = win.Date.now();
  const t0 = clock;
  win.Date.now = () => Math.round(start + clock - t0); // the little animations (tweens) use this clock
  await waitScene(address ? 'Play' : 'Menu'); // test addresses skip the menu
}

async function startStage(theme) {
  scene('Menu').scene.start('Play', { theme });
  await waitScene('Play');
  win.__game.events.off('hidden');
  return scene('Play');
}

// the witch stays under the boss, or under the lowest enemy
function steer(p) {
  return () => {
    if (p.over || p.leaving) return;
    let x = null, low = -1e9;
    if (p.boss && !p.boss.done && p.boss.spr && p.boss.spr.visible) x = p.boss.x;
    else p.enemies.children.iterate(e => { if (e && e.active && e.y > low && e.y < p.ship.y) { low = e.y; x = e.x; } });
    if (x === null) return;
    p.ship.x += Math.max(-4, Math.min(4, x - p.ship.x));
    if (p.target) p.target.x = p.ship.x;
  };
}

// ---------- the parts of the check ----------
async function wholeStage(theme) {
  const p = await startStage(theme);
  p.god = true;
  await must('the end screen', () => p.over, 600, steer(p));
  if (!p.enemiesKilled) throw new Error('no enemy was shot down');
  if (p.boss && !p.boss.done) throw new Error('the stage ended but the boss was still there');
  await run(600); // stars, coins and score count up
  const note = p.enemiesKilled + ' of ' + p.enemiesSpawned + ' enemies shot' + (p.boss ? ' (boss included), boss beaten' : '');
  p.endBtns[0].action(); // play again
  await waitScene('Play');
  if (scene('Play').over) throw new Error('Play again did not start a new run');
  await run(300);
  return note;
}

// every box of the menu: stage box, shop (buy something), settings, credits. The last button of a box closes it.
async function menuBoxes() {
  const m = scene('Menu'), close = () => m.panelButtons[m.panelButtons.length - 1].action();
  win.localStorage.setItem('ff_coins', '5000');
  for (const theme of ['forest', 'swamp']) { m.openGoals(theme); await run(90); close(); await run(90); if (m.modal) throw new Error('the stage box did not close'); }
  m.openShop(); await run(90);
  m.panelButtons[0].action(); await run(30);
  if (win.localStorage.getItem('ff_coins') === '5000') throw new Error('buying in the shop took no coins');
  close(); await run(90);
  if (m.modal) throw new Error('the shop did not close');
  // damage has no level cap (rows: magnet, damage, fire speed): past level 10 it can still be bought, the others cannot
  win.localStorage.setItem('ff_upgrades', JSON.stringify({ magnet: 10, damage: 10, fire: 10 })); win.localStorage.setItem('ff_coins', '5000');
  m.openShop(); await run(90);
  for (const i of [0, 2]) { m.panelButtons[i].action(); await run(40); }
  if (win.localStorage.getItem('ff_coins') !== '5000') throw new Error('magnet or fire speed sold past level 10');
  m.panelButtons[1].action(); await run(40);
  m.panelButtons[1].action(); await run(40);
  const lv = JSON.parse(win.localStorage.getItem('ff_upgrades')).damage, left = Number(win.localStorage.getItem('ff_coins'));
  if (lv !== 12 || left !== 5000 - 700 - 770) throw new Error('damage past level 10: level ' + lv + ', coins left ' + left);
  close(); await run(90);
  m.openSettings(true); await run(90);
  m.openCredits(); await run(120); close(); await run(90);
  close(); await run(90);
  if (m.modal) throw new Error('the settings did not close');
  await run(300);
  return 'stage boxes, shop (a purchase, damage past level 10), settings, credits';
}

// the slime mini-boss: five in a cross, never more than 4 of their puddles, one aimed low, a heart from the 4th kill
async function miniBoss(p) {
  p.god = true;
  const aside = () => { p.ship.x = 8; if (p.target) p.target.x = 8; }; // she shoots by herself: keep her out from under them
  aside();
  const slimes = () => p.enemies.children.entries.filter(e => e.active && e.mini);
  await must('the five slimes', () => slimes().length === 5, 20, aside);
  let most = 0, low = false, mid = false;
  for (let i = 0; i < 40; i++) {
    await run(12, aside);
    const mine = p.goo.list.filter(o => o.mini);
    most = Math.max(most, mine.length); low = low || mine.some(o => o.low); mid = mid || mine.some(o => o.mid);
    const at = p.goo.list.map(o => o.mark ? [o.tx, o.ty] : [o.img.x, o.img.y]);
    if (at.some((a, i) => at.some((b, j) => j > i && Math.abs(a[0] - b[0]) < 56 && Math.abs(a[1] - b[1]) < 35))) throw new Error('two puddles overlap');
  }
  if (slimes().length !== 5) throw new Error('the mini-boss has ' + slimes().length + ' slimes, not 5');
  if (!most || most > 4) throw new Error('mini-boss puddles at once: ' + most);
  if (!low) throw new Error('the mini-boss threw nothing low');
  if (!mid) throw new Error('the mini-boss threw nothing in the middle');
  const hearts = () => p.heartUps.countActive();
  const list = slimes();
  for (let i = 0; i < 4; i++) { const before = hearts(); p.damageEnemy(list[i], 999, false); if (hearts() - before !== (i === 3 ? 1 : 0)) throw new Error('heart wrong at kill ' + (i + 1)); }
}

// the phone test links (src/testrun.js): each runs, and none may save anything
async function testLinks() {
  const saved = () => JSON.stringify(Object.entries({ ...localStorage }).filter(([k]) => k !== SAVE_COPY).sort());
  for (const address of ['test=group', 'test=heart', 'test=end', 'bg=swamp&test=boss', 'bg=swamp&test=puddles', 'bg=swamp&test=mini', 'bg=swamp&test=late']) {
    cleanProgress();
    await loadGame(address);
    const p = scene('Play'), before = saved();
    await run(address.endsWith('mini') ? 1 : 900, address === 'test=group' ? steer(p) : null); // the mini-boss slimes leave after a while
    if (address === 'test=heart' && p.hearts !== 1) throw new Error('the heart test did not reach the last heart');
    if (address === 'test=end' && !p.over) throw new Error('the end screen test showed no end screen');
    if (address.endsWith('boss') && !(p.boss && p.boss.spr.visible)) throw new Error('the boss test showed no boss');
    if (address === 'test=group') { p.testFinish(); await run(300); } // finishing a test run must not save either
    if (address.endsWith('puddles') && !p.goo.list.some(o => o.state === 'pool')) throw new Error('the puddle test showed no puddle');
    if (address.endsWith('mini')) await miniBoss(p);
    if (saved() !== before) throw new Error(address + ' saved something');
  }
  cleanProgress();
  await loadGame('test=end');
  const before = saved();
  await run(900);
  scene('Play').endBtns[0].action(); // play again
  await waitScene('Play'); await run(900);
  scene('Play').endBtns[1].action(); // menu: a test address goes straight back into the test
  await waitScene('Play'); await run(120);
  scene('Play').testLose(); await run(300); // game over
  if (saved() !== before) throw new Error('play again, menu or game over saved something in a test run');
  await loadGame(); // a mistyped word is not a test and must not skip the menu
  frame.contentWindow.history.replaceState(null, '', '?test=hearts');
  scene('Menu').scene.restart(); await run(5); await waitScene('Menu');
  if (active('Play')) throw new Error('a mistyped test link started a run');
  return 'group, last heart, end screen, boss, puddles, mini-boss and late waves open, nothing saved (also after play again, menu and game over)';
}

async function loseAndMenu() {
  const p = await startStage('forest');
  await run(120);
  for (let i = 0; i < 10 && !p.over; i++) {
    p.invulnUntil = 0;
    p.hurtPlayer();
    await run(200); // includes the last-heart warning
  }
  if (!p.over) throw new Error('hits did not end the run');
  await run(300);
  p.endBtns[1].action(); // back to the menu
  await waitScene('Menu');
  return 'lost all hearts, went back to the menu';
}

async function pauseAndLeave() {
  const p = await startStage('swamp');
  await run(600);
  p.pauseGame();
  await run(60);
  p.pauseButtons('options');
  await run(30);
  p.pauseButtons('main');
  p.resumeGame();
  await run(120);
  p.pauseGame();
  p.anims.resumeAll();
  p.scene.start('Menu');
  await waitScene('Menu');
  await startStage('forest'); // a second stage right after: leftovers from the first one show up here
  await run(600);
  return 'pause, options, continue, leave, start another stage';
}

// files the UPDATE button refreshes (src/update.js), fetched fresh so an old saved copy is never checked
async function updateList() {
  const text = await (await fetch('../src/update.js', { cache: 'reload' })).text();
  const files = [...text.split('const FILES = [')[1].split('];')[0].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const missing = [];
  await Promise.all([...files, 'src/update.js'].map(async f => { const r = await fetch('../' + f, { cache: 'reload' }); if (!r.ok) missing.push(f); }));
  if (missing.length) throw new Error('listed in update.js but not found: ' + missing.join(', '));
  return files;
}

function line(text) {
  const li = document.createElement('li');
  li.className = 'run';
  li.textContent = text;
  list.appendChild(li);
  return (ok, note) => {
    li.className = ok ? 'ok' : 'bad';
    li.textContent = (ok ? 'OK: ' : 'PROBLEM: ') + text;
    const d = document.createElement('div');
    d.textContent = note;
    li.appendChild(d);
  };
}

async function checkAll() {
  button.disabled = true;
  list.textContent = '';
  sum.textContent = 'Running. This takes a few minutes.';
  window.__checkResult = null;
  const results = [], loaded = new Set(), old = new Set();
  let files = [];
  const parts = [
    ['Files', async () => { files = await updateList(); return files.length + ' files found'; }],
    ['Menu', async () => { await loadGame(); await run(600); return 'opens and runs'; }],
    ['Menu boxes', async () => { await loadGame(); return menuBoxes(); }],
    ['Forest, all waves', async () => { await loadGame(); return wholeStage('forest'); }],
    ['Swamp, all waves and the boss', async () => { await loadGame(); return wholeStage('swamp'); }],
    ['Losing', async () => { await loadGame(); return loseAndMenu(); }],
    ['Pause and leave', async () => { await loadGame(); return pauseAndLeave(); }],
    ['Phone test links', async () => testLinks()],
    ['New pictures after an update', async () => {
      if (old.size) throw new Error('loaded without the version number, so the phone may keep an old copy: ' + [...old].join(', '));
      return 'every picture is loaded with the version number';
    }],
    ['UPDATE button list', async () => {
      const left = [...loaded].filter(f => !files.includes(f));
      if (left.length) throw new Error('the game uses these but UPDATE does not refresh them: ' + left.join(', '));
      return 'has every code file the game loaded';
    }]
  ];
  keepProgress();
  try {
    for (const [name, part] of parts) {
      const done = line(name), t = Date.now();
      errors = [];
      let note = '';
      try {
        if (name !== 'Files') cleanProgress();
        note = await part();
      } catch (e) { errors.unshift(e.message); }
      if (win && win.performance) for (const r of win.performance.getEntriesByType('resource')) {
        const path = new URL(r.name).pathname, at = path.indexOf('/src/');
        if (at >= 0) loaded.add(path.slice(at + 1));
        if (/\/assets\/.*\.png$/.test(path) && !new URL(r.name).searchParams.has('v')) old.add(path.slice(path.indexOf('/assets/') + 1));
        if (r.responseStatus >= 400) errors.push('file not found: ' + path);
      }
      const bad = [...new Set(errors)];
      const seconds = Math.round((Date.now() - t) / 1000);
      done(!bad.length, bad.length ? bad.slice(0, 8).join('\n') : note + ' (' + seconds + ' s)');
      results.push({ name, ok: !bad.length, note, errors: bad.slice(0, 8), seconds });
    }
  } finally {
    restoreProgress();
    localStorage.removeItem(SAVE_COPY);
    button.disabled = false;
  }
  const bad = results.filter(r => !r.ok).length;
  sum.textContent = bad ? bad + ' part(s) have problems.' : 'All good: no errors.';
  window.__checkResult = results;
}

if (!LOCAL) { button.disabled = true; sum.textContent = 'This check only runs on the preview server at home, not on the live game.'; }
else {
  restoreProgress(); // in case the last run was cut off
  localStorage.removeItem(SAVE_COPY);
  window.addEventListener('pagehide', () => { restoreProgress(); });
  button.addEventListener('click', checkAll);
}
