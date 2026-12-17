import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import colliders from '../game/assets/npc_cars/colliders.json';
import { ACCEL_TIME, CRAFT_BODY, DEFAULT_DIFFICULTY, DIFFICULTIES, DIFFICULTY_ORDER, KMH_PER_MPS } from '../game/player/config.js';
import { createDrivePace, craftLimit, steer, type DrivePace } from '../game/player/movement.js';
import { craftHitbox } from '../game/collisions/hitbox.js';
import { touchesCraft } from '../game/collisions/detection.js';
import { createRoadProfile } from '../game/road/profile.js';
import { makeRoute } from '../game/road/generator.js';
import { laneBounds, laneChanges, laneIndex, hasLane } from '../game/road/lanes.js';
import { createDistricts } from '../game/locations/night-city/generation/districts.js';
import { safeAcross, createSafeRoute } from '../game/road/safe-route.js';
import { planTraffic, positionAt, trafficAcross } from '../game/traffic/planner.js';
import { RETIRE_DISTANCE } from '../game/traffic/config.js';
import { NPC_BODIES } from '../game/traffic/models.js';
import { textureBands, dividerPositions } from '../game/road/view/markings.js';
import { TILE_LANES } from '../game/locations/night-city/data/road-style.js';
import { createRun } from '../game/gameplay/state.js';
import { createSimulation } from '../game/gameplay/simulation.js';

const standard = createRoadProfile();
const defaultPace = createDrivePace(DEFAULT_DIFFICULTY);
const { distanceAt, timeAt } = defaultPace;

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

function encounterBoundary(car: Parameters<typeof positionAt>[0], offset: number, { distanceAt }: DrivePace): number {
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
    const npc = { x: 1.9, z: 0, yaw: 0, halfWidth: 1, halfLength: 2 };
    assert.ok(touchesCraft(craft, npc));
    assert.ok(!touchesCraft(craft, { ...npc, x: 1.91 }));

    const corner = { ...npc, x: 2.4, z: -2.3, yaw: Math.PI / 4 };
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
    const planned = planTraffic(42, standard, bodies, () => [], defaultPace)(0);
    const first = [0, 1, 2].map(slot => planned.get(slot));
    assert.deepEqual(first.map(car => car?.lane), [-1, 0, 1]);
    assert.equal(new Set(first.map(car => car?.start)).size, 1);
    assert.equal(new Set(first.map(car => car?.launch)).size, 1);
    assert.equal(new Set(first.map(car => car?.jitter)).size, 3);
});

test('NPCs and the safe route use the same thirds of the configured road width', () => {
    const laneWidth = standard.laneWidth;
    assert.equal(trafficAcross(standard, { lane: -1, jitter: 0 }), -laneWidth);
    assert.equal(trafficAcross(standard, { lane: 1, jitter: 0 }), laneWidth);
    assert.equal(safeAcross(standard, { from: 0, to: 10, lane: -1, nextLane: -1 }, 5), -laneWidth);
    assert.equal(safeAcross(standard, { from: 0, to: 10, lane: 1, nextLane: 1 }, 5), laneWidth);
});

test('the configured drive starts at rolling speed and keeps a finite timeline', () => {
    for (const difficulty of DIFFICULTY_ORDER) {
        const { cruise, rolling, speedAt, timeAt, distanceAt } = createDrivePace(difficulty);
        assert.equal(speedAt(0) * KMH_PER_MPS, 20);
        assert.ok(rolling < cruise);
        assert.equal(speedAt(ACCEL_TIME), DIFFICULTIES[difficulty].speedMps);
        for (const time of [0, ACCEL_TIME / 2, ACCEL_TIME, ACCEL_TIME + 1]) {
            assert.ok(Math.abs(timeAt(distanceAt(time)) - time) < 1e-9);
        }
    }
});

test('the safe route ignores non-finite requests', () => {
    const route = createSafeRoute(42, standard);
    assert.deepEqual(route(0, Infinity), []);
    assert.deepEqual(route(NaN, 20), []);
    assert.deepEqual(route(0, 20), createSafeRoute(42, standard)(0, 20));
});

