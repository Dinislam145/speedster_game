import { game } from '../engine.js';
import type { FragmentView } from './fragment-view.js';

const DEGREES = Math.PI / 180;

export function bindLights(fragments: readonly FragmentView[]) {
    const { lerp, signedAngle } = game.maths;
    return game.frame('world-lights', alpha => {
        // The lighting pack reads current coordinates. Use the same render pose
        // as the model so a close lamp cannot cross its cabinet between steps.
        for (const fragment of fragments) {
            for (const piece of fragment.pieces) {
                if (!piece.lights?.length) continue;
                const anchor = piece.parts[0];
                const prev = anchor.prev;
                const x = lerp(prev.x, anchor.x, alpha);
                const y = lerp(prev.y, anchor.y, alpha);
                const z = lerp(prev.z, anchor.z, alpha);
                const yaw = prev.rot + signedAngle(prev.rot, anchor.rot) * alpha;
                const cos = Math.cos(yaw), sin = Math.sin(yaw);
                for (const { obj, spec } of piece.lights) {
                    const [ox, oy, oz] = spec.offset;
                    obj.x = x + ox * cos - oz * sin;
                    obj.y = y + oy;
                    obj.z = z + ox * sin + oz * cos;
                    obj.light3d.dir = yaw + (spec.dir ?? 0) * DEGREES;
                }
            }
        }
    });
}
