import type { RoadProfile } from '../road/profile.js';
import { ACCEL_TIME, CRAFT_BODY, SIDE_MARGIN, EDGE_GEOMETRY_ALLOWANCE, STEERING_METRES_PER_HALF_SCREEN,
    DIFFICULTIES, KMH_PER_MPS, ROLLING_SPEED_KMH, type Difficulty } from './config.js';

export function craftLimit(profile: RoadProfile) {
    return profile.halfWidth - CRAFT_BODY.halfWidth - SIDE_MARGIN - EDGE_GEOMETRY_ALLOWANCE;
}

export function steer(profile: RoadProfile, x: number, pixels: number, screenWidth: number) {
    const dx = pixels * STEERING_METRES_PER_HALF_SCREEN / (0.5 * screenWidth);
    const limit = craftLimit(profile);
    return Math.max(-limit, Math.min(limit, x + dx));
}

export function createDrivePace(difficulty: Difficulty) {
    const cruise = DIFFICULTIES[difficulty].speedMps;
    const rolling = ROLLING_SPEED_KMH / KMH_PER_MPS;
    const acceleration = (cruise - rolling) / ACCEL_TIME;
    const rampDistance = (rolling + cruise) * ACCEL_TIME / 2;

    function speedAt(time: number) {
        return Math.min(cruise, rolling + acceleration * time);
    }

    function distanceAt(time: number) {
        return time < ACCEL_TIME
            ? time * (rolling + speedAt(time)) / 2
            : rampDistance + cruise * (time - ACCEL_TIME);
    }

    // Solve for when the craft gains a given distance on a constant-speed target.
    function timeToClose(targetSpeed: number, distance: number) {
        const relativeSpeed = rolling - targetSpeed;
        const rampGain = rampDistance - targetSpeed * ACCEL_TIME;
        return distance <= rampGain
            ? (Math.sqrt(relativeSpeed ** 2 + 2 * acceleration * distance) - relativeSpeed) / acceleration
            : ACCEL_TIME + (distance - rampGain) / (cruise - targetSpeed);
    }

    return { cruise, rolling, speedAt, distanceAt, timeToClose, timeAt: (distance: number) => timeToClose(0, distance) };
}

export type DrivePace = ReturnType<typeof createDrivePace>;
