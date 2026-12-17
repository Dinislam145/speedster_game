import { LANTERN_HEIGHT, type PropLight } from './props.js';
import { CURB } from './layout.js';

export const WINDOW_SPILL_ROAD_WIDTH = 4.2;
export const WINDOW_SPILL_LAYER_HEIGHT = 0.012;
export const PROP_SPILL_LAYER_HEIGHT = 0.024;
// One knob for every lamp a prop carries: 0 switches them all off (an A/B check).
export const PROP_LIGHT_GAIN = 1;
// How many local lights reach the renderer per frame, nearest first.
export const LIGHT_BUDGET = 160;
export const ROAD_STREETLIGHT = {
    firstDistance: 12,
    spacing: 22,
    side: -1,
    setbackFromCurb: 0.72,
    fixtureColor: '#49545f',
    light: {
        color: '#ffffff', radius: 25, intensity: 470,
        pitch: 58, cone: 46, innerCone: 23, offset: [0, LANTERN_HEIGHT - CURB, 1.9],
    } satisfies PropLight,
};
export const FACADE_FILL = 0.42;
export const MARQUEE_TINT = '#bfc4d1';
export const NAMEPLATE_TINT = '#858b99';
export const MARQUEE_LIGHT = { radius: 10, intensity: 23 };
export const NAMEPLATE_LIGHT = { radius: 6.5, intensity: 12 };
