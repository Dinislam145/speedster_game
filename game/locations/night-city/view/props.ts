import { type PropLight, type Glow } from '../data/props.js';
import { PROP_SPILL_LAYER_HEIGHT, PROP_LIGHT_GAIN } from '../data/lights.js';
import { game } from '../../../engine.js';
import type { FragmentView, FragmentViewContext } from '../../../world/fragment-view.js';
import type { StreetItem } from '../generation/fragment.js';

export function renderModel(fragment: FragmentView, { pool }: FragmentViewContext, itemPlan: {
    model: string; x: number; z: number; yaw: number; floor: number;
    width?: number; centreY?: number; garage?: boolean; lights?: PropLight[]; glow?: Glow[];
}) {
    const { model, x, z, yaw, floor, width, centreY, garage, lights, glow } = itemPlan;
    const definition = game.modelFiles.get(model)!;
    const size = definition.size;
    const span = Math.max(size.x, size.y, size.z);
    // The key carries the lamps and the burning parts, so a lit prop never
    // reuses a dark piece.
    const key = (garage ? 'garage-' : '') + model +
        (lights?.length ? '|' + lights.map(light => light.color + ':' + light.radius).join(',') : '') +
        (glow?.length ? '|' + glow.map(part => part.part + ':' + part.color).join(',') : '');
    const item = pool.take(key, id => game.modelFiles.spawn(model, {
        id, size: span, tags: garage ? ['street-prop', 'garage-prop'] : ['street-prop'],
    }).parts);
    Object.assign(item, { x, z, yaw, fresh: true });
    const centre = centreY ?? floor + size.y / 2;
    for (const [index, part] of item.parts.entries()) {
        part.y = centre;
        part.sx = width === undefined ? span : (span * width) / size.x;
        part.visible = true;
        if (!glow?.length) continue;
        // A handle wears the model part of the same index; its material name
        // says which surface burns, and the tint gives that burn its colour.
        const name = (game.world3d.materialAt(definition.parts[index].material)?.name ?? '').toLowerCase();
        const burn = glow.find(piece => name.includes(piece.part));
        if (burn) part.tint = burn.color;
    }
    // Allocate lamps once and keep their offsets relative to the model.
    if (!item.lights)
        item.lights = (lights ?? []).map(light => ({
            obj: game.lights.add({
                id: 'night-' + model + '-lamp',
                radius: light.radius,
                color: light.color,
                intensity: light.intensity * PROP_LIGHT_GAIN,
                cone: light.cone,
                innerCone: light.innerCone,
                pitch: light.pitch,
            }),
            spec: light,
        }));
    for (const [index, placed] of item.lights.entries()) {
        const light = lights?.[index];
        if (!light) {
            placed.obj.light3d.on = 0;
            continue;
        }
        placed.spec = light;
        placed.obj.light3d.on = 1;
    }
    fragment.pieces.push(item);
}

export function renderProp(fragment: FragmentView, context: FragmentViewContext,
    { prop, at, yaw, floor }: Extract<StreetItem, { kind: 'prop' }>) {
    const { pool } = context;
    renderModel(fragment, context, { ...prop, ...at, yaw, floor });
    if (!prop.spill || PROP_LIGHT_GAIN <= 0) return;
    const { color, width, length, forward = 0, alpha } = prop.spill;
    const spill = pool.take('prop-light-spill', id => [game.spawn({
        id, mesh: 'plane', texture: 'night-prop-spill', unlit: true, alpha,
    })]);
    Object.assign(spill, {
        x: at.x - forward * Math.sin(yaw),
        z: at.z + forward * Math.cos(yaw),
        yaw,
        fresh: true,
    });
    const patch = spill.parts[0];
    patch.y = floor + PROP_SPILL_LAYER_HEIGHT;
    patch.sx = width;
    patch.sz = length;
    patch.tint = color;
    patch.alpha = Math.min(1, alpha * PROP_LIGHT_GAIN);
    patch.visible = true;
    fragment.pieces.push(spill);
}
