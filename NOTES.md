# Notes

## Mission
A fun Android shoot-'em-up like Sky Force: you fly up the screen, auto-fire, dodge, collect coins, upgrade your ship between levels, fight a boss.

## Decisions so far
- Prototype in the browser: JavaScript + Phaser 3 (changed from Godot on 2026-11-17; may move to Godot later). Platform: Android only.
- Code on GitHub. Plan: GitHub Pages gives a link to play on the phone; later Capacitor wraps it into an Android app (UNVERIFIED, not set up yet).
- Style: maybe pixel art (undecided). Hero: maybe a cat, maybe a kite (undecided).
- Success = fun.
- Library: lib/phaser.min.js = Phaser 3.80.1, about 1.18 MB, downloaded from https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js on 2026-11-17 with Omri's OK.

## Prototype goal (first milestone)
Ship follows the finger and auto-fires. 3 enemy types, one wave, one boss, score. Then Omri plays it and we tune the feel.

Older entries (17 to 29 Nov): NOTES-archive.md.

## 2026-11-30 v1.9.230: zigzag bats, slime throws across, fewer potions (branch zigzag-bats)
- Bats in a line fly 20 px left / right of it in turn (config enemies.batStagger), both stages.
- Slime throws to the other side, 120 px lower than itself (config goo.farX, lower); puddles last 8 s.
- No potion in waves 9 and 10; pickup.maxLevel 10 -> 8. Shop top: damage 1.5 -> 1.4, fire 0.85 -> 0.9. Fully upgraded: about 2.9x a fresh start (was 3.8x).
- Checked in the browser: both stages run to the end (god mode), bats alternate, puddle lands across. NOT checked: difficulty on the phone.

## 2026-11-30 v1.9.231: straight bats in the forest, cats clear of slimes (branch cats-clear)
- Zigzag bat lines are Swamp only (config stageDifficulty.batStagger).
- Cats appear only at x at least 45 px away from every slime lane of the stage (config cats.keepClear); in the swamp that is the middle.
- Checked in the browser. NOT checked on the phone.

## 2026-11-30 v1.9.232: coin delay, box glow, slow menu tilt (branch coins-crate-tilt)
- Cat and box coins cannot be picked up or pulled for 600 ms (config coin.thankDelayMs).
- Boxes are drawn above the colour wash with a gold glow and rising sparks (config crate.glow); coloured pieces burst when opened.
- Menu tilt: follows slowly (menu.tilt.ease), sensor flips and big leaps ignored (menu.tilt.jump).
- Checked in the browser (canvas): coins wait then are taken, glow and pieces show, tilt values stay smooth across a flip. NOT checked: tilt and box look on the phone.

## 2026-11-30 v1.9.233: test panel gets +5000 coins and All stages (branch test-coins-unlock)
- Test panel (5 taps on the version number, then Tune inside a stage): new "+5000 coins" and "All stages: on/off" (counts only while the panel is on; takes effect when the menu is next shown). "Reset all" was already there.
- Checked in the browser: coins added, Swamp opens with the switch on, locked again with the panel off, reset clears coins and keeps the switch.

## 2026-11-30 v1.9.234: all stages open while testing (branch open-stages)
- config menu.openAllStages: true. Stage 3 (not built) stays shut. The "All stages" switch of v1.9.233 is removed. Set false before release.
- Checked in the browser with an empty save: Forest and Swamp open.

## 2026-11-30 v1.9.235: easier forest (branch forest-easier)
- config stageDifficulty.forest.hp 1 -> 0.75: bat 4, ghost 5, fire wisp 11 health (fresh witch: 2, 3, 6 hits; was 3, 4, 7).
- Checked in the browser: forest enemies spawn with those numbers. NOT checked: how it feels.

## 2026-11-30 v1.9.236: steeper shop prices (branch medium-prices)
- All three upgrades: 30, 50, 80, 120, 170, 230, 300, 390, 500, 640 (was 30 ... 320). Bought levels stay.
- Checked in the browser: the shop shows the new prices and 640 fits the button.

