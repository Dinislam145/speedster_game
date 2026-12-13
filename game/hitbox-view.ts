import { game } from './engine.js';
import type { RoadHitbox } from './hitbox.js';

const HEIGHT = 0.055;
const THICKNESS = 0.02;
let visible = true;

export function toggleHitboxes(): boolean {
    visible = !visible;
    return visible;
}

export function spawnHitbox(id: string) {
    return game.spawn({
        id, tags: ['road-hitbox'], mesh: 'box', y: HEIGHT,
        tint: '#ff765d', unlit: true, alpha: 0.7,
    });
}

export function showHitbox(mesh: ReturnType<typeof spawnHitbox>, hitbox: RoadHitbox): void {
    mesh.visible = visible;
    mesh.sx = hitbox.halfWidth * 2;
    mesh.sy = THICKNESS;
    mesh.sz = hitbox.halfLength * 2;
    mesh.x = hitbox.x;
    mesh.z = hitbox.z;
    mesh.rot = hitbox.yaw;
    if (visible) mesh.snap();
}
