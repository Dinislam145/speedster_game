import { game } from './engine.js';
import { spawnVehicle } from './vehicle.js';
import { CRAFT_LIMIT, CRUISE, ROLLING_SPEED, distanceAt, speedAt, timeAt } from './drive-profile.js';
import { showHitbox, spawnHitbox } from './hitbox-view.js';
import { craftHitbox, touchesCraft } from './hitbox.js';
import { buildTraffic, type TrafficReport } from './traffic.js';
import { buildNightCity } from './night-city.js';
import {
    makeRoute,
    CAMERA_LOOK_AHEAD,
    FRAGMENT_LENGTH,
    NIGHT_PROFILE,
    ROAD_WIDTH,
    type NightRoute,
} from './route.js';

const DEBUG_TOP_DOWN_CAMERA = false;
const TOP_DOWN_CAMERA_DISTANCE = 34;
// Keep the view matrix stable when the camera is almost parallel to world up.
const TOP_DOWN_CAMERA_PITCH = Math.PI / 2 - 0.0001;
const CAMERA_DISTANCE = 20.5,
    CAMERA_PITCH = 0.215,
    CAMERA_LAG = 10;
const STEERING_METRES_PER_HALF_SCREEN = 10;
let seed: number | undefined;
let trafficSeedOverride: number | undefined;
export function selectTrafficSeed(value?: number): void {
    trafficSeedOverride = value;
}
let activeRoute: NightRoute | undefined;
let startDistance = 0;
let collisionsEnabled = true;

export function toggleCollisions(): boolean {
    collisionsEnabled = !collisionsEnabled;
    return collisionsEnabled;
}

export function selectNightRoute(nextSeed: number): void {
    seed = nextSeed;
}

export function roadCheckpoint(name: string): number | undefined {
    return activeRoute?.checkpoint(name);
}

export const run = {
    started: false,
    time: 0,
    distance: 0,
    roadDistance: 0,
    speed: ROLLING_SPEED,
    x: 0,
    hint: true,
    map: 'night',
    sections: 0,
    seed: null as number | null,
    section: null as number | null,
    angle: 0,
    width: ROAD_WIDTH,
    fragments: 0,
    trafficSeed: null as number | null,
    traffic: 0,
    trafficGap: null as number | null,
    trafficSpeeds: [] as number[],
    safePassage: [] as TrafficReport['safePassage'],
    objects: 0,
    allocated: 0,
    meshSlots: 0,
    loaded: 0,
    retired: 0,
    preparedThrough: 0,
    generated: 0,
};

export function startDrive(): void {
    startDistance = run.roadDistance;
    run.started = true;
}

export function seekDrive(roadDistance: number): void {
    if (roadDistance < startDistance) startDistance = 0;
    run.distance = roadDistance - startDistance;
    run.time = timeAt(run.distance);
    run.roadDistance = roadDistance;
    run.speed = speedAt(run.time);
}

export function advance(dt: number): void {
    if (run.started) {
        run.time += dt;
        run.speed = speedAt(run.time);
        run.distance = distanceAt(run.time);
        run.roadDistance = startDistance + run.distance;
    } else {
        run.roadDistance += ROLLING_SPEED * dt;
    }
}
export function steer(deltaPixels: number): number {
    const before = run.x;
    const dx = (deltaPixels * STEERING_METRES_PER_HALF_SCREEN) / (0.5 * game.screen.width);
    run.x = Math.max(-CRAFT_LIMIT, Math.min(CRAFT_LIMIT, before + dx));
    if (Math.abs(run.x - before) > 0.001) run.hint = false;
    return run.x - before;
}
export function openRoad(rollingStart: boolean) {
    seed ??= crypto.getRandomValues(new Uint32Array(1))[0];
    const route = makeRoute(seed);
    activeRoute = route;
    const trafficSeed = trafficSeedOverride ?? game.rng.int(0, 0xffffffff);
    startDistance = 0;
    Object.assign(run, {
        started: !rollingStart,
        time: 0,
        distance: 0,
        roadDistance: 0,
        speed: ROLLING_SPEED,
        x: 0,
        hint: true,
        sections: 0,
        seed,
        section: null,
        angle: 0,
        fragments: 0,
        trafficSeed,
        traffic: 0,
        trafficGap: null,
        trafficSpeeds: [],
        safePassage: [],
        objects: 0,
        allocated: 0,
        meshSlots: 0,
        loaded: 0,
        retired: 0,
        preparedThrough: 0,
        generated: 0,
    });
    game.rig.pan = false;
    game.rig.drag = false;
    if (DEBUG_TOP_DOWN_CAMERA) game.rig.maxPitch = TOP_DOWN_CAMERA_PITCH;
    game.rig.pitch = DEBUG_TOP_DOWN_CAMERA ? TOP_DOWN_CAMERA_PITCH : CAMERA_PITCH;
    game.rig.yaw = Math.PI;
    game.rig.distance = DEBUG_TOP_DOWN_CAMERA ? TOP_DOWN_CAMERA_DISTANCE : CAMERA_DISTANCE;
    game.rig.focus(0, 1, -CAMERA_LOOK_AHEAD);
    const traffic = buildTraffic(trafficSeed, () => run);
    const drawNight = buildNightCity(route, traffic.draw);
    const vehicle = spawnVehicle();
    const footprint = spawnHitbox('craft-box');
    let cameraX = 0,
        clock = 0,
        previousX = 0,
        previousDistance = 0;
    function draw(dt: number, lateralSpeed: number): boolean {
        clock += dt;
        // Prime the route on entry and after a debug seek, before the camera or
        // the streamed meshes query the target distance.
        const from = Math.floor((run.roadDistance - NIGHT_PROFILE.behind) / FRAGMENT_LENGTH) * FRAGMENT_LENGTH;
        route.cover(from, run.roadDistance + CAMERA_LOOK_AHEAD);
        const here = route.sampleRoad(run.roadDistance);
        const ahead = route.sampleRoad(run.roadDistance + CAMERA_LOOK_AHEAD);
        run.section = here.sectionId;
        run.angle = (route.sectionFor(run.roadDistance).road.angle * 180) / Math.PI;
        game.rig.yaw = DEBUG_TOP_DOWN_CAMERA ? Math.PI : Math.PI + ahead.heading - here.heading;
        const hitbox = craftHitbox(run.x);
        const checkContact = run.started && collisionsEnabled;
        // Steering precedes forward travel. Check its sweep against the last tick's traffic.
        const steeredIntoTraffic = checkContact && previousX !== run.x
            && Math.abs(run.roadDistance - previousDistance) <= FRAGMENT_LENGTH
            && traffic.hitboxes.some(npc => touchesCraft(hitbox, npc, previousX));
        previousX = run.x;
        previousDistance = run.roadDistance;
        const desired = run.x * 0.91;
        cameraX += (desired - cameraX) * (1 - Math.exp(-CAMERA_LAG * dt));
        // Keep the ship visible even when a pointer crosses the screen in one tick.
        cameraX = Math.max(run.x - 1.45, Math.min(run.x + 1.45, cameraX));
        game.rig.focus(DEBUG_TOP_DOWN_CAMERA ? 0 : cameraX, 1, -CAMERA_LOOK_AHEAD);
        Object.assign(run, drawNight(run.roadDistance, run.time));
        run.generated = route.created;
        vehicle(run.x, lateralSpeed, run.speed / CRUISE, clock, dt);
        showHitbox(footprint, hitbox);
        return checkContact && (steeredIntoTraffic || traffic.hitboxes.some(npc => touchesCraft(hitbox, npc)));
    }
    draw(0, 0);
    return draw;
}
