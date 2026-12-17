import type { SurfaceStyle } from '../road/view/road-renderer.js';
import { game } from '../engine.js';
import type { RoadFragment, RoadSample, RoadReader } from '../road/types.js';
import type { InstancePool, Piece } from './instance-pool.js';
import type { StripBuilder } from '../road/view/road-mesh.js';

export type FragmentView = RoadFragment & { slot: number; pieces: Piece[] };

export interface FragmentViewContext {
    pool: InstancePool;
    road: RoadReader;
    origin: RoadSample;
    next: RoadFragment;
    strip: StripBuilder;
}

export function addSurface(fragment: FragmentView, context: FragmentViewContext,
    mesh: string, style: SurfaceStyle, yaw = 0) {
    const { pool, origin } = context;
    const { lit = false, emissive = 0, rough = 0.92 } = style;
    const piece = pool.take(mesh, id => [game.spawn({ id, mesh, unlit: !lit, emissive, rough })]);
    Object.assign(piece, { x: origin.x, z: origin.z, yaw, fresh: true,
        textures: style.frames, thresholds: style.thresholds });
    const obj = piece.parts[0];
    obj.visible = true;
    obj.tint = style.color;
    obj.frame = style.frames?.[0] ?? game.assets.frame('white').index;
    fragment.pieces.push(piece);
    return obj;
}
