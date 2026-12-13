import { game } from './engine.js';
import { CRAFT_BODY, ROLLING_SPEED, SIDE_MARGIN } from './drive-profile.js';
import { showHitbox, spawnHitbox } from './hitbox-view.js';
import type { RoadHitbox, RoadPose } from './hitbox.js';
import { LANES, safeAcross, safeRoute, type SafeSegment } from './safe-route.js';
import { FRAGMENT_LENGTH } from './route.js';
import { RETIRE_DISTANCE, planTraffic, positionAt, trafficAcross } from './traffic-plan.js';

const MODELS = [
    'amber_box_van', 'crimson_service_van', 'graphite_crossover', 'lagoon_fastback',
    'midnight_sport', 'saffron_pickup', 'turquoise_pickup', 'violet_sedan',
] as const;
const NPC_HITBOX = { halfWidth: 0.9, halfLength: 1.8 };
const HOVER_CLEARANCE = 0.30;
const SHADOW_Y = 0.017;
const PATH_MESH = 'traffic-safe-route';
const PATH_Y = 0.035;
const PATH_STEP = 2;

export function loadTraffic() {
    return Promise.all(MODELS.map(key => game.modelFiles.load(key, 'assets/npc_cars/' + key + '.glb')));
}

function spawnTrafficParts(key: string, id: string) {
    const { x, y, z } = game.modelFiles.get(key)!.size;
    const model = game.modelFiles.spawn(key, {
        id, tags: ['npc-car'], size: Math.max(x, y, z), y: HOVER_CLEARANCE + y / 2,
    });
    const shadow = game.spawn({
        id: id + '-shadow', mesh: 'cylinder', y: SHADOW_Y,
        size: [x * 0.84, 0.008, z * 0.88],
        color: '#060c18', alpha: 0.62, unlit: true,
    });
    return [...model.parts, shadow];
}

export type TrafficReport = {
    traffic: number;
    trafficGap: number | null;
    trafficSpeeds: number[];
    safePassage: SafeSegment[];
};

let showSafeRoute = true;
export function toggleSafeRoute(): boolean {
    showSafeRoute = !showSafeRoute;
    return showSafeRoute;
}

function pathVertices(segments: readonly SafeSegment[], from: number, end: number,
    place: (distance: number, across: number) => RoadPose,
): Float32Array {
    const vertices: number[] = [];
    const halfWidth = CRAFT_BODY.halfWidth + SIDE_MARGIN;
    for (const segment of segments) {
        const first = Math.max(from, segment.from);
        const last = Math.min(end, segment.to);
        const edge = (along: number, side: number) => {
            const across = safeAcross(segment, along) + side * halfWidth;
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

export function buildTraffic(
    seed: number,
    readProgress: () => { distance: number; started: boolean },
) {
    const bodies = MODELS.map(key => ({ key, ...NPC_HITBOX }));
    const route = safeRoute(seed);
    const plan = planTraffic(seed, bodies, route);
    let path: ReturnType<typeof game.spawn> | undefined;
    const active = new Map<number, ReturnType<typeof spawnTrafficParts>>();
    const footprints: ReturnType<typeof spawnHitbox>[] = [];
    const hitboxes: RoadHitbox[] = [];
    let previousDistance = -Infinity;
    function draw(
        roadDistance: number, elapsed: number, from: number, end: number,
        place: (distance: number, across: number) => RoadPose,
    ): TrafficReport {
        const { distance, started } = readProgress();
        const origin = roadDistance - distance;
        const jumped = Math.abs(roadDistance - previousDistance) > FRAGMENT_LENGTH;
        previousDistance = roadDistance;
        const start = Math.max(from, roadDistance - RETIRE_DISTANCE);
        const present = new Set<number>();
        const lanePositions = LANES.map(() => [] as number[]);
        const trafficSpeeds: number[] = [];
        hitboxes.length = 0;
        for (const [slot, car] of plan(elapsed)) {
            if (car.launch > elapsed) continue;
            const along = origin + positionAt(car, elapsed);
            if (along < start || along >= end) continue;
            present.add(slot);
            lanePositions[car.lane + 1].push(along);
            trafficSpeeds.push(started ? car.speed : ROLLING_SPEED);
            const cached = active.get(slot);
            const parts = cached ?? spawnTrafficParts(car.body.key, 'npc-' + slot);
            if (!cached) active.set(slot, parts);
            const pose = place(along, trafficAcross(car));
            for (const part of parts) {
                part.x = pose.x;
                part.z = pose.z;
                part.rot = pose.yaw;
                if (jumped || !cached) part.snap();
            }
            const { halfWidth, halfLength } = car.body;
            const hitbox = { ...pose, halfWidth, halfLength };
            const index = hitboxes.length;
            const footprint = footprints[index] ??= spawnHitbox('traffic-box-' + index);
            hitboxes.push(hitbox);
            showHitbox(footprint, hitbox);
        }
        for (const [id, parts] of active) {
            if (present.has(id)) continue;
            for (const part of parts) part.kill();
            active.delete(id);
        }
        let minGap = Infinity;
        for (const positions of lanePositions) {
            positions.sort((a, b) => a - b);
            for (let i = 1; i < positions.length; i++) minGap = Math.min(minGap, positions[i] - positions[i - 1]);
        }
        for (let i = hitboxes.length; i < footprints.length; i++) footprints[i].visible = false;
        const raceEnd = end - origin;
        const safePassage = started ? route(distance, raceEnd) : [];
        if (showSafeRoute && started && distance < raceEnd) {
            game.world3d.defineMesh(PATH_MESH, pathVertices(safePassage, distance, raceEnd,
                (along, offset) => place(origin + along, offset)));
            path ??= game.spawn({ id: PATH_MESH, mesh: PATH_MESH, tint: '#35ef58', unlit: true, alpha: 0.65 });
            path.visible = true;
        } else if (path) path.visible = false;
        return { traffic: active.size, trafficGap: Number.isFinite(minGap) ? minGap : null, trafficSpeeds, safePassage };
    }

    return { draw, hitboxes };
}

export type TrafficView = ReturnType<typeof buildTraffic>['draw'];
