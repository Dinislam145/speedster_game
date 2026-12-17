import { game } from '../engine.js';
import type { FragmentView } from './fragment-view.js';
import type { RoadSample } from '../road/types.js';
import { relativePoint } from '../road/coordinates.js';

export function updateTransforms(fragments: readonly FragmentView[], here: RoadSample) {
    const eye = game.world3d.camera.eye;
    let objects = 0;
    const sections = new Set<number>();
    for (const fragment of fragments) {
        sections.add(fragment.section.id);
        for (const piece of fragment.pieces) {
            const local = relativePoint(here, piece);
            for (const obj of piece.parts) {
                obj.x = local.x;
                obj.z = local.z;
                obj.rot = piece.yaw - here.heading;
                if (piece.textures && piece.thresholds) {
                    const range = Math.hypot(obj.x - eye.x, obj.y - eye.y, obj.z - eye.z);
                    let level = 0;
                    while (level < piece.thresholds.length && range >= piece.thresholds[level]) level++;
                    obj.frame = piece.textures[level];
                }
                if (piece.fresh) obj.snap();
                objects++;
            }
            piece.fresh = false;
        }
    }
    return { objects, sections: sections.size };
}
