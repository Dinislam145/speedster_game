import type { RoadProfile } from './profile.js';

export type Lane = number;

export function hasLane(profile: RoadProfile, lane: Lane) {
    return Number.isInteger(lane) && lane >= profile.minLane && lane <= profile.maxLane;
}

export function laneIndex(profile: RoadProfile, lane: Lane) {
    if (!hasLane(profile, lane)) throw new RangeError('Invalid lane ' + lane);
    return lane - profile.minLane;
}

export function laneCenter(profile: RoadProfile, lane: Lane) {
    return profile.lanes[laneIndex(profile, lane)] * profile.laneWidth;
}

export function laneBounds(profile: RoadProfile, lane: Lane) {
    const center = laneCenter(profile, lane);
    return { left: center - profile.laneWidth / 2, right: center + profile.laneWidth / 2 };
}

export function neighbor(profile: RoadProfile, lane: Lane, direction: -1 | 1) {
    return profile.lanes[laneIndex(profile, lane) + direction];
}

export function laneChanges(profile: RoadProfile, from: Lane, to: Lane) {
    if (!hasLane(profile, from) || !hasLane(profile, to)) throw new RangeError('Invalid lane change');
    const direction = from < to ? 1 : -1;
    const steps: Lane[] = [];
    while (from !== to) {
        from = neighbor(profile, from, direction);
        steps.push(from);
    }
    return steps;
}
