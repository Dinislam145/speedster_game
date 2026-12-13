import { CRAFT_BODY } from './drive-profile.js';
import { ROAD_WIDTH, routeHash } from './route.js';

export const LANES = [-1, 0, 1] as const;
export const LANE_WIDTH = ROAD_WIDTH / LANES.length;
export type Lane = (typeof LANES)[number];

const MIN_RUN = 5;
const MAX_RUN = 25;
const MAX_RUNS_PER_LANE = 2;
const MAX_DISTANCE_PER_LANE = 35;
const METERS_PER_WEIGHT = 1;
const CHANGE_LENGTH = 0.5 * (2 * CRAFT_BODY.halfLength);

export type SafeSegment = { from: number; to: number; lane: Lane; nextLane: Lane };

export function safeRoute(seed: number) {
    const segments: SafeSegment[] = [];
    const lastRunEnd: Record<Lane, number> = { [-1]: 0, 0: 0, 1: 0 };
    let lane: Lane = 0;
    let distance = 0;
    let runIndex = 0;
    let runsInLane = 0;
    let distanceInLane = 0;

    return (from: number, to: number): SafeSegment[] => {
        if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
        while (distance <= to) {
            const hash = routeHash(seed ^ Math.imul(++runIndex, 0x7feb352d));
            const maxRun = Math.min(MAX_RUN, MAX_DISTANCE_PER_LANE - distanceInLane);
            const length = MIN_RUN + hash % (maxRun - MIN_RUN + 1);
            const end = distance + length;
            segments.push({ from: distance, to: end, lane, nextLane: lane });
            distance = end;
            lastRunEnd[lane] = end;
            runsInLane++;
            distanceInLane += length;

            const canStay = runsInLane < MAX_RUNS_PER_LANE &&
                distanceInLane + MIN_RUN <= MAX_DISTANCE_PER_LANE;
            const choices = canStay ? LANES : LANES.filter(other => other !== lane);
            const weights = choices.map(other => 1 + (distance - lastRunEnd[other]) / METERS_PER_WEIGHT);
            const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
            const roll = routeHash(hash ^ 0x85ebca6b) / 0x1_0000_0000;
            let cumulativeWeight = 0;
            const targetLane = choices.find((_, index) => {
                cumulativeWeight += weights[index];
                return roll < cumulativeWeight / totalWeight;
            })!;
            if (lane !== targetLane) {
                runsInLane = 0;
                distanceInLane = 0;
            }
            while (lane !== targetLane) {
                const nextLane = LANES[lane + 1 + Math.sign(targetLane - lane)];
                const transitionEnd = distance + CHANGE_LENGTH;
                segments.push({ from: distance, to: transitionEnd, lane, nextLane });
                distance = transitionEnd;
                lane = nextLane;
            }
        }
        let first = 0;
        let last = segments.length;
        while (first < last) {
            const middle = (first + last) >>> 1;
            if (segments[middle].to < from) first = middle + 1;
            else last = middle;
        }
        const result: SafeSegment[] = [];
        for (let index = first; index < segments.length && segments[index].from <= to; index++) {
            result.push(segments[index]);
        }
        return result;
    };
}

export function safeAcross(segment: SafeSegment, distance: number): number {
    const progress = (distance - segment.from) / (segment.to - segment.from);
    return LANE_WIDTH * (segment.lane + (segment.nextLane - segment.lane) * progress);
}
