import { MESH_STEP } from '../config.js';
import type { RoadFragment, RoadSample } from '../types.js';
import { sampleSection } from '../sampler.js';

export type StripBuilder = ReturnType<typeof createStripBuilder>;
type Vertex = [number, number, number, number, number, number, number, number];

export function createStripBuilder(fragment: RoadFragment, origin: RoadSample, tileLength: number) {
    const { section, start, end, tile } = fragment;
    const count = Math.ceil((end - start) / MESH_STEP);
    const samples = Array.from({ length: count + 1 }, (_, i) => {
        const distance = i === count ? end : start + ((end - start) * i) / count;
        return { ...sampleSection(section, distance), v: (distance - tile * tileLength) / tileLength };
    });
    return function strip(out: number[], low: number, y0: number, high: number, y1: number, nx: number, ny: number, u0 = 0, u1 = 1) {
        function vertex(i: number, offset: number, y: number, u: number): Vertex {
            const p = samples[i];
            return [
                p.x - origin.x + offset * p.cos,
                y,
                p.z - origin.z + offset * p.sin,
                nx * p.cos,
                ny,
                nx * p.sin,
                u,
                p.v,
            ];
        }
        for (let i = 0; i < samples.length - 1; i++) {
            const a = vertex(i, low, y0, u0),
                b = vertex(i, high, y1, u1),
                c = vertex(i + 1, high, y1, u1),
                d = vertex(i + 1, low, y0, u0);
            out.push(...a, ...b, ...c, ...a, ...c, ...d);
        }
    };
}
