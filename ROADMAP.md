# Fight and Flight: roadmap

**This file is the one list of what is next, parked and refused.** Rewritten in one straight order on 4 Dec 2026 (game v1.9.263).
History is in NOTES.md. Where an older document disagrees with this file, THIS file wins. Rules for keeping it current are in CLAUDE.md.

Sizes: **S** = small (one sitting), **M** = medium, **L** = large (plan first, several steps).
**DECIDED** = Omri said so. **Proposed** = Claude's idea, not agreed yet. **ASK** = Omri's answer is needed before building.

## Where the game is today
- The name is Fight and Flight (Omri, 30 Nov).
- 2 stages. Forest: 10 waves; bat, ghost, fire wisp. Swamp: 11 waves; also the slime, a slime mini-boss and the Necromancer boss. Each stage has its own difficulty and cat colours. The vulture is in the code, but no wave uses it. The Swamp has no music of its own.
- Stages 3, 4, 5 are locked placeholders. They ask for 5, 8, 11 stars; the two stages give 8.
- 4 stars per stage (cats, coins, all enemies, no hit). Shop (the cauldron): magnet and fire speed (10 levels each), damage (no top level).
- No spells. Saves live only in the browser.
- Phone checks passed: v1.9.245-251, the new puddles and the slime mini-boss (4 Dec).

## The order: do the steps top to bottom
First polish what we have and fix the main loop, then expand (DECIDED, Omri, 30 Nov).
Main loop = play a stage, get coins and stars, buy upgrades, play again.
The order inside each part is Claude's proposal. Why this order: anything that changes difficulty comes BEFORE balancing, so we balance only once.

### Part A: finish the main loop

**1. Finish the Swamp's waves (S-M)**: DONE (4 Dec, v1.9.264)
- DECIDED (4 Dec): teach, twist, combine, especially at the end of the stage. Some waves overlap, not all.
- Done so far: slime mini-boss, slimes in the last wave, three overlapping waves.
- Waves 7-11 built and pushed 4 Dec (v1.9.264).
- ASK, optional: new wave shapes (Own lanes, Split, Dive at you). Show Omri the moving pictures first.
- Later, only if the mini-boss ever feels rushed: slow the stage during it (DECIDED: normal speed first).

**2. Shop: damage without a level cap + new rows (M)**: DONE (4 Dec, v1.9.265)
- DECIDED (28 Nov): damage has no level cap (prices keep rising). Fire speed and magnet keep a limit. The shop tube goes; each row shows name, level number, price (or Max). Same box spacing as the other screens.
- Live now: magnet and fire speed stop at level 10; damage has no top level. Levels 1-10 cost 30 to 640.
- DECIDED (4 Dec): prices keep rising exponentially; damage gives less per level above 10. Numbers agreed: past level 10 each price is 10% more than the one before (700, 770, 850...), damage +3% per level (was +4%).
- DECIDED (4 Dec): the shop shows no damage number to the player, only the level and the price.
- Phone check of the new shop still to do.

**3. Balance the loop (S-M)**
- DECIDED (4 Dec): the Swamp should be finishable on the first or second try.
- Omri (4 Dec, after v1.9.265, with the mini-boss and new waves): "the swamp feels kinda challenging now". He beat it on the FIRST try; the challenge is getting as many stars as possible. So the "first or second try" goal is met (finish = beat the boss, any stars).
- DECIDED (4 Dec): the Swamp's difficulty feels right for now.
- DECIDED (4 Dec): coins come at about the right speed.
- Questions: is the Forest right for a new player? Is the Swamp too big or too small a step up? Do coins come at a good speed (maybe too fast)? Should stages be longer (Forest about 1:45, Swamp about 3:00 before the mini-boss)?
- In Sky Force the challenge is mostly getting all stars at once; one at a time is fairly easy. Nothing decided for us.
- ASK (4 Dec): clear enemy shots when she is hit? Claude advises no.

**4. Reward screen after a stage (M)**
- ASK first: what is on it. Omri raised it (4 Dec); nothing decided.
- Ideas Omri liked or said maybe to (1 Dec): goal rows arrive one at a time; tap and the run's coins pop out and fly into the count (a show only).

**5. Sound and feel (S-M)**
- Proposed first: a warning sound before the boss (Omri said maybe, 1 Dec). Omri picks by listening; check licences.
- Swamp music and boss music; boss sounds of its own; sound for a hit on a chest; end screen music.
- An effects-low switch for the stages (the menu has one).
- ASK: how her shot looks at damage level 5 and 10.
- New button icons: Omri will look in the gallery (slots "Button icons"). Check the licence first (Raven has none).

### Part B: expand the game (after part A)

**6. Two new Forest enemies, each with its own shot (M each)**
- DECIDED (24 Nov). Each is taught alone in an easy wave first. Danger stays red, hit area small. The three basic enemies keep the red orb.
- Light enemy: fast thin needle. Heavy enemy: big slow orb that splits into 3.

