import { LIGHT_BUDGET } from '../data/lights.js';
import { game } from '../../../engine.js';
import { NIGHT_LIGHTING } from '../data/environment.js';
import { defineCladBox, defineSignBox, defineRoadStreetlight } from './meshes.js';

export function applyEnvironment() {
    // Sample opaque paint for caps and undersides, and reserve the patterned UVs for vertical panels.
    defineCladBox('night-crossing-shell', 'front', 2 / 64, 53 / 64);
    defineSignBox();
    defineRoadStreetlight();
    // Street lamps double the number of local lights: keep headroom for the shop neon too.
    game.lights.max = LIGHT_BUDGET;
    game.background.picture('night-sky', 'stretch');
    game.render3d.lighting.preset('night');
    game.render3d.lighting.set(NIGHT_LIGHTING);
}
