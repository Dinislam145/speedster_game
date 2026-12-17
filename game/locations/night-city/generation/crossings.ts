import { type District } from '../data/districts.js';
import { LANTERNS, LANTERN_HEIGHT } from '../data/props.js';
import { mod } from '../../../utils/math.js';
import { routeHash } from '../../../utils/hash.js';
import type { Point } from '../../../road/types.js';

export function crossing(frontages: number, length: number, tile: number, tileSeed: number, district: District) {
    if (frontages !== 2 || length < 18) return;
    if (mod(tile, 9) === 4) return 'bridge';
    if (district === 'retail' && routeHash(tileSeed + 37) % 3 !== 0) return 'lanterns';
}

export function strand(from: Point, to: Point, modelWidth: number, height = LANTERN_HEIGHT) {
    const dx = to.x - from.x, dz = to.z - from.z;
    const span = Math.hypot(dx, dz);
    const count = Math.max(1, Math.round(span / modelWidth));
    const yaw = Math.atan2(dz, dx);
    return Array.from({ length: count }, (_, i) => {
        const t = (i + 0.5) / count;
        return { model: LANTERNS, x: from.x + t * dx, z: from.z + t * dz,
            yaw, floor: 0, width: span / count, centreY: height };
    });
}
