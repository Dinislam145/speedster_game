import { LANTERN_HEIGHT } from './props.js';

export const WALK = 2.8;
export const CURB = 0.15;
export const GAP_EDGE_MARGIN = 0.25;
export const PARK_LANTERN_SETBACK = 2.1;
// Alleys are closed off and dressed with garlands in depth bands of their own.
export const GAP_GARLANDS = [
    { depth: 2.1, height: LANTERN_HEIGHT },
    { depth: 5.6, height: 8 },
];
export const GAP_FENCE_DEPTHS = [-3.1, -8.2];
export const GAP_FENCE_HEIGHT = 1.5;
export const GAP_FENCE_SLAT = 0.42;
export const GAP_FENCE_TINT = '#5b6784';
export const GAP_FENCE_EMISSIVE = 0.18;
export const GAP_GROUND_Y = -0.02;
