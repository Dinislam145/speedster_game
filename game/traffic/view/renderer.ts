import { game } from '../../engine.js';
import { routeHash } from '../../utils/hash.js';
import type { CarState } from '../simulation.js';

const HOVER_CLEARANCE = 0.30;
const HOVER_AMPLITUDE = 0.10;
const HOVER_MIN_HZ = 0.4;
const HOVER_MAX_HZ = 0.65;
const TAU = 2 * Math.PI;
const UINT32_RANGE = 0x1_0000_0000;
const SHADOW_Y = 0.017;

function spawnTrafficCar(key: string, slot: number, seed: number) {
    const id = 'npc-' + slot;
    const { x, y, z } = game.modelFiles.get(key)!.size;
    const baseY = HOVER_CLEARANCE + y / 2;
    const model = game.modelFiles.spawn(key, {
        id, tags: ['npc-car'], size: Math.max(x, y, z), y: baseY,
    });
    const shadow = game.spawn({
        id: id + '-shadow', mesh: 'cylinder', y: SHADOW_Y,
        size: [x * 0.84, 0.008, z * 0.88],
        color: '#060c18', alpha: 0.62, unlit: true,
    });
    const hash = routeHash(seed ^ slot);
    const phase = TAU * (hash / UINT32_RANGE);
    const variation = routeHash(hash ^ 0x85ebca6b) / UINT32_RANGE;
    const angularSpeed = TAU * (HOVER_MIN_HZ + variation * (HOVER_MAX_HZ - HOVER_MIN_HZ));
    return { model, shadow, baseY, phase, angularSpeed };
}

export function createTrafficView(seed: number) {
    const active = new Map<number, ReturnType<typeof spawnTrafficCar>>();
    return (cars: readonly CarState[], elapsed: number, jumped: boolean) => {
        const present = new Set<number>();
        for (const { slot, key, hitbox } of cars) {
            present.add(slot);
            const cached = active.get(slot);
            const car = cached ?? spawnTrafficCar(key, slot, seed);
            if (!cached) active.set(slot, car);
            const { model, shadow, baseY, phase, angularSpeed } = car;
            model.x = shadow.x = hitbox.x;
            model.z = shadow.z = hitbox.z;
            model.yaw = shadow.rot = hitbox.yaw;
            model.y = baseY + HOVER_AMPLITUDE * Math.sin(elapsed * angularSpeed + phase);
            if (jumped || !cached) {
                for (const part of model.parts) part.snap();
                shadow.snap();
            }
        }
        for (const [id, { model, shadow }] of active) {
            if (present.has(id)) continue;
            model.kill();
            shadow.kill();
            active.delete(id);
        }
    };
}
