import { type District } from '../data/districts.js';
import { LOT_GAP, MIN_LOT_SCALE, NIGHT_ROWS, BACKGROUND_BUILDING_SIDE } from '../data/buildings.js';
import { WALK } from '../data/layout.js';
import { DOOR_LIGHTS, NAMES, SIGN_COUNTS } from '../data/signs.js';
import type { Catalog } from '../data/catalog.js';
import { routeHash } from '../../../utils/hash.js';
import { offsetAt } from '../../../road/coordinates.js';
import type { RoadProfile } from '../../../road/profile.js';
import { garageContents } from './garages.js';
import { tower, type frontageLot } from './lots.js';

export function facadePosition(at: { x: number; z: number; yaw: number; scale: number }) {
    const cos = Math.cos(at.yaw), sin = Math.sin(at.yaw);
    return (x: number, z: number) => ({
        x: at.x + (x * cos - z * sin) * at.scale,
        z: at.z + (x * sin + z * cos) * at.scale,
    });
}

export function buildings(lot: ReturnType<typeof frontageLot>, catalog: Catalog, profile: RoadProfile,
    district: District, length: number, side: number) {
    const { origin, seed, tileSeed } = lot;
    const rows = [];
    for (const [row, layout] of NIGHT_ROWS.entries()) {
        if (row !== 0 && side !== BACKGROUND_BUILDING_SIDE) continue;
        const key = row === 0 ? lot.key : tower(routeHash(seed + row));
        const size = catalog.get(key)!.size;
        const setback = profile.halfWidth + WALK + layout.offset;
        // On the inside of a bend, successive lots are closer than their road centres.
        const innerEdge = setback + size.z * layout.scale;
        const room = length * (1 - innerEdge / profile.minRadius) - LOT_GAP;
        const scale = row === 0 ? lot.scale : Math.min(layout.scale, room / size.x);
        if (scale < MIN_LOT_SCALE) continue;
        const offset = side * (setback + size.z * scale / 2);
        const pose = { ...offsetAt(origin, offset), yaw: origin.heading + side * Math.PI / 2, scale };
        const garage = row === 0 && key.startsWith('depot_');
        const contents = garage
            ? garageContents(key, catalog, seed, side, scale, facadePosition(pose), pose.yaw)
            : [];
        const shopColor = DOOR_LIGHTS[routeHash(seed ^ 0x85ebca6b) % DOOR_LIGHTS.length];
        const sign = (routeHash(tileSeed ^ 0xb7e15162) % NAMES.length + (side > 0 ? 1 : 0)) % NAMES.length;
        const signCount = district === 'retail' || seed % 4 === 0 ? 1 + seed % SIGN_COUNTS[district] : 0;
        rows.push({ ...pose, key, size, row, side, garage, contents, shopColor, sign, signCount,
            windowPattern: seed >>> 16, windowColor: routeHash(seed + row * 47),
            signHeight: 5.9 + (seed >>> 14) % 3 });
    }
    return rows;
}

export type BuildingPlan = ReturnType<typeof buildings>[number];
