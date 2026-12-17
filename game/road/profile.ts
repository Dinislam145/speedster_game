import { DEFAULT_LANE_COUNT, MIN_LANE_COUNT, LANE_WIDTH, ROAD_GEOMETRY } from './config.js';

export interface RoadConfig {
    readonly laneCount?: number;
}

export type RoadProfile = ReturnType<typeof createRoadProfile>;

export function normalizeLaneCount(requested: unknown = DEFAULT_LANE_COUNT): number {
    if (typeof requested !== 'number' || !Number.isSafeInteger(requested)) {
        console.warn('Invalid laneCount, using default', requested);
        return DEFAULT_LANE_COUNT;
    }
    const count = Math.max(MIN_LANE_COUNT, requested);
    return count % 2 === 0 ? count + 1 : count;
}

export function createRoadProfile(config: RoadConfig = {}) {
    const laneCount = normalizeLaneCount(config.laneCount);
    const width = laneCount * LANE_WIDTH;
    const halfWidth = width / 2;
    if (halfWidth >= ROAD_GEOMETRY.minRadius) {
        throw new RangeError('laneCount ' + laneCount + ' puts the inner road edge at or beyond the turn centre');
    }
    const maxLane = (laneCount - 1) / 2;
    return Object.freeze({
        ...ROAD_GEOMETRY,
        laneCount, laneWidth: LANE_WIDTH, width, halfWidth, centerLane: 0,
        minLane: -maxLane, maxLane,
        lanes: Object.freeze(Array.from({ length: laneCount }, (_, index) => index - maxLane)),
    });
}