## 2026-11-30: swamp boss (v1.9.237)
- New src/boss.js (numbers: config boss), assets/enemies/necromancer.png. After wave 10 of the Swamp: Necromancer, size x2, soft violet glow, health bar, attacks rings / spiral / goo rain in turn, relocates between attacks, dies with 30 coins, stage clear. Test panel / ?wave=11 starts at the boss.
- Checked in the browser (canvas mode, god mode): arrives, attacks, death, coins, stage clear, game over during the fight, forest unchanged. A simple automatic player at full weapon level, no upgrades, needed about 25 s without dodging.
- UNVERIFIED (phone): how hard and how long it feels, bullet gaps, size, readability, sounds (reuses old ones; no swamp music).
- Repo stays public for now (Omri); the Necromancer licence forbids distributing its files.

## 2026-11-30: swamp health and boss flash (v1.9.238)
- Omri: boss felt good; its hit flash too faint; swamp enemies spongy. Swamp enemy health 1.05 -> 0.85 (forest 0.75; boss unchanged), boss hit flash stronger and a little longer.
- UNVERIFIED (phone): both. All 4 swamp stars are now a bit easier too.

## 2026-11-30: boss name, staff shots, bigger death (v1.9.239)
- Omri: white name "Necromancer" above a health bar half as high; every shot leaves from the staff tip, which glows first (about 0.9 s warning); on death 3 quick jumps, back to the middle, shudder with light beams and blasts, break up, white flash, circles, sparks, coins. Boss sits a bit lower (y 138) so the raised staff stays under the bar.
- UNVERIFIED (phone): how the warning, the lower position and the death feel; the flash strength.

## 2026-11-30: boss arrival, drift, teleport streak, longer-looking death (v1.9.240)
- Omri asked: the boss floats down from above, then the health bar wipes in left to right (not shootable until it has). It slides sideways toward the witch's side from appearing until it teleports. Mid-fight teleport is quick (0.4 s, was 1.1) with a white streak to the new place. Death: 6 jumps plus one to the middle (was 3 plus one), quicker, getting whiter and shakier until it breaks apart. Its death blasts are now purple in canvas mode too.
- Omri also asked that a cat left of centre runs left (right: right). The game already did this: checked at x 50, 100, 140, 190, nothing changed.
- Checked in the browser (canvas, god mode, game loop stepped by hand): arrival, bar, drift, streaks, death, restart, no errors. UNVERIFIED (phone): speed of arrival and drift, how readable the streak is, the death, sounds.

## 2026-11-30: new boss death (v1.9.241)
- Omri's description: 7 jumps that get quicker (0.7 s down to 0.2 s, 3.2 s together) while it turns white; all white when it arrives in the middle; 1.5 s of glow, light beams and harder shaking; the big explosion; then it crumbles (1.25 s) and the stage is cleared. The small blasts are gone (their rumble sound and screen shake stay).
- UNVERIFIED (phone): timing, brightness, sound, how the crumble looks.

## 2026-11-30: quicker boss arrival, mirrored on the right, steeper death jumps (v1.9.242)
- Omri: death jumps speed up exponentially (1.15 s down to 0.09 s, about 3.15 s together); the health bar wipes in while the boss comes down (no wait after); on the right half of the screen the boss is mirrored so the staff points inward (its shots still leave from the staff tip).
- UNVERIFIED (phone): all three.

## 2026-11-30: clearer version number on the menu (v1.9.243)
- Omri: "more opaque". The version text at the bottom of the menu went from 0.4 to 0.85 (1 = solid).
- UNVERIFIED (phone): whether it is now strong enough.

## 2026-11-30: roadmap made linear (no game change)
- Omri: the name is Fight and Flight; polish what we have and fix the main loop first, then expand. ROADMAP.md is now one numbered line. The name in the game is not changed yet.

## 2026-12-01: name, gold outline, test panel (v1.9.244)
- Omri: the name is "Fight and Flight" (browser tab title and installed-app name changed; the logo already said Fight & Flight). The gold outline around the next stage is removed. The test panel no longer shows "11" in the Forest after "Boss" was picked in the Swamp.
- UNVERIFIED (phone): an app already added to the home screen may keep the old name until it is added again.

