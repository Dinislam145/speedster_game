import type { Point, RoadOrigin, RoadSample, RoadSection } from './types.js';

function headingAt(section: RoadSection, offset: number): number {
    const { angle, radius, length } = section;
    if (angle === 0 || offset <= 0) return section.origin.heading;
    if (offset >= length) return section.origin.heading + angle;
    return section.origin.heading + (Math.sign(angle) * offset) / radius;
}

export function sectionAt(
    id: number,
    start: number,
    origin: RoadOrigin,
    geometry: Pick<RoadSection, 'length' | 'radius' | 'angle'>,
    sampleStep: number,
): RoadSection {
    const points: Point[] = [{ x: origin.x, z: origin.z }];
    const section: RoadSection = {
        id,
        start,
        end: start + geometry.length,
        origin,
        sampleStep,
        points,
        ...geometry,
    };
    for (let from = 0; from < geometry.length; from += sampleStep) {
        const step = Math.min(sampleStep, geometry.length - from);
        const heading = headingAt(section, from + step / 2);
        const previous = points[points.length - 1];
        points.push({ x: previous.x + Math.sin(heading) * step, z: previous.z - Math.cos(heading) * step });
    }
    return section;
}

export function sampleSection(section: RoadSection, distance: number): RoadSample {
    const { sampleStep } = section;
    const offset = Math.max(0, Math.min(section.length, distance - section.start));
    const index = Math.floor(offset / sampleStep);
    const remainder = offset - index * sampleStep;
    const { x, z } = section.points[index];
    const heading = headingAt(section, offset);
    const mid = headingAt(section, offset - remainder / 2);
    return {
        x: x + Math.sin(mid) * remainder,
        z: z - Math.cos(mid) * remainder,
        heading,
        sin: Math.sin(heading),
        cos: Math.cos(heading),
        sectionId: section.id,
    };
}
