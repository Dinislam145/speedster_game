import { TILE_LANES, ROAD_TINT, ROAD_LOD_DISTANCES, ROAD_SURFACE } from './data/road-style.js';
import type { LocationDefinition } from '../types.js';
import { NIGHT_CITY_CONFIG } from './config.js';
import { catalog, loadFonts, loadAssets } from './assets.js';
import { createDistricts } from './generation/districts.js';
import { planStreet } from './generation/fragment.js';
import { prepareNightArt, streetFrames } from './view/textures.js';
import { applyEnvironment } from './view/environment.js';
import { previewShootingStar } from './view/shooting-star.js';
import { renderStreet } from './view/fragment.js';
import { probe } from './probe.js';

export const nightCity: LocationDefinition = {
    ...NIGHT_CITY_CONFIG,
    loadFonts, loadAssets,
    prepareArt: prepareNightArt,
    checkpoints: { shop: 34 },
    probe,
    previewSkyEffect: previewShootingStar,
    create({ seed }) {
        const districts = createDistricts(seed);
        return {
            applyEnvironment,
            roadStyle(fragment) {
                const { district } = districts(fragment.section.id);
                return {
                    ...ROAD_SURFACE, color: ROAD_TINT[district], tileLanes: TILE_LANES,
                    frames: streetFrames.get('night-road'), thresholds: ROAD_LOD_DISTANCES,
                };
            },
            populateFragment(fragment, context) {
                const plan = planStreet(fragment, context.next, context.road, districts, catalog);
                renderStreet(fragment, context, plan);
            },
            dispose() {
                // All meshes and lamps belong to the owning scene or the shared fragment pool.
            },
        };
    },
};
