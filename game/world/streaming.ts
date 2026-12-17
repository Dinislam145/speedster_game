import type { VisibilityConfig } from '../locations/types.js';
import type { Point, RoadSample } from '../road/types.js';
import type { RoadProfile } from '../road/profile.js';
import { relativePoint } from '../road/coordinates.js';
import { sampleSection } from '../road/sampler.js';
import type { FragmentView } from './fragment-view.js';

export function canRetire(fragment: FragmentView, here: RoadSample, eye: Point, cameraTurn: number,
    profile: RoadProfile, visibility: VisibilityConfig) {
    const mid = sampleSection(fragment.section, (fragment.start + fragment.end) / 2);
    const local = relativePoint(here, mid);
    const x = local.x - eye.x;
    const z = local.z - eye.z;
    // A bend can bring older buildings back into view.
    const extent = profile.halfWidth + visibility.depthBeyondEdge + profile.fragmentLength;
    const depth = x * Math.sin(cameraTurn) - z * Math.cos(cameraTurn);
    return depth <= -extent || Math.hypot(x, z) >= visibility.fogEnd + extent;
}
