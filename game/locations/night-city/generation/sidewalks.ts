import { type District } from '../data/districts.js';
import { type Placement, BIN_DEPTH, BAG_SLOTS, GROUPS, type Group, DISTRICT_GROUPS } from '../data/props.js';
import { routeHash } from '../../../utils/hash.js';

export function refuse(seed: number, along: number, depth: number, minimum = 1): Placement[] {
    const hand = (seed & 1) ? 1 : -1;
    const count = minimum + (seed >>> 1) % (4 - minimum);
    return [
        { ...GROUPS.refuse[0], along, depth },
        ...BAG_SLOTS.slice(0, count).map(bag => ({
            ...GROUPS.bags[0], along: along + hand * bag.along, depth: depth + bag.depth, turn: hand * bag.turn,
        })),
    ];
}

export function streetGroup(district: District, seed: number, garage: boolean, lotWidth: number): Placement[] {
    if (!lotWidth || garage) return [];
    const layout = DISTRICT_GROUPS[district];
    const placements: Placement[] = [];
    const hand = (routeHash(seed + 81) & 1) ? 1 : -1;
    const pick = (choices: Group[], salt: number) => choices[routeHash(seed + salt) % choices.length];
    function place(group: Group, at: number, facing = 1) {
        if (group === 'refuse') {
            placements.push(...refuse(routeHash(seed + facing), hand * at, BIN_DEPTH));
            return;
        }
        for (const prop of GROUPS[group] as Placement[]) {
            placements.push({ ...prop, along: hand * (at + facing * (prop.along ?? 0)) });
        }
    }

    const bay = Math.min(3.55, lotWidth * 0.25);
    const main = pick(layout.primary, 59);
    place(main, bay);
    const options = layout.opposite.filter(group => group !== main);
    place(pick(options, 13), -bay, -1);
    if (district === 'retail' && lotWidth > 9 && routeHash(seed + 31) % 3 === 0)
        place('pharmacy', -bay, -1);
    return placements;
}
