import type { Lane } from '../road/lanes.js';

export type TrafficBody = { key: string; halfWidth: number; halfLength: number };
export type PlannedCar = {
    body: TrafficBody;
    lane: Lane;
    jitter: number;
    speed: number;
    launch: number;
    start: number;
};
