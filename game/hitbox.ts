import { CRAFT_BODY } from './drive-profile.js';

const CRAFT_HITBOX_FRONT_TRIM = 1;
const CRAFT_HITBOX_REAR_TRIM = 0.2;
const CRAFT_HITBOX_SIDE_TRIM = 0.1;

export type RoadPose = { x: number; z: number; yaw: number };
export type RoadHitbox = RoadPose & { halfWidth: number; halfLength: number };
type CraftHitbox = RoadHitbox & { yaw: 0 };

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

export function touchesCraft(craft: CraftHitbox, npc: RoadHitbox, fromX = craft.x): boolean {
    // The craft keeps its heading. A lateral move sweeps one wider rectangle.
    const dx = npc.x - (fromX + craft.x) / 2;
    const dz = npc.z - craft.z;
    const width = craft.halfWidth + Math.abs(craft.x - fromX) / 2;
    const length = craft.halfLength;
    const cos = Math.cos(npc.yaw);
    const sin = Math.sin(npc.yaw);
    const absCos = Math.abs(cos);
    const absSin = Math.abs(sin);

    // Project on the two road axes and the two rotated NPC axes.
    return Math.abs(dx) <= width + npc.halfWidth * absCos + npc.halfLength * absSin
        && Math.abs(dz) <= length + npc.halfWidth * absSin + npc.halfLength * absCos
        && Math.abs(dx * cos + dz * sin) <= npc.halfWidth + width * absCos + length * absSin
        && Math.abs(-dx * sin + dz * cos) <= npc.halfLength + width * absSin + length * absCos;
}
