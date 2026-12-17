export const DEFAULT_LANE_COUNT = 3;
export const MIN_LANE_COUNT = 3;
export const LANE_WIDTH = 11 / 3;
export const ROAD_GEOMETRY = {
    minRadius: 180,
    maxRadius: 260,
    sectionAngle: -20 * (Math.PI / 180),
    sampleStep: 2,
    fragmentLength: 24,
} as const;
export const MESH_STEP = 4;
export const STREAM = { forward: 240, behind: 48 } as const;

export const SAFE_ROUTE = {
    minRun: 5,
    maxRun: 25,
    maxRunsPerLane: 2,
    maxDistancePerLane: 35,
    metersPerWeight: 1,
    changeLength: 2.065,
} as const;
export type SafeRouteConfig = { [K in keyof typeof SAFE_ROUTE]: number };
