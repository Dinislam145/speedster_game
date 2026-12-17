import type { RoadProfile } from './profile.js';

export type Point = { x: number; z: number };
export type RoadOrigin = Point & { heading: number };
export type RoadSample = RoadOrigin & { sin: number; cos: number; sectionId: number };
export type RoadPose = Point & { yaw: number };
export interface RoadSection {
    readonly id: number;
    readonly start: number;
    readonly end: number;
    readonly origin: RoadOrigin;
    readonly length: number;
    readonly angle: number;
    readonly radius: number;
    readonly sampleStep: number;
    readonly points: readonly Point[];
}

export interface RoadReader {
    readonly profile: RoadProfile;
    sectionFor(distance: number): RoadSection;
    sampleRoad(distance: number): RoadSample;
    poseAt(distance: number, across: number): RoadPose;
}

export interface RoadFragment {
    readonly section: RoadSection;
    readonly start: number;
    readonly end: number;
    readonly tile: number;
}