for (const [laneCount, seedCount, difficulty] of [
    [3, 1000, 'medium'], [5, 100, 'medium'], [7, 100, 'medium'], [9, 100, 'medium'],
    [3, 40, 'easy'], [3, 40, 'hard'],
] as const) {
    const profile = createRoadProfile({ laneCount });
    const pace = createDrivePace(difficulty);
    const { cruise, distanceAt, timeAt } = pace;
    test(difficulty + ', ' + laneCount + ' lanes, ' + seedCount + ' seeds preserve the reserved route and NPC gaps through 10 km', () => {
        const models = new Set<string>();
        const speeds = new Set<number>();
        const lanes = new Set<number>();
        const destinations = new Set<string>();
        let fasterFollowers = 0;
        let carsStartingOnRoute = 0;
        let clearDuringLaneChange = 0;
        let reachedLaneLimit = false;
        for (let seed = 0; seed < seedCount; seed++) {
            const route = createSafeRoute(seed, profile);
            const plan = planTraffic(seed, profile, bodies, route, pace);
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
                const startX = safeAcross(profile, segment, segment.from);
                const endX = safeAcross(profile, segment, segment.to);
                assert.ok(Math.max(Math.abs(startX), Math.abs(endX)) <= craftLimit(profile));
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
            for (let time = 0; time <= timeAt(10_000); time += 1) {
                for (const [slot, car] of plan(time)) {
                    if (slot <= lastSlot) continue;
                    lastSlot = slot;
                    lastStart = car.start;
                    assert.ok(car.speed >= 15 && car.speed <= 25);
                    assert.ok(car.speed < cruise);
                    models.add(car.body.key);
                    speeds.add(car.speed);
                    lanes.add(car.lane);
                    const reach = 4.13 / 2 + Math.hypot(car.body.halfWidth, car.body.halfLength) + 1.25;
                    const from = distanceAt(encounterBoundary(car, -reach, pace));
                    const end = distanceAt(encounterBoundary(car, reach, pace));
                    const carX = car.lane * profile.laneWidth + car.jitter;
                    const halfBodies = CRAFT_BODY.halfWidth + car.body.halfWidth;
                    if (route(car.start, car.start).some(segment =>
                        Math.abs(safeAcross(profile, segment, car.start) - carX) < halfBodies
                    )) carsStartingOnRoute++;
                    for (const segment of route(from, end)) {
                        const low = Math.max(segment.from, from);
                        const high = Math.min(segment.to, end);
                        // Relative lateral position is affine here. Opposite signs imply a crossing.
                    assert.ok((safeAcross(profile, segment, low) - carX)
                        * (safeAcross(profile, segment, high) - carX) > 0);
                    for (const along of [low, (low + high) / 2, high]) {
                            const x = safeAcross(profile, segment, along);
                            const separation = Math.abs(x - carX);
                            assert.ok(separation > halfBodies + 0.30);
                        }
                        if (segment.lane === car.lane || segment.nextLane === car.lane) clearDuringLaneChange++;
                    }
                    const retire = ACCEL_TIME +
                        (positionAt(car, ACCEL_TIME) + RETIRE_DISTANCE - distanceAt(ACCEL_TIME)) / (cruise - car.speed);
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
        assert.equal(lanes.size, laneCount);
        assert.equal(destinations.size, laneCount ** 2);
        assert.ok(reachedLaneLimit, 'two sections can share the full 35 m budget');
        assert.ok(fasterFollowers > 0, 'a faster follower is allowed when there is enough room');
        assert.ok(carsStartingOnRoute > 0, 'NPCs can spawn on the route and leave it before the encounter');
        assert.ok(clearDuringLaneChange > 0, 'a lane change does not reserve the full width of both lanes');
    });
}

test('same seed restores identical active cars after moving forward and backward', () => {
    const make = (seed: number) => planTraffic(seed, standard, bodies, createSafeRoute(seed, standard), defaultPace);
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

test('lane counts are normalized once and impossible widths rejected before allocation', () => {
    for (const [laneCount, count] of [[undefined, 3], [-1, 3], [0, 3], [1, 3], [2, 3], [3, 3],
        [4, 5], [5, 5], [6, 7], [8, 9], [9, 9], [11, 11], [97, 97], [NaN, 3], [4.1, 3], [Infinity, 3]] as const) {
        const profile = createRoadProfile({ laneCount });
        assert.equal(profile.laneCount, count);
        assert.equal(profile.width, count * (11 / 3));
        assert.ok(Object.isFrozen(profile) && Object.isFrozen(profile.lanes));
        assert.equal(profile.lanes.length, count);
        assert.equal(laneIndex(profile, 0), (count - 1) / 2);
        assert.equal(hasLane(profile, profile.maxLane + 1), false);
        assert.deepEqual(laneChanges(profile, profile.minLane, profile.maxLane), profile.lanes.slice(1));
        for (const side of [-1, 1]) {
            const edge = steer(profile, 0, side * 100000, 720);
            assert.equal(edge, side * craftLimit(profile));
            assert.ok(Math.abs(edge) >= profile.maxLane * profile.laneWidth);
            assert.ok(touchesCraft(craftHitbox(edge), { x: side * profile.maxLane * profile.laneWidth,
                z: 0, yaw: 0, ...NPC_BODIES[0] }));
            const outer = laneBounds(profile, side * profile.maxLane);
            assert.ok(Math.abs((side < 0 ? -outer.left : outer.right) - profile.halfWidth) < 1e-10);
        }
    }
    assert.throws(() => createRoadProfile({ laneCount: 98 }), /inner road edge/);
    assert.throws(() => createRoadProfile({ laneCount: Number.MAX_SAFE_INTEGER }), RangeError);
});

test('road and districts retain the reference sequence across profiles and backwards seeks', () => {
    for (const laneCount of [3, 5, 7, 9]) {
        const profile = createRoadProfile({ laneCount });
        const route = makeRoute(42, profile);
        const district = createDistricts(42);
        for (const [d, id, radius, area] of [[0, 0, 237.7560, 'retail'], [96, 1, 204.8796, 'retail'],
            [312, 3, 225.2262, 'residential'], [23960, 314, 235.6865, 'residential'],
            [100000, 1306, 237.9126, 'industrial'], [96, 1, 204.8796, 'retail']] as const) {
            route.cover(d - 48, d + 264);
            const section = route.sectionFor(d);
            assert.equal(section.id, id);
            assert.equal(section.angle, profile.sectionAngle);
            assert.ok(Math.abs(section.radius - radius) < 0.00005);
            assert.equal(district(id).district, area);
        }
    }
    assert.deepEqual(createSafeRoute(5, standard)(0, 35), [
        { from: 0, to: 23, lane: 0, nextLane: 0 },
        { from: 23, to: 25.065, lane: 0, nextLane: -1 },
        { from: 25.065, to: 50.065, lane: -1, nextLane: -1 },
    ]);
});

test('painted dividers coincide with lane boundaries without scaling the atlas tile', () => {
    for (const laneCount of [3, 5, 7, 9, 11, 97]) {
        const profile = createRoadProfile({ laneCount });
        const bands = textureBands(profile, TILE_LANES);
        const dividers = [];
        let previous = -profile.halfWidth;
        for (const { left, right, u0, u1 } of bands) {
            assert.ok(Math.abs(left - previous) < 1e-10);
            assert.ok(Math.abs((right - left) / (u1 - u0) - TILE_LANES * profile.laneWidth) < 1e-10);
            for (const u of dividerPositions(TILE_LANES)) {
                if (u > u0 && u < u1) dividers.push(left + (u - u0) * (right - left) / (u1 - u0));
            }
            previous = right;
        }
        assert.equal(previous, profile.halfWidth);
        assert.equal(dividers.length, laneCount - 1);
        for (const [i, u] of dividerPositions(laneCount).entries()) {
            assert.ok(Math.abs((dividers[i] + profile.halfWidth) / profile.width - u) < 1e-10);
        }
    }
});

test('rolling start, real traffic bodies and backwards seeks work without a renderer', () => {
    for (const laneCount of [3, 5, 7, 9]) {
        const profile = createRoadProfile({ laneCount });
        const state = createRun('night', 42, 5, true);
        const sim = createSimulation(state, profile);
        sim.step(0.35, 720, true);
        assert.equal(state.progress.distance, 0);
        const origin = state.progress.roadDistance;
        sim.start();
        assert.equal(state.progress.startDistance, origin);
        assert.equal(state.player.x, 0);
        const expected = sim.step(0, 720, true).frame;
        assert.ok(expected.cars.length > 0);
        for (const { hitbox } of expected.cars) {
            assert.equal(hitbox.halfLength, 1.8);
            assert.equal(hitbox.halfWidth, 0.9);
        }
        for (let i = 0; i < 120; i++) sim.step(1 / 60, 720, false);
        assert.ok(Math.abs(state.player.speed - state.pace.cruise) < 1e-9);
        sim.seek(10000);
        const far = sim.step(0, 720, false);
        assert.equal(far.jumped, true);
        assert.ok(far.frame.report.safePassage.length > 0);
        sim.seek(origin);
        assert.deepEqual(sim.step(0, 720, false).frame, expected);
        sim.seek(10000);
        assert.deepEqual(sim.step(0, 720, false).frame, far.frame);
    }
});

test('each difficulty sets the actual run speed and the seek timeline', () => {
    for (const [difficulty, speedMps] of [['easy', 50], ['medium', 70], ['hard', 80]] as const) {
        const state = createRun('night', 42, 5, true, difficulty);
        const sim = createSimulation(state, standard);
        sim.step(1, 720, false);
        assert.equal(state.progress.distance, 0);
        sim.start();
        sim.step(ACCEL_TIME, 720, false);
        assert.equal(state.player.speed, speedMps);
        const at = state.progress.startDistance + state.pace.distanceAt(120);
        sim.seek(at);
        assert.ok(Math.abs(state.progress.time - 120) < 1e-9);
        assert.equal(state.player.speed, state.pace.cruise);
    }
});
