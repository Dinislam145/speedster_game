import type { RunState } from './state.js';
import type { RoadProfile } from '../road/profile.js';
import { makeRoute } from '../road/generator.js';
import { prepareWindow, roadWindow } from '../road/fragments.js';
import { steer } from '../player/movement.js';
import { createTraffic, type CarState } from '../traffic/simulation.js';
import { craftHitbox } from '../collisions/hitbox.js';
import { touchesCraft } from '../collisions/detection.js';

const HINT_THRESHOLD = 0.001;

export function createSimulation(run: RunState, profile: RoadProfile) {
    const { seeds, progress, player, pace } = run;
    const { distanceAt, speedAt, timeAt, rolling } = pace;
    const route = makeRoute(seeds.road, profile);
    const traffic = createTraffic(seeds.traffic, profile, pace);
    let cars: CarState[] = [];
    let previousDistance = -Infinity;
    let preparedEnd: number | undefined;
    let pendingPixels = 0;

    function start() {
        progress.startDistance = progress.roadDistance;
        progress.started = true;
    }

    function seek(distance: number) {
        if (distance < progress.startDistance) progress.startDistance = 0;
        progress.distance = distance - progress.startDistance;
        progress.time = timeAt(progress.distance);
        progress.roadDistance = distance;
        player.speed = speedAt(progress.time);
        cars = [];
        pendingPixels = 0;
    }

    function step(dt: number, screenWidth: number, collisions: boolean) {
        const before = player.x;
        player.x = steer(profile, before, pendingPixels, screenWidth);
        pendingPixels = 0;
        const shift = player.x - before;
        if (Math.abs(shift) > HINT_THRESHOLD) player.hintVisible = false;
        const craft = craftHitbox(player.x);
        const check = progress.started && collisions;
        const swept = check && shift !== 0 && cars.some(car => touchesCraft(craft, car.hitbox, before));

        if (progress.started) {
            progress.time += dt;
            progress.distance = distanceAt(progress.time);
            progress.roadDistance = progress.startDistance + progress.distance;
            player.speed = speedAt(progress.time);
        } else {
            progress.roadDistance += rolling * dt;
        }
        const distance = progress.roadDistance;
        const span = roadWindow(profile, distance);
        route.cover(span.from, span.through);
        const road = route.readerAt(distance);
        const jumped = distance < previousDistance || distance - previousDistance > profile.fragmentLength;
        previousDistance = distance;
        const range = prepareWindow(road, span, jumped ? undefined : preparedEnd);
        preparedEnd = range.end;
        const frame = traffic(road, progress, range.from, range.end);
        cars = frame.cars;
        const crashed = swept || (check && cars.some(car => touchesCraft(craft, car.hitbox)));
        return { road, range, jumped, craft, frame, crashed, lateralSpeed: dt ? shift / dt : 0 };
    }

    return { start, seek, step, route, steer(pixels: number) { pendingPixels += pixels; } };
}
