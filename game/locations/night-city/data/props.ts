import type { District } from './districts.js';

export type Placement = {
    model: string;
    along?: number;
    // Distance of the model centre from the back edge of the sidewalk towards the road.
    depth: number;
    base?: number;
    turn?: number;
    width?: number;
    lights?: PropLight[];
    glow?: Glow[];
    spill?: PropSpill;
};
/** Ground glow that travels with the prop and stays independent of the light budget. */
export type PropSpill = { color: string; width: number; length: number; forward?: number; alpha: number };
/**
 * A lamp a prop carries. The offset is from the model's centre in metres —
 * `+x` right, `+y` up, `+z` out of its front — so the light sits on the bulb it
 * belongs to instead of at the prop's origin.
 */
export type PropLight = {
    color: string;
    radius: number;
    intensity: number;
    offset: [number, number, number];
    /** Make it a spot with this outer cone half-angle, degrees. */
    cone?: number;
    /** Full-brightness core of a spot's cone, degrees. */
    innerCone?: number;
    /** Spot pitch, degrees; positive points down, so an uplight is negative. */
    pitch?: number;
    /** Spot yaw in degrees, measured from the prop's own front (+z). */
    dir?: number;
};
/**
 * A part of the prop that burns. The material is matched by a fragment of its
 * name. The strength is baked into the model's surface once, at load, so the prop
 * is alight the moment it exists — at any distance, whether or not a light of its
 * own is near enough to be sent. The colour rides on the instance's tint, which
 * is what lets the same cabinet burn white in a garage and warm on a street.
 */
export type Glow = {
    part: string;
    color: string;
    strength: number;
};

export const POST_GLOW: Glow[] = [{ part: 'diffuser', color: '#ff6cba', strength: 2.6 }];

