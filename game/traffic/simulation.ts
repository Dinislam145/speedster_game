import type { DrivePace } from '../player/movement.js';
import { laneIndex } from '../road/lanes.js';
import type { RoadProfile } from '../road/profile.js';
import { createSafeRoute, type SafeSegment } from '../road/safe-route.js';
import type { RoadReader } from '../road/types.js';
import type { RoadHitbox } from '../collisions/hitbox.js';
import { NPC_BODIES } from './models.js';
import { RETIRE_DISTANCE } from './config.js';
import { planTraffic, positionAt, trafficAcross } from './planner.js';

export type CarState = { slot: number; key: string; hitbox: RoadHitbox };
export type TrafficReport = {
    traffic: number;
    trafficGap: number | null;
    trafficSpeeds: number[];
    safePassage: SafeSegment[];
};

type Progress = { distance: number; roadDistance: number; time: number; started: boolean };

export function createTraffic(seed: number, profile: RoadProfile, pace: DrivePace) {
    let route = createSafeRoute(seed, profile);
    const plan = planTraffic(seed, profile, NPC_BODIES, (from, to) => route(from, to), pace);
    let previousTime = -Infinity;
    return (road: RoadReader, progress: Progress, from: number, end: number) => {
        const { distance, roadDistance, time, started } = progress;
        if (time < previousTime) route = createSafeRoute(seed, profile);
        previousTime = time;
        const origin = roadDistance - distance;
        const start = Math.max(from, roadDistance - RETIRE_DISTANCE);
        const cars: CarState[] = [];
        const lanePositions = profile.lanes.map(() => [] as number[]);
        const trafficSpeeds: number[] = [];
        for (const [slot, car] of plan(time)) {
            if (car.launch > time) continue;
            const along = origin + positionAt(car, time);
            if (along < start || along >= end) continue;
            lanePositions[laneIndex(profile, car.lane)].push(along);
            trafficSpeeds.push(started ? car.speed : pace.rolling);
            const pose = road.poseAt(along, trafficAcross(profile, car));
            const { key, halfWidth, halfLength } = car.body;
            cars.push({ slot, key, hitbox: { ...pose, halfWidth, halfLength } });
        }
        let minGap = Infinity;
        for (const positions of lanePositions) {
            positions.sort((a, b) => a - b);
            for (let i = 1; i < positions.length; i++) minGap = Math.min(minGap, positions[i] - positions[i - 1]);
        }
        const raceEnd = end - origin;
        const report: TrafficReport = {
            traffic: cars.length,
            trafficGap: Number.isFinite(minGap) ? minGap : null,
            trafficSpeeds,
            safePassage: started ? route(distance, raceEnd) : [],
        };
        route.discardBefore(distance);
        return { cars, report, origin, raceEnd };
    };
}

export type TrafficFrame = ReturnType<ReturnType<typeof createTraffic>>;
