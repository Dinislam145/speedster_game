import { CRAFT_BODY, CRUISE, SIDE_MARGIN, distanceAt, timeToClose } from './drive-profile.js';
import { NIGHT_PROFILE, ROAD_SAMPLE_STEP, routeHash } from './route.js';
import { LANES, LANE_WIDTH, safeAcross, type Lane, type safeRoute } from './safe-route.js';

const MIN_SPEED = 15;
const MAX_SPEED = 25;
const CRUISE_FOR_FULL_TRAFFIC_SPEED = 30;
// Keep the craft faster than every NPC even when tuning a low cruise speed.
export const TRAFFIC_SPEED_SCALE = Math.min(1, CRUISE / CRUISE_FOR_FULL_TRAFFIC_SPEED);
const MAX_TRAFFIC_SPEED = MAX_SPEED * TRAFFIC_SPEED_SCALE;
const SLOT_LENGTH = 1;
const SLOT_MARGIN = 1;
const OCCUPANCY = 1;
const START_CLEARANCE = 8;
const SPAWN_LEAD = 200;
const MIN_CENTER_GAP = 5.5;
const LONG_MARGIN = 0.75;
const CURVE_ALLOWANCE = 0.50;
const LANE_JITTER = 0.20;

export const RETIRE_DISTANCE = 48;

export type TrafficBody = { key: string; halfWidth: number; halfLength: number };
type PlannedCar = {
    body: TrafficBody;
    lane: Lane;
    jitter: number;
    speed: number;
    launch: number;
    start: number;
};
type Encounter = { from: number; to: number };

export function positionAt(car: PlannedCar, time: number): number {
    return car.start + (time - car.launch) * car.speed;
}

export function trafficAcross(car: Pick<PlannedCar, 'lane' | 'jitter'>): number {
    return car.lane * LANE_WIDTH + car.jitter;
}

function encounterReach(body: TrafficBody): number {
    return CRAFT_BODY.halfLength + Math.hypot(body.halfWidth, body.halfLength)
        + LONG_MARGIN + CURVE_ALLOWANCE;
}

function encounterAt(car: PlannedCar): Encounter {
    const reach = encounterReach(car.body);
    const intercept = positionAt(car, 0);
    const from = car.start - distanceAt(car.launch) <= reach
        ? car.launch
        : timeToClose(car.speed, intercept - reach);
    return { from, to: timeToClose(car.speed, intercept + reach) };
}

function lateralReach(body: TrafficBody): number {
    const reach = encounterReach(body);
    const turn = reach / Math.min(...NIGHT_PROFILE.radius);
    const drift = turn * (reach / 2 + ROAD_SAMPLE_STEP);
    const outerOffset = LANE_WIDTH + LANE_JITTER;
    return CRAFT_BODY.halfWidth + body.halfWidth + SIDE_MARGIN + drift
        + outerOffset * (1 - Math.cos(turn)) + body.halfLength * Math.sin(turn);
}

export function planTraffic(seed: number, bodies: readonly TrafficBody[],
    route: ReturnType<typeof safeRoute>,
) {
    const lateralReaches = bodies.map(lateralReach);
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
        const fraction = MAX_TRAFFIC_SPEED / CRUISE;
        const earliest = (from - time * MAX_TRAFFIC_SPEED - SPAWN_LEAD * fraction) / (1 - fraction);
        const firstRow = Math.floor(Math.max(0, earliest - START_CLEARANCE) / SLOT_LENGTH);
        const firstSlot = firstRow * LANES.length;
        for (const slot of planned.keys()) {
            if (slot >= firstSlot) break;
            planned.delete(slot);
        }

        const spawnThrough = SPAWN_LEAD + time * CRUISE;
        while (START_CLEARANCE + nextRow * SLOT_LENGTH <= spawnThrough) {
            const row = nextRow;
            const rowHash = routeHash(seed ^ Math.imul(row, 0x9e3779b9));
            const positionRoll = routeHash(rowHash ^ 2) / 0x100000000;
            const start = START_CLEARANCE + row * SLOT_LENGTH + positionRoll * (SLOT_LENGTH - 2 * SLOT_MARGIN);
            if (start > spawnThrough) break;
            nextRow++;
            if (!bodies.length) continue;

            const launch = Math.max(0, (start - SPAWN_LEAD) / CRUISE);
            for (const [laneIndex, lane] of LANES.entries()) {
                const slot = row * LANES.length + laneIndex;
                const hash = routeHash(rowHash ^ Math.imul(laneIndex + 1, 0x85ebca6b));
                const sample = (channel: number) => routeHash(hash ^ channel) / 0x100000000;
                if (row !== 0 && sample(1) >= OCCUPANCY) continue;
                const bodyIndex = Math.floor(sample(3) * bodies.length);
                const body = bodies[bodyIndex];
                const follower = lastInLane[laneIndex];
                let lowerSpeed = MIN_SPEED;
                if (follower) {
                    const gap = Math.max(MIN_CENTER_GAP, body.halfLength + follower.body.halfLength + LONG_MARGIN);
                    // When a follower closes to the minimum gap after this time, both cars are behind the craft.
                    const safeTime = timeToClose(follower.speed, positionAt(follower, 0) + RETIRE_DISTANCE + gap);
                    const timeLeft = safeTime - launch;
                    if (timeLeft > 0) {
                        const spareGap = start - positionAt(follower, launch) - gap;
                        if (spareGap < 0) continue;
                        const minimumSpeed = (follower.speed - spareGap / timeLeft) / TRAFFIC_SPEED_SCALE;
                        lowerSpeed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.ceil(minimumSpeed)));
                    }
                }
                const car = {
                    body, launch, start, lane,
                    speed: TRAFFIC_SPEED_SCALE * (lowerSpeed + Math.floor(sample(6) * (MAX_SPEED - lowerSpeed + 1))),
                    jitter: (2 * sample(5) - 1) * LANE_JITTER,
                };
                const encounter = encounterAt(car);
                const from = distanceAt(encounter.from);
                const to = distanceAt(encounter.to);
                const x = trafficAcross(car);
                const left = x - lateralReaches[bodyIndex];
                const right = x + lateralReaches[bodyIndex];
                // The route centre moves linearly across each piece. Its two clipped endpoints
                // bound the whole manoeuvre while the two vehicles are alongside each other.
                const intersects = route(from, to).some(segment => {
                    const first = safeAcross(segment, Math.max(segment.from, from));
                    const last = safeAcross(segment, Math.min(segment.to, to));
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
