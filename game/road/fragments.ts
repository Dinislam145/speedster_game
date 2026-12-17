import { STREAM } from './config.js';
import type { RoadProfile } from './profile.js';
import type { RoadFragment, RoadReader } from './types.js';

export function roadWindow(profile: RoadProfile, distance: number) {
    const tile = profile.fragmentLength;
    const from = Math.floor((distance - STREAM.behind) / tile) * tile;
    const goal = distance + STREAM.forward;
    return { from, goal, through: goal + tile };
}

export function fragmentAt(road: RoadReader, start: number): RoadFragment {
    const section = road.sectionFor(start);
    const tile = Math.floor(start / road.profile.fragmentLength);
    const end = Math.min(section.end, (tile + 1) * road.profile.fragmentLength);
    return { section, start, end, tile };
}

// Advance the prepared interval by at most one fragment per ordinary step.
// Simulation uses the same exclusive limit even when no scene is attached.
export function prepareWindow(road: RoadReader, { from, goal }: ReturnType<typeof roadWindow>, previousEnd?: number) {
    let end = previousEnd ?? from;
    while (end < goal) {
        end = fragmentAt(road, end).end;
        if (previousEnd !== undefined) break;
    }
    return { from, end };
}
