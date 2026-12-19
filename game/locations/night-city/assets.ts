import { MODELS } from './data/buildings.js';
import { NIGHT_SKY } from './data/environment.js';
import { type Glow, MODEL_GLOW, LANTERNS, GARAGE_PROPS, POST, GROUPS } from './data/props.js';
import { game } from '../../engine.js';

import type { ModelMetrics } from './data/catalog.js';

export const catalog = new Map<string, ModelMetrics>();

export async function loadFonts() {
    await game.assets.load([
        { kind: 'font', key: 'chinese', family: 'Speedster Chinese', url: 'assets/chinese.woff2' },
    ]);
}

export async function loadAssets() {
    const models = new Set(Object.values(GROUPS).flat().map(p => p.model));
    for (const key of [LANTERNS, POST.model, ...GARAGE_PROPS]) models.add(key);
    await Promise.all([
        game.assets.load([NIGHT_SKY]),
        ...MODELS.map(key => game.modelFiles.load(key, 'assets/' + key + '.glb')),
        ...Array.from(models, key => game.modelFiles.load(key, 'assets/world/night_city/' + key + '.glb')),
    ]);
    for (const key of [...MODELS, ...models]) {
        const { size, fit } = game.modelFiles.get(key)!;
        catalog.set(key, { size: { x: size.x, y: size.y, z: size.z }, fit: { cx: fit.cx, cz: fit.cz } });
    }
    for (const [key, glow] of Object.entries(MODEL_GLOW)) bakeGlow(key, glow);
}

// A material is a surface many things share, so one write here lights every
// instance of the model: the prop glows from the frame it is spawned on.
function bakeGlow(key: string, glow: Glow[]): void {
    const model = game.modelFiles.get(key);
    if (!model) return;
    for (const part of model.parts) {
        const material = game.world3d.materialAt(part.material);
        if (!material) continue;
        const name = material.name.toLowerCase();
        const burn = glow.find(piece => name.includes(piece.part));
        if (burn) material.emissive = Math.max(material.emissive, burn.strength);
    }
}
