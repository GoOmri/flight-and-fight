# Sewer research (5 Dec 2026)

Web pages only, no art downloaded. "Read" = the page was read. "Search" = only the search summary was seen.

## Scrolling shoot-'em-up backgrounds
Read: [Slynyrd, Shmup Design Part 2](https://www.slynyrd.com/blog/2021/2/15/pixelblog-32-shmup-design-part-2)
- Do not spread things evenly. Change the pace, and add a unique landmark now and then.
- Mix small repeating tiles with a few large pieces.
- At least 2 scrolling layers, better 3.
- The ground should look like it is all at one height. Nothing solid in front should hide the play area.

## Top-down tiles
Read: [Slynyrd, Top Down Tiles](https://slynyrd.com/blog/2019/8/27/pixelblog-20-top-down-tiles)
- Plan in this order: base tiles, then joining tiles, then arrange the map.
- Few colours, repeated shapes, no strong contrast inside a floor texture (it looks noisy).

## Method
Search: [blockout first](https://theeverdream.itch.io/the-everdream/devlog/814827/building-levels-with-tilemaps), [Tiled automapping](https://dev.to/bjorn/focus-on-level-design-with-automapping-23jl)
- Lay out plain shapes first, test, then put art on top.
- The free editor Tiled can pick wall and edge tiles by itself once told how they connect.

## Real sewers
Search: [Sewer construction](https://www.designingbuildings.co.uk/wiki/Sewer_construction)
- A smooth channel in the middle, with sloped ledges (benching) up to the walls.
- Side pipes join in the direction of the flow, not against it.
- Nothing solid found about walkways.

## Other sewer tile packs (pictures NOT checked yet)
| Pack | Size | Has | Price | Public repo? |
|---|---|---|---|---|
| [kosinaz](https://kosinaz.itch.io/16x16-sewer-tileset) | 16 | canals with bridges, walls, iron bars; unfinished | name your price | yes (CC0) |
| [NuraPixel](https://nura-pixel.itch.io/small-sewer-based-dungeon-pixel-tileset) | 16 | 3 water colours, wood bridge, walls, stairs; tagged top-down | name your price | likely not |
| [Rafael Matos](https://rafaelmatos.itch.io/epic-rpg-world-pack-sewers) | 32 | detailed water, bubbles, pipes with moving water, top-down | $8 on sale | likely not |
| [Anokolisa](https://anokolisa.itch.io/pixel-crawler-sewer) | 16 | little listed; top-down | $5 on sale | no licence stated |

"Likely not" = the page forbids redistribution. Two other pages could not be read.

## What this means for us
1. My pictures spread things evenly. That is the opposite of the advice.
2. Plain-shape blocks first, art second.
3. Our water bay, bridge and outlet problems may be solved by one proper top-down pack, instead of mixing three.

## Second pass: builders and linking tiles

**Ready-made editors (free, both would need installing by Omri)**
- Read: [LDtk](https://ldtk.io/), [its auto-layers](https://ldtk.io/docs/general/auto-layers): you paint "water" or "wall" and rules pick the tile. Windows, Mac, Linux.
- Read: [Tiled](https://www.mapeditor.org/), [its terrain sets](https://doc.mapeditor.org/en/stable/manual/terrain/): you label each tile's sides or corners; the terrain brush picks tiles.

**Linking tiles**
- By side labels: two tiles may touch if the sides that meet carry the same label ([Wave Function Collapse notes](https://github.com/mxgmn/WaveFunctionCollapse), read).
- By terrain: 16 tiles cover two materials by sides or by corners; 47 cover both ([Tiled terrain](https://doc.mapeditor.org/en/stable/manual/terrain/), read).

**Look** (search only, general art advice, not about shoot-'em-ups)
- Strongest contrast marks the focal point; several focal points compete; check the picture in black and white.
