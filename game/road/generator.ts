import { routeHash } from '../utils/hash.js';
import { STREAM } from './config.js';
import { sampleSection, sectionAt } from './sampler.js';
import { relativePose } from './coordinates.js';
import type { RoadProfile } from './profile.js';
import type { RoadSection } from './types.js';

function sectionRadius(seed: number, id: number, profile: RoadProfile): number {
    let state = routeHash(seed ^ Math.imul(id + 1, 0x9e3779b9) ^ 0x85ebca6b);
    // Keep the radius on the third seed draw to preserve existing seeded routes.
    for (let draw = 0; draw < 3; draw++) state = routeHash(state + 0x9e3779b9);
    const { minRadius: min, maxRadius: max } = profile;
    return min + (max - min) * (state / 0x100000000);
}

export function makeRoute(seed: number, profile: RoadProfile) {
    let sections: RoadSection[] = [];
    let maxCreated = 0;
    const leadIn = sectionAt(
        -1,
        -STREAM.behind,
        { x: 0, z: STREAM.behind, heading: 0 },
        { length: STREAM.behind, angle: 0, radius: 0 },
        profile.sampleStep,
    );

    function extend(): void {
        const previous = sections.at(-1);
        const id = previous ? previous.id + 1 : 0;
        const start = previous?.end ?? 0;
        const origin = previous ? sampleSection(previous, start) : { x: 0, z: 0, heading: 0 };
        const radius = sectionRadius(seed, id, profile);
        const geometry = { length: Math.abs(profile.sectionAngle) * radius, angle: profile.sectionAngle, radius };
        sections.push(sectionAt(id, start, origin, geometry, profile.sampleStep));
        maxCreated = Math.max(maxCreated, id + 1);
    }

    function cover(from: number, through: number): void {
        if (sections.length && from < sections[0].start && sections[0].id !== 0) sections = [];
        while (!sections.length || sections[sections.length - 1].end <= through) {
            extend();
            while (sections.length > 1 && sections[0].end <= from) sections.shift();
        }
    }

    function sectionFor(distance: number): RoadSection {
        if (distance < 0) return leadIn;
        const section = sections.find((item) => item.start <= distance && distance < item.end);
        if (!section) throw new RangeError('Road has not been prepared for ' + distance + ' m');
        return section;
    }

    function sampleRoad(distance: number) {
        return sampleSection(sectionFor(distance), distance);
    }

    function readerAt(distance: number) {
        const here = sampleRoad(distance);
        return {
            profile, here, sectionFor, sampleRoad,
            poseAt: (along: number, across: number) => relativePose(here, sampleRoad(along), across),
        };
    }

    return { profile, cover, sectionFor, sampleRoad, readerAt, get created() { return maxCreated; } };
}

export type RoadRoute = ReturnType<typeof makeRoute>;
