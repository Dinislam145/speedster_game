import { WALK, CURB } from '../data/layout.js';
import { WINDOW_SPILL_ROAD_WIDTH, WINDOW_SPILL_LAYER_HEIGHT } from '../data/lights.js';
import { game } from '../../../engine.js';
import { MESH_STEP } from '../../../road/config.js';
import { sampleSection } from '../../../road/sampler.js';
import type { FragmentView } from '../../../world/fragment-view.js';
type Vertex = [number, number, number, number, number, number, number, number];
export function defineWindowSpill(
    halfWidth: number,
    fragment: FragmentView,
    side: number,
    centre: number,
    origin: ReturnType<typeof sampleSection>,
): string {
    const { section, start, end, slot } = fragment;
    const intervals = Math.ceil((end - start) / MESH_STEP);
    const samples = Array.from({ length: intervals + 1 }, (_, i) => {
        const distance = i === intervals ? end : start + ((end - start) * i) / intervals;
        const v =
            distance < centre
                ? (distance - start) / (2 * (centre - start))
                : 0.5 + (distance - centre) / (2 * (end - centre));
        return { ...sampleSection(section, distance), v };
    });
    const width = WALK + WINDOW_SPILL_ROAD_WIDTH;
    function vertex(i: number, outward: number, y: number): Vertex {
        const p = samples[i];
        const across = side * (halfWidth + outward);
        return [
            p.x - origin.x + across * p.cos,
            y,
            p.z - origin.z + across * p.sin,
            0,
            1,
            0,
            (outward + WINDOW_SPILL_ROAD_WIDTH) / width,
            p.v,
        ];
    }
    const verts: number[] = [];
    for (const [inner, outer, y] of [
        [-WINDOW_SPILL_ROAD_WIDTH, 0, WINDOW_SPILL_LAYER_HEIGHT],
        [0, WALK, CURB + WINDOW_SPILL_LAYER_HEIGHT],
    ] as const) {
        for (let i = 0; i < intervals; i++) {
            const a = vertex(i, inner, y),
                b = vertex(i, outer, y);
            const c = vertex(i + 1, outer, y),
                d = vertex(i + 1, inner, y);
            if (side > 0) verts.push(...a, ...b, ...c, ...a, ...c, ...d);
            else verts.push(...b, ...a, ...d, ...b, ...d, ...c);
        }
    }
    const mesh = 'night-window-spill-' + slot + '-' + side;
    game.world3d.defineMesh(mesh, new Float32Array(verts));
    return mesh;
}