// The curb strip throws its light across the road, not into the ground.
export const CURB_SPILL: PropSpill = { color: '#4bb6ff', width: 2.6, length: 4.4, forward: 2.2, alpha: 0.52 };
export const CURB_GLOW: Glow[] = [{ part: 'diffuser', color: '#5cc2ff', strength: 2.4 }];
// A street drinks machine reads as the coffee machine: an ordinary warm lamp.
export const COFFEE_LIGHTS: PropLight[] = [
    { color: '#ffd8a6', radius: 5, intensity: 12, offset: [0, 0.2, 0.42] },
];
export const COFFEE_GLOW: Glow[] = [
    { part: 'shelf', color: '#ffe3b8', strength: 1.8 },
    { part: 'display', color: '#fff0d8', strength: 1.0 },
];
// The garage machine is the products one: a white cabinet light.
export const PRODUCT_LIGHTS: PropLight[] = [
    { color: '#eaf4ff', radius: 5, intensity: 14, offset: [0, 0.2, 0.3] },
];
export const PRODUCT_GLOW: Glow[] = [
    { part: 'shelf', color: '#eaf4ff', strength: 2.2 },
    { part: 'display', color: '#e6f1ff', strength: 1.2 },
];
export const RAMEN_LIGHTS: PropLight[] = [
    { color: '#ffc83d', radius: 8, intensity: 24, offset: [0, 1.24, 0.32] },
    { color: '#ff7a1f', radius: 4.5, intensity: 10, offset: [-0.55, 0.51, 0.42] },
    { color: '#ff7a1f', radius: 4.5, intensity: 10, offset: [0.55, 0.51, 0.42] },
];
export const RAMEN_GLOW: Glow[] = [
    { part: 'paper_lamps', color: '#ff9a3d', strength: 2.4 },
    { part: 'bowl_sign', color: '#ffcf55', strength: 1.6 },
];
export const TAKEAWAY_BAR_LIGHTS: PropLight[] = [
    { color: '#ff65b6', radius: 8, intensity: 24, offset: [0, 0.77, 0.39] },
    { color: '#ff4fa8', radius: 4.5, intensity: 10, offset: [-0.48, 0.77, 0.39] },
    { color: '#ff4fa8', radius: 4.5, intensity: 10, offset: [0.48, 0.77, 0.39] },
];
export const TAKEAWAY_BAR_GLOW: Glow[] = [{ part: 'counter_lamps', color: '#ff90cc', strength: 2.4 }];
export const MINIMART_LIGHTS: PropLight[] = [
    { color: '#fff1cf', radius: 9, intensity: 32, offset: [0, -0.15, 0.5] },
];
export const MINIMART_GLOW: Glow[] = [
    { part: 'glazing', color: '#fff3d6', strength: 1.8 },
    { part: 'sign_24h', color: '#fff3d6', strength: 1.5 },
];
export const TREE_SPILL: PropSpill = { color: '#5fa8ff', width: 3.2, length: 3.2, alpha: 0.46 };
// The surfaces that burn, by model. The strength here is baked into the model
// once it is loaded; the placements below choose the tint each instance wears.
export const MODEL_GLOW: Record<string, Glow[]> = {
    'illuminated-bollard': [{ part: 'diffuser', color: '#ff6cba', strength: 2.6 }],
    'curb-light': [{ part: 'diffuser', color: '#5cc2ff', strength: 2.4 }],
    'vending-machine': [
        { part: 'shelf', color: '#eaf0ff', strength: 2.2 },
        { part: 'display', color: '#e6f1ff', strength: 1.2 },
    ],
    'ramen-counter-facade': [
        { part: 'paper_lamps', color: '#ff9a3d', strength: 2.4 },
        { part: 'bowl_sign', color: '#ffcf55', strength: 1.6 },
    ],
    'takeaway-bar-facade': TAKEAWAY_BAR_GLOW,
    'minimart-facade': [
        { part: 'glazing', color: '#fff3d6', strength: 1.8 },
        { part: 'sign_24h', color: '#fff3d6', strength: 1.5 },
    ],
};
export const BENCH_PLANTER_OFFSET = 1.28;
export const BIN_DEPTH = 0.52;
export const BAG_SLOTS = [
    { along: 0.56, depth: 0, turn: 0.24 },
    { along: -0.56, depth: -0.03, turn: -0.4 },
    { along: 0.13, depth: 0.46, turn: 0.65 },
];
export const MIN_BIN_GAP = 2;
export const MIN_DOUBLE_BIN_GAP = 5;
export const MIN_PARK_GAP = 3.25;
export const MIN_DOUBLE_BENCH_GAP = 7.8;
export const PARK_BENCH_DEPTH = -0.55;
export const PARK_TREE_DEPTH = -2.05;
export const PARK_BENCH_SPACING = 3.35;
export const POST_SPACING = 30;
// Drains are paving rather than light: they keep the old, denser cadence.
export const DRAIN_SPACING = 18;
export const LANTERNS = 'market-lantern-string';
export const LANTERN_HEIGHT = 8.8;
export const GARAGE_PROPS = ['vending-machine', 'parked-scooter'] as const;
export const POST: Placement = {
    model: 'illuminated-bollard', depth: 2.37, glow: POST_GLOW,
};
// The alley between two frontages is dressed in depth bands, so the lot behind the
// sidewalk never reads as bare ground.
export const GAP_FLOOR = -0.15;
export const GAP_PATH_MODEL = 'paving-module';
export const GAP_PATH_DEPTHS = [-4.3, -7.3, -10.3, -13.3, -16.3];
export const GAP_PATH_ACROSS = 2.7;
export const GAP_COLUMN = 3.2;
export const GAP_TREE_INSET = 0.85;
export const GAP_TREE_TURNS = 8;
export const GAP_BENCH_INSET = 0.62;
export const GAP_BENCH_TURN = Math.PI / 2;
export const GAP_BENCH_MIN_WIDTH = 4.6;
export const GAP_YARD_DEPTHS = [-4.1, -5.6];
export const GROUPS = {
    ramen: [
        { model: 'ramen-counter-facade', depth: 0.44, lights: RAMEN_LIGHTS, glow: RAMEN_GLOW },
        { model: 'menu-board', along: 2.05, depth: 1.28, turn: 0.23 },
    ],
    bar: [
        { model: 'takeaway-bar-facade', depth: 0.28, lights: TAKEAWAY_BAR_LIGHTS, glow: TAKEAWAY_BAR_GLOW },
        { model: 'menu-board', along: 1.46, depth: 1.06, turn: -0.18 },
    ],
    market: [
        { model: 'minimart-facade', depth: 0.28, lights: MINIMART_LIGHTS, glow: MINIMART_GLOW },
        { model: 'delivery-crate', along: 2.42, depth: 0.42 },
    ],
    pharmacy: [{ model: 'pharmacy-blade-sign', depth: 0.06, base: 2.85, turn: -Math.PI / 2 }],
    drinks: [{ model: 'vending-machine', depth: 0.37, lights: COFFEE_LIGHTS, glow: COFFEE_GLOW }],
    rest: [
        { model: 'slatted-bench', depth: 0.46 },
        { model: 'leaf-planter', depth: 0.46, along: -BENCH_PLANTER_OFFSET },
        { model: 'leaf-planter', depth: 0.46, along: BENCH_PLANTER_OFFSET },
    ],
    greenery: [{ model: 'leaf-planter', depth: 0.70 }],
    delivery: [{ model: 'delivery-crate', depth: 0.54 }],
    scooter: [{ model: 'parked-scooter', depth: 0.68, turn: 0.16 }],
    refuse: [{ model: 'recycling-bin', depth: BIN_DEPTH }],
    bags: [{ model: 'tied-trash-bag', depth: BIN_DEPTH }],
    drain: [{ model: 'storm-drain', depth: 2.45, base: -0.021 }],
    curb: [{ model: 'curb-light', depth: 2.72, base: -0.143, spill: CURB_SPILL, glow: CURB_GLOW }],
    paving: [{ model: 'paving-module', depth: -1.38, base: -0.15 }],
    tree: [{ model: 'flowering-street-tree', depth: 1.45, spill: TREE_SPILL }],
} satisfies Record<string, Placement[]>;
export type Group = keyof typeof GROUPS;
export type Layout = { primary: Group[]; opposite: Group[] };
export const DISTRICT_GROUPS: Record<District, Layout> = {
    retail: {
        primary: ['ramen', 'market', 'bar'],
        opposite: ['market', 'drinks', 'bar', 'drinks', 'ramen'],
    },
    residential: {
        primary: ['rest', 'bar', 'drinks', 'ramen'],
        opposite: ['rest', 'greenery', 'scooter', 'drinks'],
    },
    industrial: {
        primary: ['drinks', 'bar', 'refuse'],
        opposite: ['delivery', 'refuse', 'scooter'],
    },
};
// The glowing curb strip and the storm drain, placed on their own cadences.
export const CURB_FITTING: Placement = GROUPS.curb[0];
export const DRAIN_FITTING: Placement = GROUPS.drain[0];
