import { CRAFT_BODY, SIDE_MARGIN } from '../player/config.js';
import type { DrivePace } from '../player/movement.js';
import type { RoadProfile } from '../road/profile.js';
import { laneCenter } from '../road/lanes.js';
import { routeHash } from '../utils/hash.js';
import { safeAcross, type SafeRoute } from '../road/safe-route.js';
import type { PlannedCar, TrafficBody } from './types.js';
import {
    MIN_SPEED_MPS, MAX_SPEED_MPS, SLOT_LENGTH, SLOT_MARGIN, OCCUPANCY,
    START_CLEARANCE, SPAWN_LEAD, MIN_CENTER_GAP, LONG_MARGIN, CURVE_ALLOWANCE, LANE_JITTER, RETIRE_DISTANCE,
} from './config.js';

type Encounter = { from: number; to: number };

export function positionAt(car: PlannedCar, time: number): number {
    return car.start + (time - car.launch) * car.speed;
}

export function trafficAcross(profile: RoadProfile, car: Pick<PlannedCar, 'lane' | 'jitter'>): number {
    return laneCenter(profile, car.lane) + car.jitter;
}

function encounterReach(body: TrafficBody): number {
    return CRAFT_BODY.halfLength + Math.hypot(body.halfWidth, body.halfLength)
        + LONG_MARGIN + CURVE_ALLOWANCE;
}

function encounterAt(car: PlannedCar, { distanceAt, timeToClose }: DrivePace): Encounter {
    const reach = encounterReach(car.body);
    const intercept = positionAt(car, 0);
    const from = car.start - distanceAt(car.launch) <= reach
        ? car.launch
        : timeToClose(car.speed, intercept - reach);
    return { from, to: timeToClose(car.speed, intercept + reach) };
}

function lateralReach(profile: RoadProfile, body: TrafficBody): number {
    const reach = encounterReach(body);
    const turn = reach / profile.minRadius;
    const drift = turn * (reach / 2 + profile.sampleStep);
    const outerOffset = profile.maxLane * profile.laneWidth + LANE_JITTER;
    return CRAFT_BODY.halfWidth + body.halfWidth + SIDE_MARGIN + drift
        + outerOffset * (1 - Math.cos(turn)) + body.halfLength * Math.sin(turn);
}

export function planTraffic(seed: number, profile: RoadProfile, bodies: readonly TrafficBody[],
    route: SafeRoute, pace: DrivePace,
) {
    const { cruise, distanceAt, timeToClose } = pace;
    const maxTrafficSpeed = MAX_SPEED_MPS;
    const lateralReaches = bodies.map(body => lateralReach(profile, body));
    const planned = new Map<number, PlannedCar>();
    const lastInLane: (PlannedCar | undefined)[] = [];
    let nextRow = 0;
    let previousTime = -Infinity;

    return (time: number): ReadonlyMap<number, PlannedCar> => {
        if (time < previousTime) {
            planned.clear();
            lastInLane.length = 0;
            nextRow = 0;
        }
        previousTime = time;

        // Invert the fastest possible trajectory to discard slots that cannot be on screen.
        const from = distanceAt(time) - RETIRE_DISTANCE;
        const fraction = maxTrafficSpeed / cruise;
        const earliest = (from - time * maxTrafficSpeed - SPAWN_LEAD * fraction) / (1 - fraction);
        const firstRow = Math.floor(Math.max(0, earliest - START_CLEARANCE) / SLOT_LENGTH);
        const firstSlot = firstRow * profile.laneCount;
        for (const slot of planned.keys()) {
            if (slot >= firstSlot) break;
            planned.delete(slot);
        }

        const spawnThrough = SPAWN_LEAD + time * cruise;
        while (START_CLEARANCE + nextRow * SLOT_LENGTH <= spawnThrough) {
            const row = nextRow;
            const rowHash = routeHash(seed ^ Math.imul(row, 0x9e3779b9));
            const positionRoll = routeHash(rowHash ^ 2) / 0x100000000;
            const start = START_CLEARANCE + row * SLOT_LENGTH + positionRoll * (SLOT_LENGTH - 2 * SLOT_MARGIN);
            if (start > spawnThrough) break;
            nextRow++;
            if (!bodies.length) continue;

            const launch = Math.max(0, (start - SPAWN_LEAD) / cruise);
            for (const [laneIndex, lane] of profile.lanes.entries()) {
                const slot = row * profile.laneCount + laneIndex;
                const hash = routeHash(rowHash ^ Math.imul(laneIndex + 1, 0x85ebca6b));
                const sample = (channel: number) => routeHash(hash ^ channel) / 0x100000000;
                if (row !== 0 && sample(1) >= OCCUPANCY) continue;
                const bodyIndex = Math.floor(sample(3) * bodies.length);
                const body = bodies[bodyIndex];
                const follower = lastInLane[laneIndex];
                let lowerSpeedMps = MIN_SPEED_MPS;
                if (follower) {
                    const gap = Math.max(MIN_CENTER_GAP, body.halfLength + follower.body.halfLength + LONG_MARGIN);
                    // When a follower closes to the minimum gap after this time, both cars are behind the craft.
                    const safeTime = timeToClose(follower.speed, positionAt(follower, 0) + RETIRE_DISTANCE + gap);
                    const timeLeft = safeTime - launch;
                    if (timeLeft > 0) {
                        const spareGap = start - positionAt(follower, launch) - gap;
                        if (spareGap < 0) continue;
                        const minimumSpeedMps = follower.speed - spareGap / timeLeft;
                        lowerSpeedMps = Math.min(MAX_SPEED_MPS, Math.max(MIN_SPEED_MPS, Math.ceil(minimumSpeedMps)));
                    }
                }
                const car = {
                    body, launch, start, lane,
                    speed: lowerSpeedMps + Math.floor(sample(6) * (MAX_SPEED_MPS - lowerSpeedMps + 1)),
                    jitter: (2 * sample(5) - 1) * LANE_JITTER,
                };
                const encounter = encounterAt(car, pace);
                const from = distanceAt(encounter.from);
                const to = distanceAt(encounter.to);
                const x = trafficAcross(profile, car);
                const left = x - lateralReaches[bodyIndex];
                const right = x + lateralReaches[bodyIndex];
                // The route centre moves linearly across each piece. Its two clipped endpoints
                // bound the whole manoeuvre while the two vehicles are alongside each other.
                const intersects = route(from, to).some(segment => {
                    const first = safeAcross(profile, segment, Math.max(segment.from, from));
                    const last = safeAcross(profile, segment, Math.min(segment.to, to));
                    return Math.min(first, last) <= right && Math.max(first, last) >= left;
                });
                if (intersects) continue;

                lastInLane[laneIndex] = car;
                if (slot >= firstSlot) planned.set(slot, car);
            }
        }
        return planned;
    };
}