## 2026-12-01: ideas from watching Sky Force (no game change)
- Omri likes: boss looks hurt with a chipping health bar, end screen counting the goals. Last-heart warning: not a pulse, maybe a one-time warning. Written into ROADMAP.md step 2.
- Later the same day: last-heart warning = 2-3 flashes with a sound; boss sound/music, crumbling health bar and a tap-to-collect coin show noted in ROADMAP.md.
- Group reward: sparkle and sound only, no extra coins (Omri). In ROADMAP.md.
- End screen coins (row in coins, fly from the row into the Bank) added to ROADMAP.md; not built.

## 2026-12-01 (v1.9.245): slime and boss death (Omri's phone check was all good)
- Slime: 14 -> 20 life; each throw now lands 2 puddles (second one 0.35 s later, nearer the middle and lower).
- Boss death: 9 teleports (was 7), first ones much quicker (0.6 s instead of 1.15 s); whole run 2.3 s instead of 3.2 s.
- Unverified: feel on the phone (is 20 life right? are 2 puddles too hard?).

## 2026-12-01 (v1.9.246): slime puddles go up
- Both puddles now land to the side and UP the screen from the slime (60 and 105 px above it), not down. Never higher than 15 px from the top edge. Unverified on phone: are they still fair to dodge?

## 2026-12-01 (v1.9.247): end screen coins
- The Coins row now shows coins (e.g. 40/50), not score. The coins fly from that row down into the Bank, which counts up by that same number. Unverified on phone: how the fly looks.

## 2026-12-01 (v1.9.248): hurt boss, chipping health bar
- The piece of health bar just lost stays pale for 0.45 s, then drains. A few bits fall off the bar on each hit.
- Below 60% health the boss puffs dark smoke, more below 30%.
- Unverified on phone: is the smoke too much or too little? Does the bar read well? (numbers: boss.chip and boss.hurt in config.js)

## 2026-12-02 (v1.9.249): bits off the boss bar
- The bits that fall off the boss health bar are now white, bigger, and fall about 100-180 px (were purple, small, ~50 px). Numbers: boss.chip in config.js. Unverified on phone.

## 2026-12-04 (v1.9.250): last-heart warning, group wipe
- Dropping to one heart: the screen edges flash red 3 times with a low knock, once (again only if she heals and drops again). Not in god mode.
- Shooting every enemy of a group of 3 or more: sparkles, a ring and a short high chime. No coins. Rams and escapes do not count.
- Sounds are existing files at another pitch (tap2 low, level-up high); Omri may want others. Unverified: how it looks and sounds on the phone.

## 2026-12-04: phone check of v1.9.245-250 (no game change)
- Omri: all fine except: last-heart flashes should be a bit slower; the group-shot-down effect is not really visible under the smoke.
- Decided: no faster background scrolling; the Swamp is okay for now. ROADMAP.md updated.

## 2026-12-04 (v1.9.251): slower heart flashes, visible group effect, more boss smoke
- Last-heart flashes: 3 flashes now take about 2.1 s (was 1.2 s).
- Group shot down: sparkles and ring start 0.3 s after the death explosion, bigger, ring drawn above its smoke.
- Hurt boss puffs smoke about 40% more often.
- Checked in the browser (sound off): flash timing, effect drawn, no errors. Not checked: the effect over a real group kill. UNVERIFIED (phone): all three.

## 2026-12-04 (v1.9.252): automatic check
- Omri: v1.9.251 good; build the automatic check.
- New tests/check.html + tests/check.js: plays the menu, both whole stages (with the boss), losing, and pause/leave, fast and silent, and lists errors. Saved progress is put back. Local server only. index.html has a one-line hook for it.
- Found and fixed: forest/swamp ground patches never changed shape when reused and printed a warning each time (setFrame with a picture name; now setTexture).
- Tried with a planted error in the boss death: the check reported it.
- Not covered: shop, settings, cat rescue on purpose, looks, sound, touch feel. UNVERIFIED (phone): the grass patch fix.

