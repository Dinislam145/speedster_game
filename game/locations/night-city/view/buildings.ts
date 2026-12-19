import { type Building } from '../data/buildings.js';
import { FACADE_FILL, MARQUEE_TINT, NAMEPLATE_TINT, MARQUEE_LIGHT, NAMEPLATE_LIGHT } from '../data/lights.js';
import { PAVING_LOD_DISTANCES } from '../data/road-style.js';
import { NEON, NAMES, SIGN_LOD_DISTANCES } from '../data/signs.js';
import { game } from '../../../engine.js';
import type { FragmentView, FragmentViewContext } from '../../../world/fragment-view.js';
import type { Parts, Piece } from '../../../world/instance-pool.js';
import { facadePosition, type BuildingPlan } from '../generation/buildings.js';
import { facadeLights } from './facade-lights.js';
import { renderModel } from './props.js';
import { defineWindowSpill } from './reflections.js';
import { streetFrames, signFrames } from './textures.js';

// Materials outlive the scene. Registering the same name again replaces its ID.
const facadeMaterials = new Map<number, number>();

function facadeMaterial(sourceId: number): number {
    const cached = facadeMaterials.get(sourceId);
    if (cached !== undefined) return cached;

    const original = game.world3d.materialAt(sourceId)!;
    const material = game.world3d.material({
        ...original,
        name: 'night-facade/' + original.name,
        emissive: original.emissive + FACADE_FILL,
    });
    facadeMaterials.set(sourceId, material);
    return material;
}

function spawnNightBuilding(key: Building, id: string): Parts {
    const model = game.modelFiles.get(key)!;
    return model.parts.map((part, index) => {
        const obj = game.spawn({
            id: model.parts.length === 1 ? id : id + '#' + index,
            tags: ['building'],
            mesh: part.mesh,
            material: facadeMaterial(part.material),
            color: part.color,
            alpha: part.alpha,
        });
        obj.frame = part.frame;
        return obj;
    });
}

export function renderBuilding(fragment: FragmentView, context: FragmentViewContext, plan: BuildingPlan) {
    const { key, scale, size, row, side, sign, shopColor, signCount: count } = plan;
    const { pool, origin } = context;
    const { start, end, slot } = fragment;
    const piece = pool.take(key, id => spawnNightBuilding(key, id));
    Object.assign(piece, { x: plan.x, z: plan.z, yaw: plan.yaw, fresh: true });
    for (const part of piece.parts) {
        part.visible = true;
        part.y = size.y * scale / 2 - 0.02;
        part.sx = part.sy = part.sz = Math.max(size.x, size.y, size.z) * scale;
    }
    fragment.pieces.push(piece);
    const lights = facadeLights(key);
    const fit = game.modelFiles.get(key)!.fit;
    const position = facadePosition(plan);
    function detail(mesh: string, name: string, x: number, y: number, z: number,
        w: number, h: number, d: number, color: string, frames?: number[], thresholds?: number[], yaw = 0) {
        const item = pool.take(name + '-' + mesh, id => [game.spawn({ id, mesh, unlit: true })]);
        Object.assign(item, position(x, z), { yaw: piece.yaw + yaw, textures: frames, thresholds, fresh: true });
        const obj = item.parts[0];
        obj.visible = true;
        obj.y = y * scale - 0.02;
        obj.sx = w * scale;
        obj.sy = h * scale;
        obj.sz = d * scale;
        obj.tint = color;
        obj.frame = frames?.[0] ?? game.assets.frame('white').index;
        fragment.pieces.push(item);
        return item;
    }
    const windowPattern = lights.windows[plan.windowPattern % lights.windows.length];
    const windowMesh = windowPattern[plan.windowColor % windowPattern.length];
    detail(windowMesh, 'windows', -fit.cx, 0, -fit.cz, 1, 1, 1,
        '#ffffff', [game.assets.frame('night-window-glow').index]);
    if (row !== 0) return;
    for (const prop of plan.contents) renderModel(fragment, context, prop);
    if (lights.entry) {
        detail(lights.entry, 'storefront', -fit.cx, 0, -fit.cz, 1, 1, 1,
            shopColor, [game.assets.frame('night-store-glow').index]);
        const mesh = defineWindowSpill(context.road.profile.halfWidth, fragment, side, (start + end) / 2, origin);
        const spill = pool.take('window-spill-' + slot + '-' + side, id => [game.spawn({
            id, mesh, unlit: true, alpha: 0.22,
        })]);
        Object.assign(spill, { x: origin.x, z: origin.z, yaw: 0, fresh: true });
        const obj = spill.parts[0];
        obj.visible = true;
        obj.tint = shopColor;
        obj.frame = game.assets.frame('night-window-spill').index;
        fragment.pieces.push(spill);
    }
    const front = size.z / 2;
    const nameFrames = streetFrames.get('night-shop-name-' + sign);
    function lightSign(item: Piece, color: string, settings: { radius: number; intensity: number }) {
        const face = item.parts[0];
        const lamp = item.light ??= game.lights.add({ id: face.id + '-neon', follow: face, ...settings });
        lamp.light3d.color = color;
        lamp.light3d.on = 1;
    }
    const nameplate = detail('quad', 'shop-name', 0, key === 'spire' ? 3.1 : 3.85, front + 0.04,
        Math.min(size.x * 0.39, 5.1), 0.54, 1, NAMEPLATE_TINT,
        nameFrames, PAVING_LOD_DISTANCES);
    lightSign(nameplate, NEON[sign], NAMEPLATE_LIGHT);
    for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * size.x * 0.28;
        const style = (sign + i) % NAMES.length;
        const marquee = detail('night-sign-box', 'marquee', x, plan.signHeight, front + 0.58,
            1.24, 4.4 - i * 0.5, 0.2, MARQUEE_TINT, signFrames[style],
            SIGN_LOD_DISTANCES, side * Math.PI / 2);
        lightSign(marquee, NEON[style], MARQUEE_LIGHT);
    }
}
