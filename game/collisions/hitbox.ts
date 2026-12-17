import { CRAFT_BODY } from '../player/config.js';
import type { RoadPose } from '../road/types.js';
import { CRAFT_HITBOX_FRONT_TRIM, CRAFT_HITBOX_REAR_TRIM, CRAFT_HITBOX_SIDE_TRIM } from './config.js';

export type RoadHitbox = RoadPose & { halfWidth: number; halfLength: number };
export type CraftHitbox = RoadHitbox & { yaw: 0 };

export function craftHitbox(x: number): CraftHitbox {
    const centerShift = (CRAFT_HITBOX_FRONT_TRIM - CRAFT_HITBOX_REAR_TRIM) / 2;
    const lengthTrim = CRAFT_HITBOX_FRONT_TRIM + CRAFT_HITBOX_REAR_TRIM;
    return {
        x,
        // The nose points toward negative Z, so trimming the front shifts the center toward positive Z.
        z: centerShift,
        yaw: 0,
        halfWidth: CRAFT_BODY.halfWidth - CRAFT_HITBOX_SIDE_TRIM,
        halfLength: CRAFT_BODY.halfLength - lengthTrim / 2,
    };
}
