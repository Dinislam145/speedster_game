import type { RoadProfile } from '../profile.js';

export function dividerPositions(laneCount: number) {
    return Array.from({ length: laneCount - 1 }, (_, index) => (index + 1) / laneCount);
}

// Keep the outer edges of a painted tile. Repeat the interior between lane centres
// so each seam falls in bare asphalt and stripe widths stay constant in metres.
export function textureBands(profile: RoadProfile, tileLanes = profile.laneCount) {
    const { halfWidth, laneCount, laneWidth } = profile;
    if (tileLanes === laneCount) return [{ left: -halfWidth, right: halfWidth, u0: 0, u1: 1 }];
    if (tileLanes < 2 || tileLanes > laneCount) throw new RangeError('Invalid road texture span');
    const inset = 0.5 / tileLanes;
    const bands = [{ left: -halfWidth, right: -halfWidth + laneWidth / 2, u0: 0, u1: inset }];
    for (let i = 0; i < laneCount - 1; i++) {
        const left = -halfWidth + (i + 0.5) * laneWidth;
        const u0 = (i % (tileLanes - 1) + 0.5) / tileLanes;
        bands.push({ left, right: left + laneWidth, u0, u1: u0 + 1 / tileLanes });
    }
    bands.push({ left: halfWidth - laneWidth / 2, right: halfWidth, u0: 1 - inset, u1: 1 });
    return bands;
}
