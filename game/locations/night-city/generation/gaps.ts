import {
    type Placement, TREE_SPILL, MIN_BIN_GAP, MIN_DOUBLE_BIN_GAP, MIN_PARK_GAP,
    MIN_DOUBLE_BENCH_GAP, PARK_BENCH_DEPTH, PARK_TREE_DEPTH, PARK_BENCH_SPACING, GAP_FLOOR,
    GAP_PATH_MODEL, GAP_PATH_DEPTHS, GAP_PATH_ACROSS, GAP_COLUMN, GAP_TREE_INSET,
    GAP_TREE_TURNS, GAP_BENCH_INSET, GAP_BENCH_TURN, GAP_BENCH_MIN_WIDTH, GAP_YARD_DEPTHS,
    GROUPS,
} from '../data/props.js';
import { routeHash } from '../../../utils/hash.js';
import { refuse } from './sidewalks.js';

export function streetGap(industrial: boolean, seed: number, width: number): Placement[] {
    if (industrial) {
        if (width < MIN_BIN_GAP) return [];
        if (width < MIN_DOUBLE_BIN_GAP) return refuse(seed, 0, -0.65, 2);
        return [
            ...refuse(seed, -width * 0.25, -0.65, 2),
            ...refuse(routeHash(seed), width * 0.25, -1.6, 2),
            { ...GROUPS.delivery[0], depth: -1.95 },
        ];
    }
    if (width < MIN_PARK_GAP) return width >= MIN_BIN_GAP ? GROUPS.greenery : [];
    const benches = width < MIN_DOUBLE_BENCH_GAP ? [0] : [-PARK_BENCH_SPACING / 2, PARK_BENCH_SPACING / 2];
    return [
        { ...GROUPS.paving[0], width: Math.min(width, 9) },
        { ...GROUPS.tree[0], depth: PARK_TREE_DEPTH, turn: (seed % 8) * Math.PI / 4 },
        ...benches.flatMap(at => GROUPS.rest.map(prop => ({
            ...prop, along: at + (prop.along ?? 0), depth: PARK_BENCH_DEPTH,
        }))),
    ];
}

// A park alley: a paved path down the middle, flowering trees alternating sides,
// benches and planters facing it from the walls, band after band into the lot.
export function parkGap(seed: number, width: number): Placement[] {
    const placements: Placement[] = [];
    const columns = Math.max(1, Math.round(width / GAP_COLUMN));
    const columnWidth = width / columns;
    const rim = Math.max(0, width / 2 - GAP_TREE_INSET);
    for (const [band, depth] of GAP_PATH_DEPTHS.entries()) {
        const row = routeHash(seed + band * 131);
        for (let column = 0; column < columns; column++) {
            placements.push({
                model: GAP_PATH_MODEL,
                along: -width / 2 + (column + 0.5) * columnWidth,
                depth,
                base: GAP_FLOOR,
                width: Math.min(GAP_PATH_ACROSS, columnWidth - 0.1),
            });
        }
        // Sakura, one per column in a staggered grid, every tree turned differently.
        const tree = (along: number) => placements.push({
            model: 'flowering-street-tree',
            along,
            depth: depth + 0.4,
            base: GAP_FLOOR,
            turn: (routeHash(row + Math.round(along * 10)) % GAP_TREE_TURNS) * Math.PI / GAP_TREE_TURNS,
            spill: TREE_SPILL,
        });
        if (columns === 1) tree((row & 1 ? 1 : -1) * rim * (0.75 + ((row >>> 8) % 25) / 100));
        else for (let column = 0; column < columns; column++) {
            if ((column + band) % 2) continue;
            tree(-width / 2 + (column + 0.5) * columnWidth);
        }
        if (width < GAP_BENCH_MIN_WIDTH || band % 2 !== 0) continue;
        // Benches stand along both walls, turned to face the middle of the alley.
        for (const wall of [-1, 1]) {
            const along = wall * (width / 2 - GAP_BENCH_INSET);
            placements.push({
                model: 'slatted-bench', along, depth: depth + 0.9, base: GAP_FLOOR,
                turn: wall * GAP_BENCH_TURN,
            });
            placements.push({ model: 'leaf-planter', along, depth: depth - 0.9, base: GAP_FLOOR });
        }
    }
    return placements;
}

// A service yard: crates, bins and bags between the sidewalk and the fences that
// close the alley off.
export function serviceGap(seed: number, width: number): Placement[] {
    if (width < MIN_BIN_GAP) return [];
    const row = routeHash(seed + 613);
    const hand = row & 1 ? 1 : -1;
    const along = Math.min(width / 4, 1.1);
    const [crates, bins] = GAP_YARD_DEPTHS;
    return [
        { model: 'delivery-crate', along: hand * along, depth: crates, base: GAP_FLOOR },
        { model: 'delivery-crate', along: hand * along, depth: crates, base: GAP_FLOOR + 0.4, turn: 0.18 },
        { model: 'delivery-crate', along: -hand * along, depth: bins + 0.5, base: GAP_FLOOR, turn: 0.35 },
        { model: 'recycling-bin', along: -hand * along, depth: bins, base: GAP_FLOOR },
        { model: 'tied-trash-bag', along: hand * along * 1.3, depth: bins + 0.9, base: GAP_FLOOR, turn: 0.4 },
        { model: 'tied-trash-bag', along: hand * along * 1.3 + 0.5, depth: bins + 1.1, base: GAP_FLOOR, turn: -0.5 },
    ];
}
