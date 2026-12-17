import { WALK, CURB } from '../data/layout.js';
import { PAVING_LOD_DISTANCES, BRIDGE_LOD_DISTANCES, PAVING_SURFACE, CURB_SURFACE } from '../data/road-style.js';
import { game } from '../../../engine.js';
import { addSurface, type FragmentView, type FragmentViewContext } from '../../../world/fragment-view.js';
import { streetFrames } from './textures.js';

export function renderRoadside(fragment: FragmentView, context: FragmentViewContext) {
    const { strip, road: { profile: { halfWidth: edge } } } = context;
    const paving: number[] = [], lips: number[] = [], ground: number[] = [];
    strip(paving, -edge - WALK, CURB, -edge, CURB, 0, 1);
    strip(paving, edge, CURB, edge + WALK, CURB, 0, 1);
    strip(lips, -edge, CURB, -edge, 0, 1, 0);
    strip(lips, edge, 0, edge, CURB, -1, 0);
    strip(ground, -edge - 62, -0.02, -edge, -0.02, 0, 1);
    strip(ground, edge, -0.02, edge + 62, -0.02, 0, 1);
    for (const [name, data, style] of [
        ['paving', paving, { ...PAVING_SURFACE, color: '#c6c9d1',
            frames: streetFrames.get('night-paving'), thresholds: PAVING_LOD_DISTANCES }],
        ['curb', lips, { ...CURB_SURFACE, color: '#05070b' }],
        ['ground', ground, { color: '#020305' }],
    ] as const) {
        const mesh = 'night-' + name + fragment.slot;
        game.world3d.defineMesh(mesh, new Float32Array(data));
        addSurface(fragment, context, mesh, style);
    }
}

export function renderBridge(fragment: FragmentView, context: FragmentViewContext) {
    const obj = addSurface(fragment, context, 'night-crossing-shell', {
        color: '#101218', frames: streetFrames.get('night-crossing'), thresholds: BRIDGE_LOD_DISTANCES,
    }, context.origin.heading);
    obj.y = 8.6;
    obj.sx = context.road.profile.width + 11;
    obj.sy = 1.6;
    obj.sz = 1.8;
}
