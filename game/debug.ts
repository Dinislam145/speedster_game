import { game } from './engine.js';
import { currentSession, location, selectRoute, selectTrafficSeed, setLanes, toggleCollisions } from './gameplay/session.js';
import { toggleHitboxes } from './debug/view/hitboxes.js';
import { toggleSafeRoute } from './debug/view/safe-route.js';
import { inspectRun } from './debug/inspection.js';
import { roadCheckpoint } from './debug/checkpoints.js';

const LONGRUN_SECONDS = 120;

function jump(distance: number | undefined) {
    const session = currentSession();
    if (game.scenes.current !== 'play' || !session?.state.progress.started) return 'Start a drive first';
    if (distance === undefined) return 'Checkpoint unavailable on this route';
    session.simulation.seek(distance);
    return 'Distance ' + distance + ' m';
}

export function addDebugControls(): void {
    game.inspect.state(inspectRun);
    game.cheats.add({
        name: 'lanes',
        args: 'count|reset',
        does: 'Restart with the same seeds and a temporary lane count',
        run: value => {
            if (!value) return 'Use a lane count or reset';
            try {
                const count = setLanes(value === 'reset' ? undefined : Number(value));
                return 'Road lanes ' + count;
            } catch (error) {
                if (error instanceof RangeError) return error.message;
                throw error;
            }
        },
    });
    game.cheats.add({
        name: 'traffic-seed',
        args: 'seed|random',
        does: 'Set the traffic seed and restart the current drive',
        run: value => {
            const seed = Number(value);
            if (value !== 'random' && (!value || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff))
                return 'Use an unsigned 32-bit seed or random';
            selectTrafficSeed(value === 'random' ? undefined : seed);
            return 'Traffic seed ' + value;
        },
    });
    game.cheats.add({
        name: 'traffic-path',
        does: 'Toggle the safe route on the asphalt',
        run: () => toggleSafeRoute() ? 'Safe route visible' : 'Safe route hidden',
    });
    game.cheats.add({
        name: 'traffic-boxes',
        does: 'Show or hide the craft and NPC footprints',
        run: () => toggleHitboxes() ? 'Hitboxes visible' : 'Hitboxes hidden',
    });
    game.cheats.add({
        name: 'collisions',
        does: 'Toggle craft collisions for route inspection',
        run: () => toggleCollisions() ? 'Collisions on' : 'Collisions off',
    });
    game.cheats.add({
        name: 'meteor',
        does: 'Launch a shooting star on the next active frame',
        run: () => {
            if (!location.previewSkyEffect) return 'No sky effect here';
            location.previewSkyEffect();
            return 'Shooting star queued';
        },
    });
    game.cheats.add({
        name: 'probe',
        does: 'Inspect sky and lighting in the current location',
        run: () => location.probe?.() ?? 'No lighting diagnostics',
    });
    game.cheats.add({
        name: 'route',
        args: 'seed',
        does: 'Start a reproducible route with a numeric seed',
        run: value => {
            const seed = Number(value);
            if (!value || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
                return 'Use an unsigned 32-bit seed';
            selectRoute(seed);
            return 'Route, seed ' + seed;
        },
    });
    game.cheats.add({
        name: 'checkpoint',
        args: 'bend|left|wrap|shop',
        does: 'Jump to a route checkpoint',
        run: (name) => jump(roadCheckpoint(name ?? '')),
    });
    game.cheats.add({
        name: 'seek',
        args: 'metres',
        does: 'Jump to a distance on the current route',
        run: (value) => {
            const distance = Number(value);
            return value && Number.isFinite(distance) && distance >= 0 && distance <= 100_000
                ? jump(distance)
                : 'Use a distance between 0 and 100000 m';
        },
    });
    game.cheats.add({
        name: 'longrun',
        does: 'Advance to two minutes',
        run: () => {
            const state = currentSession()?.state;
            return jump(state && state.progress.startDistance + state.pace.distanceAt(LONGRUN_SECONDS));
        },
    });
}
