import { routeHash } from '../utils/hash.js';
import { SAFE_ROUTE, type SafeRouteConfig } from './config.js';
import { laneIndex, laneChanges, type Lane } from './lanes.js';
import type { RoadProfile } from './profile.js';

export type SafeSegment = { from: number; to: number; lane: Lane; nextLane: Lane };

export type SafeRoute = (from: number, to: number) => SafeSegment[];

export function createSafeRoute(seed: number, profile: RoadProfile, config: SafeRouteConfig = SAFE_ROUTE) {
    const { lanes } = profile;
    const segments: SafeSegment[] = [];
    const lastRunEnd = lanes.map(() => 0);
    let lane: Lane = profile.centerLane;
    let distance = 0;
    let runIndex = 0;
    let runsInLane = 0;
    let distanceInLane = 0;

    function query(from: number, to: number): SafeSegment[] {
        if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
        while (distance <= to) {
            const hash = routeHash(seed ^ Math.imul(++runIndex, 0x7feb352d));
            const maxRun = Math.min(config.maxRun, config.maxDistancePerLane - distanceInLane);
            const length = config.minRun + hash % (maxRun - config.minRun + 1);
            const end = distance + length;
            segments.push({ from: distance, to: end, lane, nextLane: lane });
            distance = end;
            lastRunEnd[laneIndex(profile, lane)] = end;
            runsInLane++;
            distanceInLane += length;

            const canStay = runsInLane < config.maxRunsPerLane &&
                distanceInLane + config.minRun <= config.maxDistancePerLane;
            const choices = canStay ? lanes : lanes.filter(other => other !== lane);
            const weights = choices.map(other => 1 + (distance - lastRunEnd[laneIndex(profile, other)]) / config.metersPerWeight);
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
            for (const nextLane of laneChanges(profile, lane, targetLane)) {
                const transitionEnd = distance + config.changeLength;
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
    }

    // Only the live simulation prunes. A rewind restarts planning from the original seed.
    function discardBefore(from: number) {
        let count = 0;
        while (count < segments.length && segments[count].to < from) count++;
        if (count) segments.splice(0, count);
    }

    return Object.assign(query, { discardBefore });
}

export function safeAcross(profile: RoadProfile, segment: SafeSegment, distance: number): number {
    const progress = (distance - segment.from) / (segment.to - segment.from);
    return profile.laneWidth * (segment.lane + (segment.nextLane - segment.lane) * progress);
}