**7. Stage 3 (L)**
- DECIDED (4 Dec): the theme is a SEWER (replaces the Dusk Sea idea in DESIGN.md). Then art, waves, cats, music.
- Omri added a tile set: cammellaro "Sewer" (art-packs/environment/sewer). It is drawn from the side, and our game looks from above: try a still mock-up before building. No enemies in it.
- DECIDED (4 Dec, after mock-up 1): small pieces that match the other stages; pipes wind and go off and on the screen at the sides.
- Omri added a second sheet: OpenGameArt "sewer tileset" (art-packs/environment/sewer-oga). Licence CC-BY 3.0 (credit required: "Art by MrBeast. Commissioned by OpenGameArt.org"). Mock-up 2 (art-packs/_tools/mockups/sewer.html) uses both. Omri (4 Dec): "closer", not final yet.
- DECIDED (4 Dec): WATER in the middle, everything else to the sides; now and then a bridge or ledge goes over the water. It must make structural sense (how it would really be built), not just look like it.
- The "pipe shaft" mock-up (sewer-shaft.html) did NOT make sense to Omri: dropped. Structure test built (mockups/sewer-water.html, MrBeast sheet only: walkways, water channel, arch bridge). Tile notes: mockups/sewer-guide.html.
- DECIDED (4 Dec): the water structure is OK as a base. NOT the grey wall tiles. It must feel natural and biological like the other stages: a world with rules. Omri likes the first sheet (cammellaro); mix and match packs, then recolour at the end.
- Proposed plan (4 Dec, not agreed): an old sewer that nature is taking back; ragged earth banks, pipes that pour into the water, things grow where it is wet; one shared palette; red, her blue and gold stay out of the background. Order: bank edge test, pipes and plants, recolour options, one moving section.
- DECIDED (4 Dec): water mostly in the middle, with now and then a small break in the bank where water runs off to the side (variety). Match the scale of the other stages. Start small, one step at a time.
- Scale of Forest and Swamp (measured in config.js): screen 240x427; sides reach in only 35-55 px, so the open middle is about 130-170 px; big things about 100 px wide, small props 30-56 px; witch 36x48; floor scrolls 40 px a second. For the sewer: 16 px tiles at 1:1, banks about 3 tiles (not 5 as in the water test).
- DECIDED (4 Dec): mix and match from ALL the tile sheets added that day (both sewer sheets and LPC terrain), recoloured at the end.
- Omri on step 1 (4 Dec): the ragged earth edge is not it. DECIDED: more industrial and STRAIGHT, grimy and rusty.
- Step 1 again BUILT (mockups/sewer-rust.html): straight channel with side breaks, rusty floor, gratings; three edges: A pipe, B iron box kerb, C brick lip. ASK: which edge? Then step 2 (pipes and life), step 3 colours, step 4 a moving section.
- Omri (5 Dec): the BRICK LIP edge (C) makes more sense.
- RULE (Omri, 5 Dec): water comes out of a wall that stands above water, never out of a hole lying on the floor. Every piece must read as a real thing; no side-view pieces (radiators) laid flat on the floor.
- Fixed picture BUILT (mockups/sewer-brick.html): brick front only on walls facing the viewer, pipe openings and a barred drain pour from them. ASK: is this edge right? Then step 2 (pipes and life). A bridge over the water is still wanted.
- Omri (5 Dec): NO to the water drawn in code. One flow per opening. Banks narrower, edges closer to the screen sides.
- Fixed (same page): water art from LPC terrain (drain grate with stream, waterfall), recoloured; banks 2 tiles (32 px). ASK: right now? Then step 2.
- Omri (5 Dec): the water and edge are OK ("Yes, add life").
- Step 2 BUILT (mockups/sewer-life.html): rusty pipes at the sides, vines on the walls, creepers, bushes, grass, lily pads. ASK: right amount? Then step 3 (colour versions), step 4 (moving section). A bridge over the water is still wanted.
- Omri (5 Dec) on step 2: NOT it. Things placed by eye are not enough: wants a SYSTEM that makes logical sense (rules for what connects to what). Asked how to use the tile sheets in Photoshop. No more sewer pictures until the rules are agreed.
- Omri (5 Dec): "let's try to build a system". Draft rules and building blocks written in SEWER-RULES.md. ASK: which rules are wrong? Not agreed yet.
- Research done (5 Dec, SEWER-RESEARCH.md): rules 17-18 added. Other top-down sewer packs found (not downloaded, pictures not checked). ASK: look at those packs first, or draw flat-colour blocks?
- Idea (Omri, 5 Dec): a BUILDER that is easy to navigate, with tiles sorted and linked. Rules 19-24 added to the draft. ASK: our own small builder page (M) or a ready editor (LDtk/Tiled)? Not decided.
- Until it exists, a player with 5 stars finds it still locked.
- With it: a small celebration when a stage unlocks.

**8. Shop spells and extras (L, one at a time)**
- Order (DECIDED, 4 Dec: shield first): shield, lightning, extra heart, side shots, homing shot, more coins, revive once. Details: DESIGN.md "Shop and upgrades".
- The shield is also the "way out of a tight spot" (DECIDED, 4 Dec).
- All spells work at once, so the stages must be able to get harder (that is why they come after stage 3).
- ASK what each looks like (no creatures flying beside her).

