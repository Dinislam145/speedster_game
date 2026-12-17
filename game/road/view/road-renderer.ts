import { game } from '../../engine.js';
import type { RoadProfile } from '../profile.js';
import type { StripBuilder } from './road-mesh.js';
import { textureBands } from './markings.js';

export type Surface = { lit?: boolean; emissive?: number; rough?: number };
export interface SurfaceStyle extends Surface {
    color: string;
    frames?: number[];
    thresholds?: number[];
}

export interface RoadStyle extends SurfaceStyle {
    tileLanes?: number;
}

export function defineDeck(mesh: string, profile: RoadProfile, strip: StripBuilder, style: RoadStyle) {
    const deck: number[] = [];
    for (const { left, right, u0, u1 } of textureBands(profile, style.tileLanes)) {
        strip(deck, left, 0, right, 0, 0, 1, u0, u1);
    }
    game.world3d.defineMesh(mesh, new Float32Array(deck));
}
