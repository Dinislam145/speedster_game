import { type District } from '../data/districts.js';
import { GARAGES, TOWERS, FRONTAGES, type Building, LOT_GAP, MIN_LOT_SCALE } from '../data/buildings.js';
import { WALK } from '../data/layout.js';
import { routeHash } from '../../../utils/hash.js';
import { sampleSection } from '../../../road/sampler.js';
import type { RoadFragment } from '../../../road/types.js';
import type { RoadProfile } from '../../../road/profile.js';
import type { Catalog } from '../data/catalog.js';
import type { createDistricts } from './districts.js';

export function frontage(district: District, seed: number): Building {
    const choices = FRONTAGES[district];
    const key = choices[seed % choices.length];
    return key === 'garage' ? GARAGES[(seed >>> 8) % GARAGES.length] : key;
}
export function tower(seed: number): Building {
    return TOWERS[seed % TOWERS.length];
}

export function fragmentSeed(seed: number, tile: number) {
    return routeHash(seed ^ Math.imul(tile, 0x1b873593));
}

export function frontageLot(fragment: RoadFragment, side: number, profile: RoadProfile,
    districts: ReturnType<typeof createDistricts>, catalog: Catalog) {
    const { section, start, end, tile } = fragment;
    const environment = districts(section.id);
    const centre = (start + end) / 2;
    const origin = sampleSection(section, centre);
    const tileSeed = fragmentSeed(environment.seed, tile);
    const seed = routeHash(tileSeed ^ Math.imul(side, 0x27d4eb2d));
    const key = frontage(environment.district, seed);
    const size = catalog.get(key)!.size;
    const innerEdge = profile.halfWidth + WALK + size.z;
    const roadToLot = 1 - innerEdge / profile.minRadius;
    const scale = Math.min(1, ((end - start) * roadToLot - LOT_GAP) / size.x);
    const halfWidth = scale >= MIN_LOT_SCALE ? size.x * scale / (2 * roadToLot) : 0;
    return { tileSeed, centre, origin, seed, key, scale, halfWidth, wallHalfWidth: size.x * scale / 2 };
}
