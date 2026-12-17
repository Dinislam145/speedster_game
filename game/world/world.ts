import { game } from '../engine.js';
import type { LocationContext, LocationDefinition } from '../locations/types.js';
import type { RoadReader, RoadSample } from '../road/types.js';
import { fragmentAt } from '../road/fragments.js';
import { sampleSection } from '../road/sampler.js';
import { createStripBuilder } from '../road/view/road-mesh.js';
import { defineDeck } from '../road/view/road-renderer.js';
import { addSurface, type FragmentView } from './fragment-view.js';
import { makeInstancePool } from './instance-pool.js';
import { bindLights } from './lighting.js';
import { canRetire } from './streaming.js';
import { updateTransforms } from './transforms.js';

export function createWorld(definition: LocationDefinition, context: LocationContext) {
    const location = definition.create(context);
    location.applyEnvironment();
    const pool = makeInstancePool(definition.id);
    const fragments: FragmentView[] = [];
    const lights = bindLights(fragments);
    const freeSlots: number[] = [];
    let slots = 0;
    let loaded = 0;
    let retired = 0;
    function retire(fragment: FragmentView): void {
        for (const piece of fragment.pieces) pool.release(piece);
        freeSlots.push(fragment.slot);
        retired++;
    }

    function reset() {
        for (const fragment of fragments) retire(fragment);
        fragments.length = 0;
    }

    function draw(road: RoadReader, here: RoadSample, cameraTurn: number,
        range: { from: number; end: number }, jumped: boolean) {
        if (jumped) reset();
        const { from, end } = range;
        const eye = game.world3d.camera.eye;
        for (let i = fragments.length - 1; i >= 0; i--) {
            const fragment = fragments[i];
            if (fragment.end <= from && canRetire(fragment, here, eye, cameraTurn, road.profile, definition.visibility)) {
                retire(fragment);
                fragments.splice(i, 1);
            }
        }
        let cursor = fragments.at(-1)?.end ?? from;
        while (cursor < end) {
            const fragment: FragmentView = {
                ...fragmentAt(road, cursor), slot: freeSlots.pop() ?? slots++, pieces: [],
            };
            const origin = sampleSection(fragment.section, (fragment.start + fragment.end) / 2);
            const view = {
                road, origin, pool, next: fragmentAt(road, fragment.end),
                strip: createStripBuilder(fragment, origin, road.profile.fragmentLength),
            };
            const mesh = definition.id + '-deck' + fragment.slot;
            const style = location.roadStyle(fragment);
            defineDeck(mesh, road.profile, view.strip, style);
            addSurface(fragment, view, mesh, style);
            location.populateFragment(fragment, view);
            fragments.push(fragment);
            loaded++;
            cursor = fragment.end;
        }
        return {
            ...updateTransforms(fragments, here),
            fragments: fragments.length, allocated: pool.allocated, meshSlots: slots,
            preparedThrough: cursor, loaded, retired,
        };
    }

    function dispose() {
        lights.cancel();
        // Phaser owns destruction. A rolling start spans two scenes, and play's
        // handles may already be gone by the time the title exits.
        fragments.length = 0;
        location.dispose();
    }
    return { draw, dispose };
}