## 2026-12-04 (v1.9.253): split files, test links, picture refresh, tidy documents
- PlayScene.js and MenuScene.js split into src/scenes/play/ and src/scenes/menu/ (code moved unchanged; reviewed).
- Phone test links that save nothing: ?test=group, ?test=heart, ?test=end, ?bg=swamp&test=boss (src/testrun.js).
- Every picture is loaded with ?v=version, so a new version fetches new pictures. Two missing fonts added to the UPDATE list. Sounds and music are not versioned.
- Old notes moved to NOTES-archive.md, shop plan to docs/. Check page now covers the shop, settings, test links and unversioned pictures.
- UNVERIFIED (phone): that the game looks and plays as before, the four test links, and that pictures refresh. To check: the version says 1.9.253; both stages, shop and settings look normal; try the four links.

## 2026-12-04: ring rule and balance talk (no game change)
- Omri: growing circles must thin as they grow (ROADMAP step 2, not built).
- Balance discussion started, notes under ROADMAP step 4. UNVERIFIED: stage lengths are from a hand-stepped browser run with god mode.

## 2026-12-04 (v1.9.254): growing circles get thinner
- Rule (DESIGN.md): a growing circle gets thinner as it grows. All puff rings (group shot down, enemy deaths, pickups, enemy firing) now go from 4 px to 1 px (feel.ringThick); the three boss death circles too.
- Decided: the Swamp should be finishable on the first or second try (ROADMAP step 4; no numbers changed).
- Checked in the browser. UNVERIFIED (phone): how the circles look; whether death circles are now too faint. Try ?test=group.
- After review: the circle pictures (116) are all made while the stage loads, none during play. UNVERIFIED (phone): whether a stage now takes noticeably longer to open the first time.

## 2026-12-04: puddle look decided (no game change)
- Omri: v1.9.254 all good. New puddle look written in ROADMAP step 2.

## 2026-12-04 (v1.9.255): new puddles
- 3 puddle shapes plus mirrored ones, chosen at random, still edge, green with red edge (src/goo-art.js). A harmless 0.15 s splash as the goo lands, then the puddle with small acid bubbles. Slime and boss.
- What hurts follows the shape (3 px inside the edge; the small drops do not hurt). The harmful area is about 390 to 455 px2, before 480: a little more forgiving.
- New test link: ?bg=swamp&test=puddles. Checked in the browser. UNVERIFIED (phone): looks, bubbles, fairness.

## 2026-12-04 (v1.9.256): puddle look
- Omri: a little flat, inner dark line too wide, the slot in one shape looked unnatural, lightest green too strong, bubbles should rise.
- Done: lit upper side and shaded lower side, 1 px inner line, soft dent instead of the slot, softer shine, bubbles float up 5 px.
- UNVERIFIED (phone): all five. Try ?bg=swamp&test=puddles.

## 2026-12-04 (v1.9.257): puddle shading back to the reference
- Omri: the heavy darker bottom edge was wrong, follow the reference. Now the shading is even all round (1 px rim, 2 px band, flat middle) with a shine stroke upper left.
- Compared enlarged in the browser; check passed. Colours only, no second review. UNVERIFIED (phone).

## 2026-12-04 (v1.9.258): puddle outlines
- Omri: red outline 1 px, darker green outline 2 px. Widths only, no second review. UNVERIFIED (phone): is the 1 px red still clear enough as a danger sign?

## 2026-12-04 (v1.9.259): goo in the air
- Omri: the red line before the goo hits was still thick. The flying goo and the landing mark now have a 1 px red line (flying goo: 2 px darker green too). Widths only, no second review. UNVERIFIED (phone): is the thin landing mark still easy to see?

## 2026-12-04 (v1.9.260, branch goo-more-shapes): more goo puddle shapes
- 5 new shapes (8 now, 16 with the mirrored ones). A new puddle never copies the shape of one still on screen.
- Automatic check OK, review OK, Omri approved the shapes. Check on the phone: how the puddles look in a real fight. Sheet: ../scratch/puddle-shapes.png
- Omri's feedback: shapes 2 and 3 redrawn rounder (more liquid). The extra middle green ring (added in v1.9.257, not asked for) is removed: red, one dark green line, light middle. Same on the flying goo.

## 2026-12-04: gaps from the shmup research (no game change)
- Read two level design articles, a bullet hell guide and a pixel art article. Omri's answers to the gaps are in ROADMAP step 5.

