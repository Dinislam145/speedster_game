import { game } from './engine.js';
import { roadCheckpoint, run, seekDrive, selectNightRoute, selectTrafficSeed, toggleCollisions } from './drive.js';
import { distanceAt } from './drive-profile.js';
import { toggleHitboxes } from './hitbox-view.js';
import { toggleSafeRoute } from './traffic.js';

const LONGRUN_SECONDS = 120;

function jump(distance: number | undefined) {
    if (game.scenes.current !== 'play' || !run.started) return 'Start a drive first';
    if (distance === undefined) return 'Checkpoint unavailable on this route';
    seekDrive(distance);
    return 'Distance ' + distance + ' m';
}

export function addDebugControls(): void {
    // One state object: a second inspect.state would replace the first.
    game.inspect.state(() => ({
        ...run,
        lightsSent: game.lights.active,
        lightsAll: game.lights.all.length,
        lightsMax: game.lights.max,
    }));
    game.cheats.add({
        name: 'traffic-seed',
        args: 'seed|random',
        does: 'Set the traffic seed and restart the current drive',
        run: value => {
            const seed = Number(value);
            if (value !== 'random' && (!value || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff))
                return 'Use an unsigned 32-bit seed or random';
            selectTrafficSeed(value === 'random' ? undefined : seed);
            if (game.scenes.current === 'play' || game.scenes.current === 'title')
                game.scenes.go(game.scenes.current);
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
        name: 'probe',
        does: 'TEMP: report glow materials and spot lamps',
        run: () => {
            const lines: string[] = [];
            for (const key of ['illuminated-bollard', 'curb-light', 'vending-machine', 'minimart-facade']) {
                const model = game.modelFiles.get(key);
                if (!model) continue;
                lines.push(key + ': ' + model.parts.map((part) => {
                    const material = game.world3d.materialAt(part.material);
                    return (material?.name ?? '?').split(':').pop() + ' e=' + (material?.emissive.toFixed(2) ?? '?');
                }).join(', '));
            }
            const lamps = game.lights.all;
            lines.push('lamps ' + lamps.length + ' spots ' + lamps.filter(h => h.light3d.cone > 0).length);
            const eye = game.world3d.camera.eye;
            const ranges = lamps
                .map(h => Math.hypot(h.x - eye.x, h.y - eye.y, h.z - eye.z))
                .sort((a, b) => a - b);
            lines.push('range 160=' + (ranges[159]?.toFixed(0) ?? '-') +
                ' 256=' + (ranges[255]?.toFixed(0) ?? '-') +
                ' last=' + (ranges.at(-1)?.toFixed(0) ?? '-'));
            for (const key of ['curb-light', 'illuminated-bollard']) {
                const list = lamps.filter(h => h.id.startsWith('night-' + key + '-lamp'));
                const sample = list.slice(0, 2).map(h => {
                    const d = h.light3d;
                    return `r${d.radius.toFixed(0)} i${d.intensity.toFixed(0)} cone${(d.cone * 180 / Math.PI).toFixed(0)}` +
                        ` dir${(d.dir * 180 / Math.PI).toFixed(0)} pitch${(d.pitch * 180 / Math.PI).toFixed(0)}` +
                        ` on${d.on} y${h.y.toFixed(2)}`;
                });
                lines.push(key + ' x' + list.length + ': ' + sample.join(' | '));
            }
            return lines.join(' || ');
        },
    });
    game.cheats.add({
        name: 'route',
        args: 'seed',
        does: 'Start a reproducible night route with a numeric seed',
        run: value => {
            const seed = Number(value);
            if (!value || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
                return 'Use an unsigned 32-bit seed';
            selectNightRoute(seed);
            game.scenes.go('title');
            return 'Night route, seed ' + seed;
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
        run: () => jump(run.roadDistance - run.distance + distanceAt(LONGRUN_SECONDS)),
    });
}
