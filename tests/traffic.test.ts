import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import colliders from '../game/assets/npc_cars/colliders.json';
import { ACCEL_TIME, CRAFT_BODY, CRAFT_LIMIT, CRUISE, ROLLING_SPEED, distanceAt, speedAt, timeAt } from '../game/drive-profile.js';
import { craftHitbox, touchesCraft } from '../game/hitbox.js';
import { ROAD_WIDTH } from '../game/route.js';
import { LANE_WIDTH, safeAcross, safeRoute } from '../game/safe-route.js';
import { planTraffic, positionAt, RETIRE_DISTANCE, TRAFFIC_SPEED_SCALE, trafficAcross } from '../game/traffic-plan.js';

const bodies = Object.entries(colliders).map(([key, { size, offset }]) => {
    const file = readFileSync(new URL('../game/assets/npc_cars/' + key + '.glb', import.meta.url));
    // The NPC exports bake their transforms into the POSITION accessors.
    const glb = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString());
    const positions = glb.meshes.flatMap((mesh: { primitives: { attributes: { POSITION: number } }[] }) =>
        mesh.primitives.map(primitive => glb.accessors[primitive.attributes.POSITION] as { min: number[]; max: number[] }));
    const scale = Math.max(...[0, 1, 2].map(axis =>
        Math.max(...positions.map(item => item.max[axis])) - Math.min(...positions.map(item => item.min[axis]))));
    return { key, halfWidth: scale * (size[0] / 2 + Math.abs(offset[0])),
        halfLength: scale * (size[2] / 2 + Math.abs(offset[2])) };
});

function encounterBoundary(car: Parameters<typeof positionAt>[0], offset: number): number {
    let low = car.launch;
    let high = low + 20;
    while (distanceAt(high) < positionAt(car, high) + offset) {
        high = low + 2 * (high - low);
    }
    for (let step = 0; step < 40; step++) {
        const time = (low + high) / 2;
        if (distanceAt(time) < positionAt(car, time) + offset) low = time;
        else high = time;
    }
    return (low + high) / 2;
}

test('footprints count edge contact and distinguish the direction of an NPC turn', () => {
    const craft = craftHitbox(0);
    const npc = { x: 2, z: 0, yaw: 0, halfWidth: 1, halfLength: 2 };
    assert.ok(touchesCraft(craft, npc));
    assert.ok(!touchesCraft(craft, { ...npc, x: 2.01 }));

    const corner = { ...npc, x: 2.4, z: -3.2, yaw: Math.PI / 4 };
    assert.ok(touchesCraft(craft, corner));
    assert.ok(!touchesCraft(craft, { ...corner, yaw: -corner.yaw }));
});

test('a lateral swipe can contact a car between two clear endpoints', () => {
    const npc = { x: 0, z: 0, yaw: 0, halfWidth: 1, halfLength: 2 };
    assert.ok(!touchesCraft(craftHitbox(-4), npc));
    assert.ok(!touchesCraft(craftHitbox(4), npc));
    assert.ok(touchesCraft(craftHitbox(4), npc, -4));
    assert.ok(!touchesCraft(craftHitbox(4), { ...npc, z: -5 }, -4));
});

test('one distance has three independent lane slots', () => {
    const planned = planTraffic(42, bodies, () => [])(0);
    const first = [0, 1, 2].map(slot => planned.get(slot));
    assert.deepEqual(first.map(car => car?.lane), [-1, 0, 1]);
    assert.equal(new Set(first.map(car => car?.start)).size, 1);
    assert.equal(new Set(first.map(car => car?.launch)).size, 1);
    assert.equal(new Set(first.map(car => car?.jitter)).size, 3);
});

test('NPCs and the safe route use the same thirds of the configured road width', () => {
    const laneWidth = ROAD_WIDTH / 3;
    assert.equal(trafficAcross({ lane: -1, jitter: 0 }), -laneWidth);
    assert.equal(trafficAcross({ lane: 1, jitter: 0 }), laneWidth);
    assert.equal(safeAcross({ from: 0, to: 10, lane: -1, nextLane: -1 }, 5), -laneWidth);
    assert.equal(safeAcross({ from: 0, to: 10, lane: 1, nextLane: 1 }, 5), laneWidth);
});

test('the configured drive starts at rolling speed and keeps a finite timeline', () => {
    assert.equal(speedAt(0), ROLLING_SPEED);
    assert.ok(ROLLING_SPEED <= CRUISE);
    assert.equal(speedAt(ACCEL_TIME), CRUISE);
    for (const time of [0, ACCEL_TIME / 2, ACCEL_TIME, ACCEL_TIME + 1]) {
        assert.ok(Math.abs(timeAt(distanceAt(time)) - time) < 1e-9);
    }
});

test('the safe route ignores non-finite requests', () => {
    const route = safeRoute(42);
    assert.deepEqual(route(0, Infinity), []);
    assert.deepEqual(route(NaN, 20), []);
    assert.deepEqual(route(0, 20), safeRoute(42)(0, 20));
});