## 2026-12-04 (v1.9.261): slime mini-boss (branch slime-miniboss)
- Swamp now has 11 waves. Wave 6: five slimes in a cross (src/miniboss.js). They throw one blob at a time in turn, at most 4 of their puddles at once, one always aimed low. The 4th one killed drops a heart. Numbers: config miniGoo.
- Last wave: a slime twice. Waves 4, 5 and 9 start sooner (overlap). Stage speed unchanged.
- Test link: ?bg=swamp&test=mini. Automatic check OK. In a computer test with perfect aim (weapon level 5, no shop upgrades) all five died in 7 s; they are on screen about 14 s.
- Review: one real bug fixed (the cross left no free spot for the cats, so they all sat in the middle). A rammed slime does not count as a kill. A saved "Boss" in the tune panel must be picked again (now one number higher).
- UNVERIFIED on the phone: is it fun and fair, is the lane readable, do the slimes leave too soon.

## 2026-12-04 (v1.9.262): puddles apart, closer cross to try
- A new puddle never lands on another one: it moves to a free spot nearby, or is not thrown (all goo: slimes and boss). Config goo.apart.
- TRY: ?cross=close puts the mini-boss slimes closer (42 x 38 instead of 55 x 50). Omri to compare, then remove the switch.
- Phone: compare ?bg=swamp&test=mini with ?bg=swamp&test=mini&cross=close; is the boss goo rain still hard enough.

## 2026-12-04 (v1.9.263): center puddle
- The mini-boss always keeps one puddle down the middle, besides the low one. The cross spacing stays; ?cross=close is removed. Phone: is the lane still passable?

## 2026-12-04: roadmap rewritten (no game change)
- Omri: phone check of the mini-boss all good. ROADMAP.md is now one straight order, steps 1-9 (the shop upgrade is now step 2).

## 2026-12-04 (v1.9.264, branch swamp-late-waves, pushed): Swamp waves 8-11
- 8: a wisp between the two V shapes. 9: a short column of bats after the snake. 10: a wisp with the slime pair. 11: a breath, then wisp + slime + bats. Waves 8 and 10 start sooner.
- Test link: ?bg=swamp&test=late (starts at wave 7 with the same weapon level as a real run, saves nothing). Review: the breath in wave 11 made longer so the screen really clears.
- UNVERIFIED on the phone: is it too hard (Swamp should be finishable on the first or second try), can wisp shots and goo box her in.

## 4 Dec 2026: shop, damage without a level cap, new rows (v1.9.265, pushed)
- Changed: damage has no top level (past 10: price +10% per level rounded to 10, damage +3% per level). Magnet and fire speed still stop at 10. Shop rows: no glass tube; name, level number, price or Max; edges and title like the other boxes. No damage number shown.
- Bought levels stay saved. The automatic check now buys damage past level 10.
- Unverified: how it feels to tap on a real phone; whether the prices feel right while playing.
- Phone check (after push): open the shop; rows readable, price buttons easy to tap, your old levels still there.

## 4 Dec 2026: gallery tidied (local tool only, the game is unchanged)
- Changed: opens on category tiles, then packs, then small cards that open on tap. List rebuilt: the two sewer packs are in.
- Unverified: real phone (tap, speed). Check: open the gallery, a category, a pack, tap a card; the phone's back button goes one step back.

## 4 Dec 2026: gallery redesigned (local tool only, the game is unchanged)
- Changed: new page. Categories by what a thing is, stage filter, shortlist with big compare, newly added. Old page kept as old.html.
- Unverified: real phone; the automatic sorting and the green "in the game" dots are approximate.
- Check: open the gallery on the PC, click through the categories, shortlist two things, Compare big, Copy list for Claude.

## 4 Dec 2026: gallery fixes (local tool only, the game is unchanged)
- Changed: the two sewer sheets are cut into 16 px tiles (Tiles category); sewer preview pictures hidden; fan, lantern and pc move; "Our witch" is the game's own sprite; "mid-Attack 3" is a still (one orb in the file); size slider saved per category.
- Category and stage corrections save in that browser only; "Copy list for Claude" carries them over.
- Unverified: Omri's own browser and phone. Check: refresh the gallery, open Tiles, drag Size, switch category and back.

