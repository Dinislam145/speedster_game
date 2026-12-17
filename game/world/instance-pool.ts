import type { game } from '../engine.js';

export interface LightAnchor {
    offset: readonly [number, number, number];
    dir?: number;
}
export type Parts = ReturnType<typeof game.modelFiles.spawn>['parts'];
export type InstancePool = ReturnType<typeof makeInstancePool>;
type PlacedLight = {
    obj: ReturnType<typeof game.lights.add>;
    spec: LightAnchor;
};
export type Piece = {
    parts: Parts;
    x: number;
    z: number;
    yaw: number;
    textures?: number[];
    thresholds?: number[];
    light?: ReturnType<typeof game.lights.add>;
    lights?: PlacedLight[];
    key: string;
    fresh: boolean;
};

export function makeInstancePool(prefix: string) {
    const available = new Map<string, Piece[]>();
    let allocated = 0;
    function take(key: string, create: (id: string) => Parts): Piece {
        const cached = available.get(key)?.pop();
        if (cached) return cached;
        const parts = create(prefix + '-' + key + '-' + allocated++);
        return { key, parts, x: 0, z: 0, yaw: 0, fresh: true };
    }
    function release(piece: Piece): void {
        for (const part of piece.parts) part.visible = false;
        piece.fresh = true;
        piece.x = piece.z = piece.yaw = 0;
        if (piece.light) piece.light.light3d.on = 0;
        for (const light of piece.lights ?? []) light.obj.light3d.on = 0;
        piece.textures = undefined;
        piece.thresholds = undefined;
        let bank = available.get(piece.key);
        if (!bank) available.set(piece.key, (bank = []));
        bank.push(piece);
    }
    return {
        take,
        release,
        get allocated() {
            return allocated;
        },
    };
}
