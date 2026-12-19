import { game } from '../../../engine.js';
import { SHOOTING_STAR as star } from '../data/environment.js';

const name = 'night-meteor';
const rng = game.rng.fork(name);

// Keep the countdown across short drives. The scene owns the layer and its step.
let nextIn = rng.between(...star.intervalSeconds);

export function previewShootingStar() {
    nextIn = 0;
}

export function shootingStarStatus() {
    return game.backdrop.failure(name) ?? `next meteor in ${nextIn.toFixed(2)} s`;
}

export function attachShootingStar() {
    game.backdrop.define({
        name,
        description: 'A falling star behind the night city skyline',
        params: {
            progress: 0, startX: 0, startY: 0, dirX: 1, dirY: 0,
            travel: star.travelPixels, tailLength: star.tailPixels[0],
            headRadius: star.headRadius, glowRadius: star.glowRadius, glowStrength: star.glowStrength,
            fadeInEnd: star.fadeInEnd, fadeOutStart: star.fadeOutStart,
        },
        colors: { core: star.core, glow: star.glow },
        code: `
            let direction = vec2<f32>(dirX, dirY);
            let travelled = progress * travel;
            let delta = px - vec2<f32>(startX, startY) - direction * travelled;
            let behind = -dot(delta, direction);
            let along = clamp(behind, 0.0, min(travelled, tailLength));
            let width = length(delta + direction * along);
            let taper = 1.0 - along / tailLength;
            let streak = taper * taper * (1.0 - smoothstep(0.0, headRadius * taper + 0.6, width));
            let radius = length(delta);
            let head = 1.0 - smoothstep(0.0, headRadius, radius);
            let halo = 1.0 - smoothstep(0.0, glowRadius, radius);
            let core = max(head, streak);
            let light = core + glowStrength * halo * halo * (1.0 - core);
            let fade = smoothstep(0.0, fadeInEnd, progress) * (1.0 - smoothstep(fadeOutStart, 1.0, progress));
            color = vec4<f32>(mix(c1.rgb, c0.rgb, core), 1.0) * (light * fade);
        `,
    });
    const layer = game.backdrop.add(name);
    layer.hide({ duration: 0 });
    let elapsed = 0;
    let duration = 0;

    game.step(name, dt => {
        nextIn -= dt;
        if (nextIn <= 0) {
            nextIn = rng.between(...star.intervalSeconds);
            duration = rng.between(...star.durationSeconds);
            elapsed = 0;
            const angle = rng.between(...star.angleDegrees) * Math.PI / 180;
            const right = rng.chance(0.5);
            const x = rng.between(...star.startX);
            layer.set({ params: {
                startX: right ? x : game.screen.width - x,
                startY: rng.between(...star.startY),
                dirX: (right ? 1 : -1) * Math.cos(angle),
                dirY: Math.sin(angle),
                tailLength: rng.between(...star.tailPixels),
            } });
            layer.show({ duration: 0 });
        }
        if (elapsed >= duration) return;
        elapsed += dt;
        if (elapsed >= duration) layer.hide({ duration: 0 });
        else layer.set('progress', elapsed / duration);
    });
}
