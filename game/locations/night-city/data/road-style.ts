import type { Surface } from '../../../road/view/road-renderer.js';
import { MIN_LANE_COUNT } from '../../../road/config.js';

// One atlas tile serves all profiles. Its interior repeats at lane centres.
export const TILE_LANES = MIN_LANE_COUNT;
export const ROAD_TINT = { retail: '#35363d', residential: '#31343d', industrial: '#30343a' };
export const ROAD_LOD_DISTANCES = [36, 76];
export const PAVING_LOD_DISTANCES = [33, 67];
export const BRIDGE_LOD_DISTANCES = [62, 120];
// The road receives local lights and sky fill. Emissive preserves its base brightness.
export const ROAD_SURFACE: Surface = { lit: true, emissive: 0.52, rough: 0.64 };
export const PAVING_SURFACE: Surface = { lit: true, rough: 0.92 };
export const CURB_SURFACE: Surface = { lit: true, emissive: 0.24, rough: 0.85 };
