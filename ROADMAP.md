# Flight and Fight: roadmap

**This file is the one list of what is next, parked and refused.** Rebuilt 28 Nov 2026 (game v1.9.204) from NOTES.md, DESIGN.md and the code.
History is in NOTES.md. Where an older document disagrees with this file, THIS file wins. Rules for keeping it current are in CLAUDE.md.

Sizes: **S** = small (one sitting), **M** = medium, **L** = large (plan first, several steps).

## Where the game is today
- 2 stages: Forest and Swamp. Each has its own 10 waves, difficulty and cat colours. Forest has 3 enemies (bat, ghost, fire wisp); the Swamp has the slime (goo puddles) and the vulture too (v1.9.228). The Swamp has no music of its own.
- Stages 3, 4, 5 are locked placeholders. They ask for 5, 8, 11 stars; the two stages give 8.
- 4 stars per stage (cats, coins, all enemies, no hit). Shop (the cauldron): magnet, damage, fire speed, 10 levels each.
- One boss (Swamp, v1.9.237), no spells. Saves live only in the browser.

## The order (AGREED by Omri, 28 Nov 2026)

### 1. Check what is built (Omri on the phone, no building)
- Can a **new player with nothing bought** clear the Forest? (Asked for in PLAN-cauldron.md, never checked.) Note: TUNE > Reset all erases your progress.
- Do coins come at a good speed for the shop prices? (Since v1.9.236 all upgrades cost 7530 coins, roughly 55 perfect runs.)
- White-ringed shots, bigger explosions, menu tilt, new "New" place on the end screen.
- Why first: every later stage, enemy and spell is balanced on top of this.

**Result (Omri on the phone, v1.9.204): step 1 DONE.** New player: challenging, which is good. Coins come maybe too fast: after the 4th attempt the upgrades make it really easy. Shots good, explosions good, menu tilt okay, "New" okay.

### 2. Fix what is already out
- Shop prices: DONE (v1.9.236, Omri 30 Nov): the "medium" ladder 30, 50, 80, 120, 170, 230, 300, 390, 500, 640 for all three upgrades (replaces the 28 Nov "do not change yet").
- 30 Nov: with 2 damage + 2 fire speed levels Omri got all 4 stars in the Swamp (the Swamp may be on the easy side; look after the price change).
- DECIDED (28 Nov), build with the stage work (step 3): **damage has no level cap** (prices keep rising). Fire speed and magnet keep a limit. The shop tube goes; each row shows name, level number, price (or Max).
- DONE (v1.9.205): rescued cats drop 3 ordinary coins each; they count for the all-coins star (Omri, 28 Nov).
- DONE (v1.9.206): credits screen in settings. A new picture, sound or font must be added to src/credits.js AND CREDITS.md.
- DONE (v1.9.217): settings icon is the plain grey cog with the orange middle, no gold ring (Omri picked it, 28 Nov). The spellbook is saved for something else.
- DONE (v1.9.218): UI tidy-up. Same space in settings, stage box, end screen and credits; two title sizes (24 plain box, 30 on a picture and "Paused"); Again and Continue are the big buttons. Pause has no box (Omri, 28 Nov) but a purple tint over the stage. **Step 2 is done.**
- DONE (v1.9.220): picture buttons with narrow scrolls: play, cog, circle arrow (Restart), house (Menu), on the pause and end screens (Omri, 28 Nov).
- DONE (v1.9.222): bigger picture buttons, play triangle on the stage box, back arrow in the pause options. No red on them (Omri, 28 Nov). v1.9.223: the arrow is gone, the pause options close with the X (Omri).

### 3. Give each stage its own wave list (S-M)
- Needed before new enemies or Stage 3.
- DECIDED (Omri, 29 Nov): swamp waves enter from the top or upper sides (mostly top right) and cross over, not from the bottom. All six patterns: diagonal, swoop, take turns (right then left), big arc, S dive, stop-shoot-leave.
- DONE (v1.9.226): swamp waves, swamp a bit harder (health x1.2, speed x1.1), own cat colours. Waits for Omri's phone check.
- DONE (v1.9.227): after "swamp feels samey, too many come from the sides" (29 Nov): about 6 of the 10 waves now come from the top (columns, V shape, snake). Waits for Omri's phone check.
- DONE (v1.9.227): swamp circle shooter = purple floating skull (Will Tice, credited). Comes down a bit, stops, bursts a ring of 10 big round shots (FoX71), goes back up. Taught alone in wave 3. Waits for Omri's phone check.
- DONE (v1.9.228), from Omri's play of v1.9.227: calmer swamp (73 enemies instead of 127, at most about two groups at a time, the same enemy not twice in a row), smaller jump from the Forest (health x1.05, no extra speed), slower ghosts, vulture as second flyer. Waits for Omri's phone check.
- DONE (v1.9.228): the slime replaces the floating skull (Omri, 29 Nov). Sits on the ground, lobs goo that becomes a puddle (green, red edge). Alone in wave 1; waves 5 and 8; one pair in wave 9. The skull art and code are kept, unused (idea: later stage or boss).
- DONE (v1.9.229), after Omri's play of v1.9.228: shop upgrades weaker (damage top x1.5, was x2.5; fire time top x0.85, was x0.65), vulture out and bats back, side waves stay in the mix, "Wave vocabulary" in DESIGN.md. Waits for Omri's phone check of BOTH stages.
- DONE (v1.9.230), Omri 29 Nov ("still a little too easy"): bats in a line fly left and right in turn (both stages); the slime throws to the other side, lower, not at her; no potion in waves 9-10 (level bar now 8); shop weaker again (damage top x1.4, fire x0.9). Waits for Omri's phone check.
- DONE (v1.9.231), Omri 30 Nov: the Forest keeps straight bat lines (zigzag lines are Swamp only); cats no longer appear in a slime's lane.
- DONE (v1.9.232), Omri 30 Nov: coins from cats and boxes wait 0.6 s before pickup; boxes glow and sparkle, coloured pieces when opened; menu tilt follows slowly, no jump. Waits for phone check.
- Omri, 30 Nov, played as a new player: the Forest is hard for a tutorial stage. DONE (v1.9.235): Forest enemy health x0.75. Waits for another try from a reset. OPEN: the Swamp (x1.05) is now a bigger step up from the Forest.
- DECIDED + DONE (v1.9.234, Omri 30 Nov: no players yet): all built stages are open for now. MUST be switched back before release (config menu.openAllStages).
- Still open (M): more wave variety. Ideas: Own lanes, Split, Dive at you (show Omri the moving pictures first).
- NEXT in this step: damage without a level cap and the new shop rows.
- When damage has no level cap, enemies die even faster: check the swamp again then.
- With it, the shop rows get rebuilt (see step 2): give the shop the same box spacing then.

