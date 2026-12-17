import { game } from '../engine.js';
import { locations, DEFAULT_LOCATION, type LocationId } from '../locations/registry.js';
import { createRoadProfile } from '../road/profile.js';
import { createWorld } from '../world/world.js';
import { createCamera } from '../camera/camera.js';
import { spawnVehicle } from '../player/view/vehicle.js';
import { DEFAULT_DIFFICULTY, type Difficulty } from '../player/config.js';
import { createTrafficView } from '../traffic/view/renderer.js';
import { createHitboxView } from '../debug/view/hitboxes.js';
import { createPathView } from '../debug/view/safe-route.js';
import { createRun } from './state.js';
import { createSimulation } from './simulation.js';

let locationId: LocationId = DEFAULT_LOCATION;
let difficulty: Difficulty = DEFAULT_DIFFICULTY;
export let location = locations[locationId];

export function currentSettings() {
    return { locationId, difficulty };
}
let profile = createRoadProfile(location.road);
let requestedLaneCount = location.road.laneCount;
let seed: number | undefined;
let fixedTrafficSeed: number | undefined;
let nextTrafficSeed: number | undefined;
let collisions = true;
let active: ReturnType<typeof createSession> | undefined;

export function prepareLocation() {
    location.prepareArt(profile);
}

function createSession(owner: 'title' | 'play') {
    seed ??= crypto.getRandomValues(new Uint32Array(1))[0];
    const trafficSeed = nextTrafficSeed ?? fixedTrafficSeed ?? game.rng.int(0, 0xffffffff);
    nextTrafficSeed = undefined;
    const state = createRun(locationId, seed, trafficSeed, owner === 'title', difficulty);
    const { player, progress } = state;
    const simulation = createSimulation(state, profile);
    const camera = createCamera();
    const world = createWorld(location, { seed, profile });
    const vehicle = spawnVehicle();
    const hitboxes = createHitboxView();
    const path = createPathView();
    const traffic = createTrafficView(trafficSeed);
    let clock = 0;

    function render(dt: number, step: ReturnType<typeof simulation.step>) {
        const { road, range, jumped, craft, frame, lateralSpeed } = step;
        clock += dt;
        const turn = camera(road, road.here, progress.roadDistance, player.x, dt);
        const stats = world.draw(road, road.here, turn, range, jumped);
        traffic(frame.cars, clock, jumped);
        path(road, progress.distance, frame);
        vehicle(player.x, lateralSpeed, player.speed / state.pace.cruise, clock, dt);
        hitboxes(craft, frame.cars);
        return {
            ...stats, ...frame.report, section: road.here.sectionId,
            angle: road.sectionFor(progress.roadDistance).angle * 180 / Math.PI,
            generated: simulation.route.created,
        };
    }

    let report = render(0, simulation.step(0, game.screen.width, false));
    function tick(dt: number) {
        const step = simulation.step(dt, game.screen.width, collisions);
        if (step.crashed) {
            game.scenes.go('title');
            return false;
        }
        report = render(dt, step);
        return true;
    }
    return {
        owner, state, profile, requestedLaneCount, simulation, tick, dispose: world.dispose,
        get report() { return report; },
    };
}

// The title owns the world through the rolling start. Direct play entries own a fresh world.
export function enterSession(scene: 'title' | 'play') {
    active ??= createSession(scene);
    return active;
}

export function exitSession(scene: 'title' | 'play') {
    if (active?.owner !== scene) return;
    active.dispose();
    active = undefined;
}

export function currentSession() {
    return active;
}

export function selectLocation(id: LocationId) {
    const next = locations[id];
    if (location === next) return;
    const nextProfile = createRoadProfile(next.road);
    next.prepareArt(nextProfile);
    locationId = id;
    location = next;
    profile = nextProfile;
    requestedLaneCount = next.road.laneCount;
    game.scenes.go('title');
}

export function selectDifficulty(value: Difficulty) {
    if (difficulty === value) return;
    difficulty = value;
    game.scenes.go('title');
}

export function selectRoute(value: number) {
    seed = value;
    game.scenes.go('title');
}

export function selectTrafficSeed(value?: number) {
    fixedTrafficSeed = value;
    if (game.scenes.current === 'play' || game.scenes.current === 'title') game.scenes.go(game.scenes.current);
}

export function setLanes(value?: number) {
    const requested = value === undefined ? location.road.laneCount : value;
    const next = createRoadProfile({ ...location.road, laneCount: requested });
    location.prepareArt(next);
    nextTrafficSeed = active?.state.seeds.traffic;
    requestedLaneCount = requested;
    profile = next;
    game.scenes.go(game.scenes.current === 'title' ? 'title' : 'play');
    return next.laneCount;
}

export function toggleCollisions() {
    collisions = !collisions;
    return collisions;
}
