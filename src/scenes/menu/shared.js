// Constants used by MenuScene.js and its parts.
import { CONFIG as C } from '../../config.js';

export const W = C.game.width, H = C.game.height, R = C.game.render;
export const M = C.menu;
export const DEBUG_PARAMS = ['wave', 'god', 'bg', 'ctl', 'test']; // any of these in the web address: skip the menu (old behaviour)
export const P = M.pal;
export const CTL_KEY = 'ff_controls'; // saved choice of the settings panel: 'drag' or 'stick'
export const FX_KEY = 'ff_fx'; // 'low' = reduced effects
