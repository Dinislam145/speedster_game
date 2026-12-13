import { ROAD_WIDTH } from './route.js';

export const CRUISE = 50;
export const ROLLING_SPEED = Math.min(20, CRUISE);
export const ACCEL_TIME = 2;
const ACCELERATION = (CRUISE - ROLLING_SPEED) / ACCEL_TIME;
const RAMP_DISTANCE = (ROLLING_SPEED + CRUISE) * ACCEL_TIME / 2;
export const CRAFT_BODY = { halfWidth: 1, halfLength: 4.13 / 2 };
export const SIDE_MARGIN = 0.30;
const EDGE_GEOMETRY_ALLOWANCE = 0.30;

export const CRAFT_LIMIT = ROAD_WIDTH / 2 - CRAFT_BODY.halfWidth - SIDE_MARGIN - EDGE_GEOMETRY_ALLOWANCE;

export function speedAt(time: number): number {
    return Math.min(CRUISE, ROLLING_SPEED + ACCELERATION * time);
}

export function distanceAt(time: number): number {
    return time < ACCEL_TIME
        ? time * (ROLLING_SPEED + speedAt(time)) / 2
        : RAMP_DISTANCE + CRUISE * (time - ACCEL_TIME);
}

export function timeAt(distance: number): number {
    return timeToClose(0, distance);
}

// Solve for the time at which the craft gains this much distance on a constant-speed target.
export function timeToClose(targetSpeed: number, distance: number): number {
    const relativeSpeed = ROLLING_SPEED - targetSpeed;
    if (ACCELERATION === 0) return distance / relativeSpeed;
    const rampGain = RAMP_DISTANCE - targetSpeed * ACCEL_TIME;
    return distance <= rampGain
        ? (Math.sqrt(relativeSpeed ** 2 + 2 * ACCELERATION * distance) - relativeSpeed) / ACCELERATION
        : ACCEL_TIME + (distance - rampGain) / (CRUISE - targetSpeed);
}
