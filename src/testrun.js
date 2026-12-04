// Shortcuts for checking things on the phone: add ?test=... to the web address.
//   ?test=group          Forest from the start (shoot a whole group down)
//   ?test=heart          she is hit down to her last heart after a moment
//   ?test=end            the stage clear screen at once, with made-up numbers
//   ?bg=swamp&test=boss  straight to the boss
//   ?bg=swamp&test=puddles  goo puddles are thrown again and again
//   ?bg=swamp&test=mini     straight to the slime mini-boss
//   ?bg=swamp&test=late     starts at wave 7 (the waves after the mini-boss)
// A test run saves NOTHING: no coins, stars or best score.
const KINDS = ['group', 'heart', 'end', 'boss', 'puddles', 'mini', 'late'];

export function testKind() {
  const k = new URLSearchParams(window.location.search).get('test');
  return KINDS.includes(k) ? k : null;
}

export function startTest(scene, kind) {
  if (kind === 'puddles') scene.time.addEvent({ delay: 1200, loop: true, callback: () => { if (!scene.over) scene.goo.spit(120, 20, 40 + Math.random() * 160, 70 + Math.random() * 160); } });
  if (kind === 'heart') scene.time.delayedCall(2000, () => { scene.hearts = 2; scene.hud.setHearts(2); scene.invulnUntil = 0; scene.hurtPlayer(); });
  if (kind === 'end') scene.time.delayedCall(800, () => {
    Object.assign(scene, { score: 2500, coinsSpawned: 50, coinsCollected: 40, coinsBanked: 40, enemiesSpawned: 120, enemiesKilled: 105 });
    scene.medals.coinLost(); // 40 of 50: the coin star is not earned
    scene.testFinish();
  });
}