### 4. New enemies, each with its own shot (M each)
Decided 24 Nov, in this order. Each is taught alone in an easy wave first. Danger stays red, hit area small. The three basic enemies keep the red orb.
1. Light Forest enemy: fast thin needle.
2. Heavy Forest enemy: big slow orb that splits into 3.
3. DONE (v1.9.228) Swamp enemy: the slime with goo puddles. (Replaced the curving spore, then the floating skull; built before 1 and 2.)
- Swamp music: still wanted, not part of the circle shooter work.

### 4b. Swamp boss: BUILT (v1.9.237), felt good on the phone (Omri, 30 Nov)
- v1.9.242 (Omri, 30 Nov): exponential death jumps, health bar wipes in on the way down, mirrored on the right so the staff points inward. Phone check next.
- v1.9.241 (Omri, 30 Nov): new death: quicker and quicker jumps while turning white, all white in the middle, glow, explosion, crumble. Phone check next.
- v1.9.240 (Omri, 30 Nov): comes down from above, health bar wipes in, drifts sideways, quick teleport with a white streak, death with 6 jumps, whiter and shakier. Phone check next.
- v1.9.239 (Omri, 30 Nov): name above a thinner health bar, shots from the glowing staff tip, bigger death with 3 jumps first. Phone check next.
- v1.9.238 (Omri, 30 Nov): stronger hit flash; Swamp enemy health about 20% lower (stage multiplier 0.85), boss unchanged. Phone check next.
- Built 30 Nov: the Necromancer, a little larger than the sketches (Omri). After wave 10; appears, casts rings / spiral / goo rain in turn, breaks apart and reappears elsewhere; health bar; dies with 30 coins, then stage clear. Counts for the kill-all star. Test panel "Start at wave" goes one past 10 = "Boss".
- To tune after Omri plays it: length of the fight (health 420), size, bullet speed, glow, hit flash.
- Later: Swamp music, boss sounds of its own, an angrier second half (not asked for).
- Repository: Omri, 30 Nov: "Keep it public for now". Known risk: several packs in it (the Necromancer too) forbid redistributing their files. Ask again before release.

### 5. Stage 3 (L)
- Needs: a theme (DESIGN.md idea: Dusk Sea), art, waves, cats, music.
- Until it exists, a player with 5 stars finds it still locked.
- With it: a small celebration when a stage unlocks.

### 6. Shop spells and extras (L, one at a time)
- Lightning first, then shield, extra heart, side shots, homing shot, more coins, revive once. Details: DESIGN.md "Shop and upgrades".
- **After 3 to 5:** all spells work at once, so the stages must be able to get harder.
- Ask Omri what each looks like (no creatures flying beside her).

### 7. Release (L)
- Before release: set menu.openAllStages to false (stages open by stars again).
- Settle the name: the logo says "Fight & Flight", the game and page say "Flight and Fight".
- Android app (Capacitor, not set up). Saves made in the browser will probably not carry into the app: decide that before other people play.
- Loading bar, vibration.
- Missing or unclear licences (wisp, title font, meows, ghost, skull): listed at the top of CREDITS.md. Settle or replace before a store release.

## Needs Omri's decision
- New button icons: Omri does not like the drawn ones and will look in the gallery (slots "Button icons"). Check the pack licence before using one (Raven has no licence file).
- The name (see 7).
- A visible change of her shot at damage level 5 and 10 (what should it look like?).

## Smaller items, no date
- Sound: hit on a chest, end screen music.
- An effects-low switch for the stages (the menu has one).
- Explosions stay on the pause and game over screens (parked 20 Nov).
- Cats living in a hut; more places for cats to sit in the Swamp.
- Menu: bubble previews.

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
Goal box before a stage (tap a stage) - 4 stars and stars that open stages - cats - pause menu - sound, music and volume sliders - shop with 3 upgrades - saved coins - UPDATE button - scrolling stage path - clearer menu version number (v1.9.243) - settings (drag or stick, effects) - end screen - bigger explosions - white-ringed enemy shots - small test panel.
