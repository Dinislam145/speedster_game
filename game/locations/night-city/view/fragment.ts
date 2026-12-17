import { CURB, GAP_FENCE_HEIGHT, GAP_FENCE_TINT, GAP_FENCE_EMISSIVE, GAP_GROUND_Y } from '../data/layout.js';
import { ROAD_STREETLIGHT } from '../data/lights.js';
import { game } from '../../../engine.js';
import type { FragmentView, FragmentViewContext } from '../../../world/fragment-view.js';
import type { StreetItem } from '../generation/fragment.js';
import { renderBuilding } from './buildings.js';
import { renderModel, renderProp } from './props.js';
import { renderBridge, renderRoadside } from './roadside.js';
import { defineGapFence } from './meshes.js';

function lamp(fragment: FragmentView, { pool }: FragmentViewContext,
    { at, side }: Extract<StreetItem, { kind: 'lamp' }>) {
    const { fixtureColor, light } = ROAD_STREETLIGHT;
    const piece = pool.take('road-streetlight', id => [
        game.spawn({ id, mesh: 'night-road-streetlight-fixture', y: CURB, color: fixtureColor, emissive: 0.25 }),
        game.spawn({ id: id + '-lens', mesh: 'night-road-streetlight-lens', y: CURB, color: light.color, unlit: true }),
    ]);
    const lamps = piece.lights ??= [{
        obj: game.lights.add({ id: piece.parts[0].id + '-lamp', ...light, tags: ['light', 'road-light'] }),
        spec: light,
    }];
    lamps[0].obj.light3d.on = 1;
    Object.assign(piece, { x: at.x, z: at.z, yaw: at.heading + side * Math.PI / 2, fresh: true });
    for (const part of piece.parts) part.visible = true;
    fragment.pieces.push(piece);
}

function fence(fragment: FragmentView, { pool }: FragmentViewContext,
    { index, side, span, at }: Extract<StreetItem, { kind: 'fence' }>) {
    const { slot } = fragment;
    const mesh = 'gap-fence-' + slot + '-' + side + '-' + index;
    defineGapFence(mesh, span, GAP_FENCE_HEIGHT);
    const piece = pool.take(mesh, id => [game.spawn({
        id, mesh, rough: 0.88, emissive: GAP_FENCE_EMISSIVE, tags: ['street-prop', 'gap-fence'],
    })]);
    Object.assign(piece, { x: at.x, z: at.z, yaw: at.heading + Math.PI / 2, fresh: true });
    const obj = piece.parts[0];
    obj.visible = true;
    obj.y = GAP_GROUND_Y;
    obj.tint = GAP_FENCE_TINT;
    fragment.pieces.push(piece);
}

export function renderStreet(fragment: FragmentView, context: FragmentViewContext, items: readonly StreetItem[]) {
    renderRoadside(fragment, context);
    for (const item of items) {
        switch (item.kind) {
            case 'lamp': lamp(fragment, context, item); break;
            case 'fence': fence(fragment, context, item); break;
            case 'building': renderBuilding(fragment, context, item.building); break;
            case 'prop': renderProp(fragment, context, item); break;
            case 'bridge': renderBridge(fragment, context); break;
            case 'lanterns':
                for (const part of item.parts) renderModel(fragment, context, part);
                break;
        }
    }
}
