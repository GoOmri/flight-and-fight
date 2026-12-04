// Constants used by PlayScene.js and its parts.
import { CONFIG as C } from '../../config.js';

// Which background is shown: ?bg=forest | swamp | sky in the web address, else config.background.mode.
// The menu passes data.theme ('forest' | 'swamp'); ?bg still wins, with no data config.background.mode is used.
export const bgName = theme => new URLSearchParams(window.location.search).get('bg') || theme || C.background.mode;
export const ANIM_FRAMES = ['a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'a11']; // frame names of an animated strip (made once, so nothing is built per frame)
export const SHINE_KINDS = [['coin', 'rays'], ['heart', 'raysh'], ['potion', 'praysg']]; // drop kind, name of its beam pictures
export const GLOW_MAX = 20; // glow pictures are this many px from the centre (the biggest glow the tune panel can make)
export const RAYS_MAX = 40; // ray pictures are this many px from the centre (the longest ray the tune panel can make)
export const W = C.game.width, H = C.game.height, R = C.game.render, DEG = Math.PI / 180, TAU = Math.PI * 2;
// Spark colours. Death pops match the creature; no red and no gold on anything that is not a shot / coin.
export const DEATH_TINTS = {
  grunt: [0x3c3a8c, 0x8f86d8, 0xffffff],   // bat: indigo
  zigzag: [0xc9c3e8, 0xffffff, 0xd98fb8],  // ghost: lavender
  shooter: [0x8a1f6b, 0xe0369e, 0xffffff], // dino: magenta
  vulture: [0x8a5a2b, 0xc58f4f, 0xe0369e], // vulture: brown + pink
  skull: [0x5a2a8a, 0xc06bff, 0xffffff],   // floating skull: purple
  slime: [0x2f7a1e, 0x6fd83a, 0xffffff],   // slime: green
  crate: [0xc58f4f, 0x8a5a2b, 0x8a93a6]    // chest: wood + steel
};
export const WITCH_TINTS = [0xff7ad9, 0xb15bd6, 0xffffff], SHOT_TINTS = [0xffffff, 0x7fe0ff], TRAIL_TINTS = [0xff7ad9, 0xc89cff, 0xffffff];
export const GREEN_TINTS = [0x2ee86a, 0xffffff], COIN_TINTS = [0xfff2a0, 0xffc928]; // coin sparkle is gold (coins only)
