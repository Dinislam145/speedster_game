import { LIGHT_BUDGET } from '../data/lights.js';
import { game } from '../../../engine.js';
import { NIGHT_LIGHTING, NIGHT_SKY } from '../data/environment.js';
import { defineCladBox, defineSignBox, defineRoadStreetlight } from './meshes.js';
import { attachShootingStar } from './shooting-star.js';

export function applyEnvironment() {
    // Sample opaque paint for caps and undersides, and reserve the patterned UVs for vertical panels.
    defineCladBox('night-crossing-shell', 'front', 2 / 64, 53 / 64);
    defineSignBox();
    defineRoadStreetlight();
    // Street lamps double the number of local lights: keep headroom for the shop neon too.
    game.lights.max = LIGHT_BUDGET;
    // The picture sits below the backdrop effects stack and the 3D skyline.
    game.background.picture(NIGHT_SKY.key, 'stretch');
    attachShootingStar();
    game.render3d.lighting.preset('night');
    game.render3d.lighting.set(NIGHT_LIGHTING);
}
