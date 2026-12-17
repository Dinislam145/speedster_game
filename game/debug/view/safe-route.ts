import { game } from '../../engine.js';
import { CRAFT_BODY, SIDE_MARGIN } from '../../player/config.js';
import type { RoadReader, RoadPose } from '../../road/types.js';
import type { RoadProfile } from '../../road/profile.js';
import { safeAcross, type SafeSegment } from '../../road/safe-route.js';
import type { TrafficFrame } from '../../traffic/simulation.js';

const PATH_MESH = 'traffic-safe-route';
const PATH_Y = 0.035;
const PATH_STEP = 2;

let showSafeRoute = true;
export function toggleSafeRoute(): boolean {
    showSafeRoute = !showSafeRoute;
    return showSafeRoute;
}

function pathVertices(profile: RoadProfile, segments: readonly SafeSegment[], from: number, end: number,
    place: (distance: number, across: number) => RoadPose,
): Float32Array {
    const vertices: number[] = [];
    const halfWidth = CRAFT_BODY.halfWidth + SIDE_MARGIN;
    for (const segment of segments) {
        const first = Math.max(from, segment.from);
        const last = Math.min(end, segment.to);
        const edge = (along: number, side: number) => {
            const across = safeAcross(profile, segment, along) + side * halfWidth;
            const { x, z } = place(along, across);
            return [x, PATH_Y, z, 0, 1, 0, 0, 0];
        };
        for (let along = first; along < last; along += PATH_STEP) {
            const next = Math.min(along + PATH_STEP, last);
            const a = edge(along, -1);
            const b = edge(along, 1);
            const c = edge(next, 1);
            const d = edge(next, -1);
            vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
        }
    }
    return new Float32Array(vertices);
}

export function createPathView() {
    let path: ReturnType<typeof game.spawn> | undefined;
    return (road: RoadReader, distance: number, frame: TrafficFrame) => {
        const { origin, raceEnd, report: { safePassage } } = frame;
        if (showSafeRoute && safePassage.length && distance < raceEnd) {
            game.world3d.defineMesh(PATH_MESH, pathVertices(road.profile, safePassage, distance, raceEnd,
                (along, offset) => road.poseAt(origin + along, offset)));
            path ??= game.spawn({ id: PATH_MESH, mesh: PATH_MESH, tint: '#35ef58', unlit: true, alpha: 0.65 });
            path.visible = true;
        } else if (path) path.visible = false;
    };
}
