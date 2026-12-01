# Fight and Flight: roadmap

**This file is the one list of what is next, parked and refused.** Rebuilt 28 Nov 2026 (game v1.9.204) from NOTES.md, DESIGN.md and the code.
History is in NOTES.md. Where an older document disagrees with this file, THIS file wins. Rules for keeping it current are in CLAUDE.md.

Sizes: **S** = small (one sitting), **M** = medium, **L** = large (plan first, several steps).

## Where the game is today
- The name is Fight and Flight (Omri, 30 Nov).
- 2 stages: Forest and Swamp. Each has its own 10 waves, difficulty and cat colours. Forest has 3 enemies (bat, ghost, fire wisp); the Swamp has the slime (goo puddles) and the vulture too (v1.9.228). The Swamp has no music of its own.
- Stages 3, 4, 5 are locked placeholders. They ask for 5, 8, 11 stars; the two stages give 8.
- 4 stars per stage (cats, coins, all enemies, no hit). Shop (the cauldron): magnet, damage, fire speed, 10 levels each.
- One boss (Swamp, v1.9.237), no spells. Saves live only in the browser.

## The order (one straight line; Omri 30 Nov: first polish what we have and fix the main loop, then expand)
Do them top to bottom. The details of the order inside part A and B are Claude's proposal.
The main loop = play a stage, get coins and stars, buy upgrades, play again.

### Part A: polish what we have and fix the main loop

**1. Phone check what is built (Omri, no building)**
- Swamp boss (v1.9.240-242): arrival, health bar, teleports, staff pointing inward, death. Also length of the fight (health 420), size, bullet speed, glow, hit flash.
- Menu version number (v1.9.243).
- Forest from a reset (health x0.75 since v1.9.235). Note: TUNE > Reset all erases your progress.
- Swamp waves, slime, bats, difficulty (v1.9.226-232) and shop strength (v1.9.230).

**2. Small fixes (S)**
- DONE (v1.9.244): name "Fight and Flight" in the game, gold outline removed, test panel number.
- Whatever the phone check finds.
- YES (Omri, 1 Dec, idea from Sky Force): the boss looks hurt as its health drops, and the health bar chips (the lost piece stays pale a moment, then drains). S-M.
- Liked (Omri, 1 Dec): the end screen counts your goals. Already there: stars land one by one, score and bank count up. NOT decided: also bring the goal rows in one at a time.
- Yes (Omri, 1 Dec): a reward for wiping out a whole group: sparkle and sound only, NO extra coins.
- Wanted (Omri, 1 Dec): last-heart warning: the edges flash 2-3 times with a sound, once (no endless pulse).
- Maybe (Omri, 1 Dec): a boss arrival sound and boss music (music: with step 6; he picks by listening, check licences).
- Asked about (Omri, 1 Dec): damage crumbles the boss health bar into falling particles (can be done in code).
- To build (Omri, 1 Dec): end screen coins: the Coins row shows coins, not score (40/50, now 200/250); the coins fly from that row into the Bank, which rises by exactly that many. S.
- Maybe (Omri, 1 Dec): stage clear: tap something, the run's coins pop out and fly into the coin count (a show only, same number of coins).

**3. Damage without a level cap + new shop rows (M)**
- DECIDED (28 Nov): damage has no level cap (prices keep rising). Fire speed and magnet keep a limit. The shop tube goes; each row shows name, level number, price (or Max). Give the shop the same box spacing as the other screens.
- Now: all three have 10 levels, "medium" prices 30 to 640 (v1.9.236).

**4. Balance the loop (S-M), right after 3**
- Enemies die faster with more damage: check the Swamp again.
- Is the Forest right for a new player, and is the Swamp (x1.05) too big or too small a step up?
- Do coins come at a good speed? (28 Nov: maybe too fast. 30 Nov: all 4 Swamp stars with 2 damage + 2 fire speed.)

**5. More wave variety (M)**
- Ideas: Own lanes, Split, Dive at you (show Omri the moving pictures first).

**6. Sound and feel (S-M)**
- Swamp music (it has none) and boss sounds of its own.
- Sound for a hit on a chest; end screen music.
- An effects-low switch for the stages (the menu has one).
- Her shot looks different at damage level 5 and 10 (Omri: what should it look like?).
- New button icons: Omri will look in the gallery (slots "Button icons"). Check the licence first (Raven has none).

### Part B: expand the game (after part A)

**7. Two new Forest enemies, each with its own shot (M each)**
- Decided 24 Nov. Each is taught alone in an easy wave first. Danger stays red, hit area small. The three basic enemies keep the red orb.
- Light enemy: fast thin needle. Heavy enemy: big slow orb that splits into 3.

**8. Stage 3 (L)**
- Needs: a theme (DESIGN.md idea: Dusk Sea), art, waves, cats, music.
- Until it exists, a player with 5 stars finds it still locked.
- With it: a small celebration when a stage unlocks.

**9. Shop spells and extras (L, one at a time)**
- Lightning first, then shield, extra heart, side shots, homing shot, more coins, revive once. Details: DESIGN.md "Shop and upgrades".
- All spells work at once, so the stages must be able to get harder (that is why they come after 8).
- Ask Omri what each looks like (no creatures flying beside her).

**10. Release (L)**
- Set menu.openAllStages to false (open for testing since v1.9.234).
- Android app (Capacitor, not set up). Saves made in the browser will probably not carry into the app: decide that before other people play.
- Loading bar, vibration.
- Licences: missing or unclear ones are at the top of CREDITS.md. Several packs (the Necromancer too) forbid sharing their files and the repo is public (Omri, 30 Nov: "Keep it public for now"). Ask again before release.

## No date
- Boss: an angrier second half (not asked for).
- Explosions stay on the pause and game over screens (parked 20 Nov).
- Cats living in a hut; more places for cats to sit in the Swamp.
- Menu: bubble previews.
- The purple floating skull (art and code kept, unused): a later stage or boss.

## Parked (do not build unless Omri brings it up)
- Flying eye enemy; mimic (monster) chests; power-star pickup.
- Burnt marks after kills, darker ground (Claude's ideas, never asked for).

## We said NO (do not suggest again)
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
Goal box before a stage (tap a stage) - 4 stars and stars that open stages - cats - pause menu - sound, music and volume sliders - shop with 3 upgrades - saved coins - UPDATE button - scrolling stage path - clearer menu version number (v1.9.243) - name Fight and Flight, no gold outline on the menu (v1.9.244); tougher slime (20 life) that throws 2 puddles, boss death with 9 quicker teleports (v1.9.245); slime puddles land up the screen (v1.9.246) - settings (drag or stick, effects) - end screen - bigger explosions - white-ringed enemy shots - small test panel.