**9. Release (L)**
- Set menu.openAllStages to false (open for testing since v1.9.234).
- Android app (Capacitor, not set up). Saves made in the browser will probably not carry into the app: decide that before other people play.
- Loading bar, vibration.
- Licences: missing or unclear ones are at the top of CREDITS.md. Several packs (the Necromancer too) forbid sharing their files and the repo is public (Omri, 30 Nov: "Keep it public for now"). Ask again before release.

## Open questions with no step yet
- The game's hook, what makes it stand out (from the 4 Dec research). Claude suggests the cat rescue.

## No date
- Gallery redesign BUILT 4 Dec (categories by what a thing is, stage filter, shortlist and compare; PC first). First fixes after Omri's look (4 Dec): tile sheets cut into single tiles (new Tiles category), preview pictures hidden, the game's own witch, the dark orb no longer flashes, a size slider saved per category. Then (4 Dec, Omri asked): right side draggable wider; one category per tile sheet (Forest, Swamp, Sewer, Sewer 2, LPC terrain). Omri finds the right side cumbersome: the simpler layout BUILT 4 Dec (Keep / Delete, one note, folded extras, one copy button). Waiting for Omri's opinion. Left out for now: the "game slots" strip with how the game looks (still in old.html).
- Boss: an angrier second half (not asked for).
- Explosions stay on the pause and game over screens (parked 20 Nov).
- Cats living in a hut; more places for cats to sit in the Swamp.
- Menu: bubble previews.
- The purple floating skull (art and code kept, unused): a later stage or boss.

## Parked (do not build unless Omri brings it up)
- Flying eye enemy; mimic (monster) chests; power-star pickup.
- Burnt marks after kills, darker ground (Claude's ideas, never asked for).

## We said NO (do not suggest again)
- No showing the witch's hit spot (Omri, 4 Dec).
- No faster background scrolling (Omri, 4 Dec).
- Vulture in the swamp: does not fit the theme (Omri, 29 Nov).
- No red icons or red buttons for leaving a run (28 Nov).
- **No boss in the Forest** (28 Nov).
- No creatures beside the witch; no spell buttons if it can be automatic.
- No swapping shot colours (hers blue, enemy red).
- Text: no all caps, no outlines, no soft pale yellow, no Pixelify, no fake bold.
- Menu: no logo glint or star pop-ins, no purple bats, no white moon, no scroll banner for the stage name, no fantasy-UI banners or buttons, keep it calm.
- Goals: no crosses.
- Cat ring sparks: no strips or spirals.
- No floating score numbers.
- No big tune panel, no on/off switches for settled looks.
- Recolouring: colours only, never add or move pixels.
- Gallery: no colour-cycling animations, no separate card per colour or button state (28 Nov: colours and states are dropdowns on one card).

## Old ideas in DESIGN.md that are NOT agreed
The "World guide" part is an early proposal: 10 places, a guardian in each, ingredients, recipes, medals, hard mode, a hut and map. Do not treat any of it as planned unless it is listed above.

## Already done (so nobody offers it again)
- Three button sizes (big 96, normal 64, corner 26), v1.9.225. Phone check of v1.9.224 passed (tilt, cog, shop, stage name, Paused).
Goal box before a stage (tap a stage) - 4 stars and stars that open stages - cats - pause menu - sound, music and volume sliders - shop with 3 upgrades - saved coins - UPDATE button - scrolling stage path - clearer menu version number (v1.9.243) - name Fight and Flight, no gold outline on the menu (v1.9.244); tougher slime (20 life) that throws 2 puddles, boss death with 9 quicker teleports (v1.9.245); slime puddles land up the screen (v1.9.246); end screen Coins row in coins (40/50), coins fly from it into the Bank (v1.9.247); hurt boss (smoke) and chipping health bar with white falling bits (v1.9.248-249); last-heart red flashes with a sound, sparkle and chime for a whole group shot down (v1.9.250); slower last-heart flashes, bigger group effect after the explosion, more boss smoke (v1.9.251); automatic check page tests/check.html and grass patches changing shape again (v1.9.252); big scene files split, phone test links, pictures refresh after an update, old notes archived (v1.9.253); growing circles get thinner as they grow (v1.9.254); new goo puddle shapes, splash and acid bubbles (v1.9.255); puddle shading and thin red lines (v1.9.256-259); eight puddle shapes, no two alike on screen, one dark green line (v1.9.260); Swamp slime mini-boss (five in a cross), slimes in the last wave, a few overlapping waves (v1.9.261); goo puddles never overlap (v1.9.262); the mini-boss also throws a puddle in the center (v1.9.263); Swamp waves 8-11 twist and combine (v1.9.264); shop: damage without a level cap, new rows without the glass tube (v1.9.265) - settings (drag or stick, effects) - end screen - bigger explosions - white-ringed enemy shots - small test panel.