test('1,000 seeds preserve the reserved route and gaps between NPCs through 10 km', () => {
    const models = new Set<string>();
    const speeds = new Set<number>();
    const lanes = new Set<number>();
    const destinations = new Set<string>();
    let fasterFollowers = 0;
    let carsStartingOnRoute = 0;
    let clearDuringLaneChange = 0;
    let reachedLaneLimit = false;
    for (let seed = 0; seed < 1_000; seed++) {
        const route = safeRoute(seed);
        const plan = planTraffic(seed, bodies, route);
        const segments = route(0, 10_000);
        assert.equal(segments[0].lane, 0);
        const straight = segments.filter(segment => segment.lane === segment.nextLane);
        let runCount = 1;
        let runDistance = straight[0].to - straight[0].from;
        for (let i = 1; i < straight.length; i++) {
            destinations.add(straight[i - 1].lane + ':' + straight[i].lane);
            const length = straight[i].to - straight[i].from;
            if (straight[i - 1].lane === straight[i].lane) {
                runCount++;
                runDistance += length;
            } else {
                runCount = 1;
                runDistance = length;
            }
            assert.ok(runCount <= 2);
            assert.ok(runDistance <= 35 + 1e-9);
            reachedLaneLimit ||= runCount === 2 && Math.abs(runDistance - 35) < 1e-9;
        }
        for (const [i, segment] of segments.entries()) {
            const startX = safeAcross(segment, segment.from);
            const endX = safeAcross(segment, segment.to);
            assert.ok(Math.max(Math.abs(startX), Math.abs(endX)) <= CRAFT_LIMIT);
            const length = segment.to - segment.from;
            if (segment.lane === segment.nextLane) {
                assert.ok(length >= 5 - 1e-9 && length <= 25 + 1e-9);
            } else {
                assert.equal(Math.abs(segment.nextLane - segment.lane), 1);
                assert.ok(Math.abs(length - 0.5 * (2 * CRAFT_BODY.halfLength)) < 1e-9);
            }
            if (i > 0) {
                assert.equal(segments[i - 1].nextLane, segment.lane);
                assert.equal(segments[i - 1].to, segment.from);
            }
        }
        const trailing = new Map<number, { car: Parameters<typeof positionAt>[0]; retire: number }>();
        let lastSlot = -1;
        let lastStart = 0;
        for (let time = 0; time <= timeAt(10_000); time += 1 / TRAFFIC_SPEED_SCALE) {
            for (const [slot, car] of plan(time)) {
                if (slot <= lastSlot) continue;
                lastSlot = slot;
                lastStart = car.start;
                assert.ok(car.speed >= 15 * TRAFFIC_SPEED_SCALE && car.speed <= 25 * TRAFFIC_SPEED_SCALE);
                assert.ok(car.speed < CRUISE);
                models.add(car.body.key);
                speeds.add(car.speed);
                lanes.add(car.lane);
                const reach = 4.13 / 2 + Math.hypot(car.body.halfWidth, car.body.halfLength) + 1.25;
                const from = distanceAt(encounterBoundary(car, -reach));
                const end = distanceAt(encounterBoundary(car, reach));
                const carX = car.lane * LANE_WIDTH + car.jitter;
                const halfBodies = CRAFT_BODY.halfWidth + car.body.halfWidth;
                if (route(car.start, car.start).some(segment =>
                    Math.abs(safeAcross(segment, car.start) - carX) < halfBodies
                )) carsStartingOnRoute++;
                for (const segment of route(from, end)) {
                    const low = Math.max(segment.from, from);
                    const high = Math.min(segment.to, end);
                    for (const along of [low, (low + high) / 2, high]) {
                        const x = safeAcross(segment, along);
                        const separation = Math.abs(x - carX);
                        assert.ok(separation > halfBodies + 0.30);
                    }
                    if (segment.lane === car.lane || segment.nextLane === car.lane) clearDuringLaneChange++;
                }
                const retire = ACCEL_TIME +
                    (positionAt(car, ACCEL_TIME) + RETIRE_DISTANCE - distanceAt(ACCEL_TIME)) / (CRUISE - car.speed);
                const follower = trailing.get(car.lane);
                if (follower && follower.retire >= car.launch) {
                    const gap = Math.max(5.5, car.body.halfLength + follower.car.body.halfLength + 0.75);
                    for (const at of [car.launch, Math.min(retire, follower.retire)]) {
                        assert.ok(positionAt(car, at) - positionAt(follower.car, at) >= gap - 1e-8);
                    }
                    if (follower.car.speed > car.speed) fasterFollowers++;
                }
                trailing.set(car.lane, { car, retire });
            }
        }
        assert.ok(lastStart > 9_500, 'traffic must continue throughout the run');
    }
    assert.equal(models.size, bodies.length);
    assert.equal(speeds.size, 11);
    assert.equal(lanes.size, 3);
    assert.equal(destinations.size, 9);
    assert.ok(reachedLaneLimit, 'two sections can share the full 35 m budget');
    assert.ok(fasterFollowers > 0, 'a faster follower is allowed when there is enough room');
    assert.ok(carsStartingOnRoute > 0, 'NPCs can spawn on the route and leave it before the encounter');
    assert.ok(clearDuringLaneChange > 0, 'a lane change does not reserve the full width of both lanes');
});

test('same seed restores identical active cars after moving forward and backward', () => {
    const make = (seed: number) => planTraffic(seed, bodies, safeRoute(seed));
    const live = make(42);
    const activeAt = (plan: ReturnType<typeof planTraffic>, time: number) =>
        [...plan(time)].filter(([, car]) => positionAt(car, time) >= distanceAt(time) - RETIRE_DISTANCE);
    const initial = activeAt(live, 5);
    const distant = activeAt(live, timeAt(100_000));
    assert.deepEqual(activeAt(live, 5), initial);
    assert.deepEqual(activeAt(live, timeAt(100_000)), distant);
    assert.deepEqual(distant, activeAt(make(42), timeAt(100_000)));
    assert.notDeepEqual(initial, activeAt(make(43), 5));
});
