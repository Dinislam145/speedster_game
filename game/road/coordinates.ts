import type { Point, RoadPose, RoadSample } from './types.js';

export function offsetAt(at: RoadSample, across: number, along = 0): Point {
    return {
        x: at.x + at.cos * across + at.sin * along,
        z: at.z + at.sin * across - at.cos * along,
    };
}

export function relativePoint(here: RoadSample, point: Point): Point {
    const dx = point.x - here.x;
    const dz = point.z - here.z;
    return { x: dx * here.cos + dz * here.sin, z: -dx * here.sin + dz * here.cos };
}

export function relativePose(here: RoadSample, at: RoadSample, across: number): RoadPose {
    return { ...relativePoint(here, offsetAt(at, across)), yaw: at.heading - here.heading };
}
