import { type Building, GARAGE_THRESHOLD, GARAGE_PROP_CLEARANCE, GARAGE_FLOOR, GARAGE_PROP_YAW } from '../data/buildings.js';
import { PRODUCT_LIGHTS, PRODUCT_GLOW, GARAGE_PROPS } from '../data/props.js';
import openings from '../data/building-openings.json';
import type { Catalog } from '../data/catalog.js';
import { routeHash } from '../../../utils/hash.js';
import type { Point } from '../../../road/types.js';

// Only the bays a variant actually leaves open; a fully shuttered depot has none.
export function garageBays(key: Building) {
    const source = openings[key];
    return 'entries' in source ? source.entries : [];
}

export function garageContents(key: Building, catalog: Catalog, seed: number, side: number,
    scale: number, position: (x: number, z: number) => Point, yaw: number) {
    const { fit } = catalog.get(key)!;
    const bays = garageBays(key);
    // Neighbouring open bays take different props, so a garage reads as varied.
    const firstVariant = routeHash(seed) % GARAGE_PROPS.length;
    return bays.map(([x, , , bayWidth], index) => {
        const variant = (firstVariant + index) % GARAGE_PROPS.length;
        const model = GARAGE_PROPS[variant];
        const dimensions = catalog.get(model)!.size;
        const turn = GARAGE_PROP_YAW[variant];
        const halfWidth = (dimensions.x * Math.cos(turn) + dimensions.z * Math.sin(turn)) / 2;
        const halfDepth = (dimensions.x * Math.sin(turn) + dimensions.z * Math.cos(turn)) / 2;
        const offset = bayWidth / 2 - (halfWidth + GARAGE_PROP_CLEARANCE) / scale;
        const depth = GARAGE_THRESHOLD - (halfDepth + GARAGE_PROP_CLEARANCE) / scale;
        const at = position(x - fit.cx - side * offset, depth - fit.cz);
        // The products machine lights its cabinet white; the scooter carries nothing.
        return {
            model, ...at, yaw: yaw - side * turn, floor: GARAGE_FLOOR * scale - 0.02,
            garage: true,
            lights: model === 'vending-machine' ? PRODUCT_LIGHTS : undefined,
            glow: model === 'vending-machine' ? PRODUCT_GLOW : undefined,
        };
    });
}
