export const ROAD_WIDTH = 11;
export const FRAGMENT_LENGTH = 24;
export const CAMERA_LOOK_AHEAD = 9.1;
export const ROAD_SAMPLE_STEP = 2;

export const NIGHT_PROFILE = {
    radius: [180, 260],
    corridorHalfWidth: 72,
    forward: 240,
    behind: 48,
    fogEnd: 320,
};

const TURN_ANGLE = -20 * (Math.PI / 180);
const DISTRICTS = ['retail', 'residential', 'industrial'] as const;
const CHECKPOINTS = { shop: 34, bend: 96, wrap: NIGHT_PROFILE.behind + FRAGMENT_LENGTH - 1 };

export type District = (typeof DISTRICTS)[number];
type Point = { x: number; z: number };
type Pose = Point & { heading: number };
export type RoadSample = Pose & { sin: number; cos: number; sectionId: number };
export type RoadSection = {
    readonly id: number;
    readonly start: number;
    readonly end: number;
    readonly origin: Pose;
    readonly road: {
        readonly length: number;
        readonly angle: number;
        readonly radius: number;
        readonly surface: District;
    };
    readonly environment: { readonly district: District; readonly seed: number; readonly remaining: number };
    readonly points: readonly Point[];
};

export function routeHash(value: number): number {
    value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
    value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
    return (value ^ (value >>> 15)) >>> 0;
}

function headingAt(section: RoadSection, offset: number): number {
    const { angle, radius, length } = section.road;
    if (angle === 0 || offset <= 0) return section.origin.heading;
    if (offset >= length) return section.origin.heading + angle;
    return section.origin.heading + (Math.sign(angle) * offset) / radius;
}

function sectionAt(
    id: number,
    start: number,
    origin: Pose,
    geometry: Omit<RoadSection['road'], 'surface'>,
    environment: RoadSection['environment'],
): RoadSection {
    const points: Point[] = [{ x: origin.x, z: origin.z }];
    const section: RoadSection = {
        id,
        start,
        end: start + geometry.length,
        origin,
        environment,
        points,
        road: { ...geometry, surface: environment.district },
    };
    for (let from = 0; from < geometry.length; from += ROAD_SAMPLE_STEP) {
        const step = Math.min(ROAD_SAMPLE_STEP, geometry.length - from);
        const heading = headingAt(section, from + step / 2);
        const previous = points[points.length - 1];
        points.push({ x: previous.x + Math.sin(heading) * step, z: previous.z - Math.cos(heading) * step });
    }
    return section;
}

export function sampleSection(section: RoadSection, distance: number): RoadSample {
    const offset = Math.max(0, Math.min(section.road.length, distance - section.start));
    const index = Math.floor(offset / ROAD_SAMPLE_STEP);
    const remainder = offset - index * ROAD_SAMPLE_STEP;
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

function sectionRadius(seed: number, id: number): number {
    let state = routeHash(seed ^ Math.imul(id + 1, 0x9e3779b9) ^ 0x85ebca6b);
    // Keep the radius on the third seed draw to preserve existing seeded routes.
    for (let draw = 0; draw < 3; draw++) state = routeHash(state + 0x9e3779b9);
    const [min, max] = NIGHT_PROFILE.radius;
    return min + (max - min) * (state / 0x100000000);
}

export function makeRoute(seed: number) {
    let sections: RoadSection[] = [];
    let maxCreated = 0;
    const leadIn = sectionAt(
        -1,
        -NIGHT_PROFILE.behind,
        { x: 0, z: NIGHT_PROFILE.behind, heading: 0 },
        { length: NIGHT_PROFILE.behind, angle: 0, radius: 0 },
        { district: 'retail', seed: routeHash(seed ^ 0x3c6ef372), remaining: 1 },
    );

    function environmentAt(id: number, previous?: RoadSection): RoadSection['environment'] {
        const value = routeHash(seed ^ Math.imul(id + 1, 0x6d2b79f5));
        if (id === 0) return { district: 'retail', seed: value, remaining: 2 + (value % 3) };
        if (previous && previous.environment.remaining > 1)
            return {
                district: previous.environment.district,
                seed: value,
                remaining: previous.environment.remaining - 1,
            };
        const alternatives = DISTRICTS.filter((district) => district !== previous?.environment.district);
        return {
            district: alternatives[value % alternatives.length],
            seed: value,
            remaining: 2 + ((value >>> 8) % 3),
        };
    }

    function extend(): void {
        const previous = sections.at(-1);
        const id = previous ? previous.id + 1 : 0;
        const start = previous?.end ?? 0;
        const origin = previous ? sampleSection(previous, start) : { x: 0, z: 0, heading: 0 };
        const radius = sectionRadius(seed, id);
        const geometry = { length: Math.abs(TURN_ANGLE) * radius, angle: TURN_ANGLE, radius };
        sections.push(sectionAt(id, start, origin, geometry, environmentAt(id, previous)));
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

    return {
        cover,
        sectionFor,
        sampleRoad: (distance: number) => sampleSection(sectionFor(distance), distance),
        get created() {
            return maxCreated;
        },
        checkpoint(name: string): number | undefined {
            if (name === 'left') {
                cover(CHECKPOINTS.bend, CHECKPOINTS.bend);
                const section = sectionFor(CHECKPOINTS.bend);
                return (section.start + section.end) / 2;
            }
            if (Object.hasOwn(CHECKPOINTS, name)) return CHECKPOINTS[name as keyof typeof CHECKPOINTS];
            return undefined;
        },
    };
}

export type NightRoute = ReturnType<typeof makeRoute>;
