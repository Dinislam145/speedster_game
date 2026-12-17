import {
    type Placement, MIN_BIN_GAP, MIN_PARK_GAP, POST_SPACING, DRAIN_SPACING,
    LANTERNS, LANTERN_HEIGHT, POST, CURB_FITTING, DRAIN_FITTING,
} from '../data/props.js';
import { WALK, CURB, GAP_EDGE_MARGIN, PARK_LANTERN_SETBACK, GAP_GARLANDS, GAP_FENCE_DEPTHS } from '../data/layout.js';
import { ROAD_STREETLIGHT } from '../data/lights.js';
import type { RoadFragment, RoadReader, Point, RoadOrigin } from '../../../road/types.js';
import { offsetAt } from '../../../road/coordinates.js';
import { sampleSection } from '../../../road/sampler.js';
import type { Catalog } from '../data/catalog.js';
import type { createDistricts } from './districts.js';
import { frontageLot } from './lots.js';
import { buildings, type BuildingPlan } from './buildings.js';
import { streetGroup } from './sidewalks.js';
import { parkGap, serviceGap, streetGap } from './gaps.js';
import { crossing, strand } from './crossings.js';
import { fragmentSeed } from './lots.js';

export type StreetItem =
    | { kind: 'building'; building: BuildingPlan }
    | { kind: 'lamp'; at: RoadOrigin; side: number }
    | { kind: 'fence'; at: RoadOrigin; index: number; side: number; span: number }
    | { kind: 'prop'; prop: Placement; at: Point; yaw: number; floor: number }
    | { kind: 'lanterns'; parts: ReturnType<typeof strand> }
    | { kind: 'bridge' };

export function planStreet(fragment: RoadFragment, nextFragment: RoadFragment, route: RoadReader,
    districts: ReturnType<typeof createDistricts>, catalog: Catalog) {
    const items: StreetItem[] = [];
    const { section, tile, start, end } = fragment;
    const { profile } = route;
    const length = end - start;
    const environment = districts(section.id);
    const tileSeed = fragmentSeed(environment.seed, tile);

    function stretchLanterns(from: Point, to: Point, height = LANTERN_HEIGHT) {
        items.push({ kind: 'lanterns', parts: strand(from, to, catalog.get(LANTERNS)!.size.x, height) });
    }
    function sidewalk(distance: number, side: number, depth: number) {
        const at = distance < end ? sampleSection(section, distance) : route.sampleRoad(distance);
        const across = side * (profile.halfWidth + WALK - depth);
        return { ...offsetAt(at, across), heading: at.heading };
    }
    const { firstDistance, spacing, side, setbackFromCurb } = ROAD_STREETLIGHT;
    // Keep the cadence along the route, including across streamed fragment boundaries.
    for (let index = Math.max(0, Math.ceil((start - firstDistance) / spacing));
        firstDistance + index * spacing < end; index++) {
        const distance = firstDistance + index * spacing;
        const at = sidewalk(distance, side, WALK - setbackFromCurb);
        items.push({ kind: 'lamp', at, side });
    }
    function parkAnchor(lot: ReturnType<typeof frontageLot>, side: number, direction: number,
        setback = PARK_LANTERN_SETBACK) {
        const at = lot.origin;
        const across = side * (profile.halfWidth + WALK + setback);
        const along = direction * lot.wallHalfWidth;
        return offsetAt(at, across, along);
    }

    function fenceBand(index: number, distance: number, depth: number, span: number, side: number) {
        items.push({ kind: 'fence', index, span, side, at: sidewalk(distance, side, depth) });
    }

    function propAt(prop: Placement, distance: number, side: number) {
        const at = sidewalk(distance - side * (prop.along ?? 0), side, prop.depth);
        const yaw = at.heading + side * Math.PI / 2 + (prop.turn ?? 0);
        const floor = CURB + (prop.base ?? 0);
        items.push({ kind: 'prop', prop, at, yaw, floor });
    }

    let frontages = 0;
    for (const side of [-1, 1]) {
        const lot = frontageLot(fragment, side, profile, districts, catalog);
        const { seed } = lot;
        const rows = buildings(lot, catalog, profile, environment.district, length, side);
        for (const building of rows) items.push({ kind: 'building', building });
        const front = rows.find(row => row.row === 0);
        const lotWidth = front ? front.size.x * front.scale : 0;
        const garage = front?.garage ?? false;
        if (front) frontages++;
        for (const prop of streetGroup(environment.district, seed, garage, lotWidth))
            propAt(prop, lot.centre, side);
        // Distances belong to the route, with each fragment owning [start, end).
        for (let index = Math.ceil(start / POST_SPACING - 0.5); (index + 0.5) * POST_SPACING < end; index++) {
            const distance = (index + 0.5) * POST_SPACING;
            propAt(POST, distance, side);
        }
        // Lit curb strips share the post spacing, offset so the two alternate.
        for (let index = Math.ceil(start / POST_SPACING); index * POST_SPACING < end; index++)
            propAt(CURB_FITTING, index * POST_SPACING, side);
        // Drains carry no light, so they keep a denser cadence of their own.
        for (let index = Math.ceil(start / DRAIN_SPACING); index * DRAIN_SPACING < end; index++)
            propAt(DRAIN_FITTING, index * DRAIN_SPACING, side);
        const next = frontageLot(nextFragment, side, profile, districts, catalog);
        // Own the open space after this frontage up to the next one, even across section seams.
        const gapStart = lot.halfWidth ? lot.centre + lot.halfWidth : start;
        const gapEnd = next.halfWidth ? next.centre - next.halfWidth : end;
        const width = gapEnd - gapStart - 2 * GAP_EDGE_MARGIN;
        const industrial = environment.district === 'industrial' || garage ||
            (next.halfWidth > 0 && next.key.startsWith('depot_'));
        const gapCentre = (gapStart + gapEnd) / 2;
        const park = !industrial && width >= MIN_PARK_GAP;
        for (const prop of streetGap(industrial, seed, width)) propAt(prop, gapCentre, side);
        if (park) {
            for (const prop of parkGap(seed, width)) propAt(prop, gapCentre, side);
            // Garlands hang between the two buildings, as deep as their side walls reach.
            if (lot.halfWidth > 0 && next.halfWidth > 0) {
                const buildingDepth = catalog.get(lot.key)!.size.z * lot.scale;
                for (const garland of GAP_GARLANDS) {
                    if (garland.depth > buildingDepth - 0.4) continue;
                    stretchLanterns(parkAnchor(lot, side, 1, garland.depth),
                        parkAnchor(next, side, -1, garland.depth), garland.height);
                }
            }
        } else if (industrial && width >= MIN_BIN_GAP) {
            for (const prop of serviceGap(seed, width)) propAt(prop, gapCentre, side);
            for (const [index, depth] of GAP_FENCE_DEPTHS.entries())
                fenceBand(index, gapCentre, depth, gapEnd - gapStart + 0.3, side);
        }
    }
    const overhead = crossing(frontages, length, tile, tileSeed, environment.district);
    if (overhead === 'lanterns') {
        const centre = (start + end) / 2;
        stretchLanterns(sidewalk(centre, -1, 0), sidewalk(centre, 1, 0));
    }
    if (overhead === 'bridge') items.push({ kind: 'bridge' });
    return items;
}