## 4 Dec 2026: gallery, wider right side and tile sheet categories (local tool only, the game is unchanged)
- Changed: drag the edge of the right side (double-click: back to normal), the big picture grows with it. Categories Forest / Swamp / Sewer / Sewer 2 / LPC terrain tiles. Forest object sheets are cut into whole objects.
- LPC_Terrain (Omri's folder, left where it is) was copied into art-packs/environment/lpc-terrain.
- Unverified: Omri's own browser and phone.

## 4 Dec 2026: gallery, simpler right side (local tool only, the game is unchanged)
- Changed: picture, name, Keep and Delete, one note; category / stage and effects folded; one "Copy everything for Claude" button. "Shortlist" is now "Kept". "Use as..." is gone (older choices are still copied).
- apply-deletes.mjs reads only the DELETE LIST part of the copied text.
- Unverified: Omri's own browser and phone. Check: refresh, keep a thing, write a note, copy everything.

## 4 Dec 2026: sewer tile study (local pages only, the game is unchanged)
- Made: art-packs/_tools/mockups/sewer-guide.html (five jobs for the tiles, ready-made combinations) and sewer-shaft.html (still picture of a stage built the artist's way).
- Unverified: how it looks scrolling and on a phone. Check: open the guide, then the full stage.

## 4 Dec 2026: sewer water structure test (local page only, the game is unchanged)
- Omri: water in the middle, things at the sides, bridges over the water, structure must make sense. Pipe shaft idea dropped.
- Made: art-packs/_tools/mockups/sewer-water.html (walkways, channel, arch bridge from the MrBeast sheet).
- Unverified: scrolling, phone, enemies and shots on this ground.

## 4 Dec 2026: sewer direction (talk only, nothing built)
- Water structure OK as a base; no grey walls; natural and biological, world rules, mix packs, recolour at the end. Plan proposed in ROADMAP step 7.

## 4 Dec 2026: sewer, scale and side breaks (talk only)
- Water mostly middle with small side breaks; match the other stages' scale; small steps. Measured scale is in ROADMAP step 7.

## 4 Dec 2026: sewer step 1, water edge (local page only, the game is unchanged)
- art-packs/_tools/mockups/sewer-edge.html: LPC banks and water, side breaks, stage scale, two colour looks.
- Unverified: scrolling, real phone. LPC needs credit for many artists and share-alike if used in the game.

## 4 Dec 2026: sewer step 1, rusty industrial edges (local page only, the game is unchanged)
- art-packs/_tools/mockups/sewer-rust.html: three straight rusty edges. The earth-bank version (sewer-edge.html) was not it.
- Unverified: scrolling, real phone.

## 5 Dec 2026: sewer brick edge fixed, example pictures in the gallery (local tools only, the game is unchanged)
- art-packs/_tools/mockups/sewer-brick.html: water pours only from brick walls above the water; floor holes and radiators removed. The falling water is drawn in code.
- Gallery, Sewer tiles: the artist's three example pictures show first (only the cammellaro pack has examples).
- Unverified: scrolling, real phone.

## 5 Dec 2026: sewer water art and narrow banks (local page only, the game is unchanged)
- sewer-brick.html: pouring water now from LPC terrain, one flow per opening, banks 32 px.
- If this goes in the game: LPC needs credit for many artists and share-alike.
- Unverified: scrolling, moving water, real phone.

## 5 Dec 2026: sewer step 2, pipes and life (local page only, the game is unchanged)
- art-packs/_tools/mockups/sewer-life.html. Pipes and vines from cammellaro (ask Omri before copying into the public repo), pads from LPC.
- Unverified: scrolling, real phone. No bridge yet.

## 5 Dec 2026: sewer research and draft rules (documents only, the game is unchanged)
- SEWER-RULES.md (draft) and SEWER-RESEARCH.md. Nothing downloaded.
- Unverified: the look of the other sewer packs.

## 5 Dec 2026: sewer research, second pass (documents only, the game is unchanged)
- Builders and tile linking added to SEWER-RESEARCH.md; draft rules 19-24. Nothing built or downloaded.
