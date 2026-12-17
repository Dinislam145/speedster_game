import { GAP_FENCE_SLAT } from '../data/layout.js';
import { ROAD_STREETLIGHT } from '../data/lights.js';
import { game } from '../../../engine.js';

export function defineCladBox(name: string, face: 'walls' | 'front' | 'sides', flatV: number, bottomV = flatV) {
    const primitive = game.world3d.meshVerts(game.world3d.mesh('box'));
    if (!primitive) throw new Error('The box mesh is missing');
    const box = primitive.slice();
    for (let vertex = 0; vertex < box.length; vertex += 8) {
        const nx = box[vertex + 3],
            ny = box[vertex + 4],
            nz = box[vertex + 5];
        const textured = face === 'walls' ? ny === 0 : face === 'front' ? nz !== 0 : nx !== 0;
        if (textured) continue;
        box[vertex + 6] = 0.5;
        box[vertex + 7] = ny < 0 ? bottomV : flatV;
    }
    game.world3d.defineMesh(name, box);
}
export function defineSignBox(): void {
    const source = game.world3d.meshVerts(game.world3d.mesh('box'));
    if (!source) throw new Error('The sign mesh is missing');
    const verts = source.slice();
    for (let i = 0; i < verts.length; i += 8) {
        const x = verts[i], z = verts[i + 2], nx = verts[i + 3], nz = verts[i + 5];
        // Box UVs project the same way on opposing faces. Orient each face for reading from outside.
        verts[i + 6] = 0.5 + nz * x - nx * z;
    }
    game.world3d.defineMesh('night-sign-box', verts);
}

export function defineRoadStreetlight(): void {
    const primitive = game.world3d.meshVerts(game.world3d.mesh('box'));
    if (!primitive) throw new Error('The streetlight box mesh is missing');
    const box = primitive;
    const [, height, reach] = ROAD_STREETLIGHT.light.offset;
    // The local +z axis points from the sidewalk toward the road.
    type Box = [x: number, y: number, z: number, width: number, height: number, depth: number];
    function defineBoxes(name: string, boxes: Box[]): void {
        const vertices = new Float32Array(box.length * boxes.length);
        for (const [index, [x, y, z, width, tall, length]] of boxes.entries()) {
            const start = index * box.length;
            vertices.set(box, start);
            for (let i = start; i < start + box.length; i += 8) {
                vertices[i] = vertices[i] * width + x;
                vertices[i + 1] = vertices[i + 1] * tall + y;
                vertices[i + 2] = vertices[i + 2] * length + z;
            }
        }
        game.world3d.defineMesh(name, vertices);
    }
    defineBoxes('night-road-streetlight-fixture', [
        [0, (height + 0.25) / 2, 0, 0.18, height + 0.25, 0.18],
        [0, 0.26, 0, 0.32, 0.52, 0.32],
        [0, height + 0.21, reach / 2, 0.14, 0.12, reach],
        [0, height + 0.15, reach, 0.56, 0.24, 0.84],
    ]);
    defineBoxes('night-road-streetlight-lens', [[0, height + 0.03, reach, 0.44, 0.06, 0.69]]);
}

// A slatted fence panel that closes an alley off, built in metres: it spans the
// gap between the two buildings, so slats keep their width at every gap width.
export function defineGapFence(name: string, width: number, height: number): void {
    const source = game.world3d.meshVerts(game.world3d.mesh('box'));
    if (!source) throw new Error('The box mesh is missing');
    const box: Float32Array = source;
    const verts: number[] = [];
    function part(cx: number, cy: number, cz: number, w: number, h: number, d: number): void {
        for (let i = 0; i < box.length; i += 8)
            verts.push(
                box[i] * w + cx, box[i + 1] * h + cy, box[i + 2] * d + cz,
                box[i + 3], box[i + 4], box[i + 5], 0.5, 0.5,
            );
    }
    const post = 0.1;
    const top = height + 0.08;
    part(-width / 2 + post, top / 2, 0, post * 2, top, post * 2);
    part(width / 2 - post, top / 2, 0, post * 2, top, post * 2);
    part(0, height - 0.09, 0, width - post * 2, 0.08, 0.06);
    part(0, height * 0.42, 0, width - post * 2, 0.05, 0.05);
    const slats = Math.max(2, Math.round((width - 0.4) / GAP_FENCE_SLAT));
    const slatHeight = height - 0.28;
    for (let i = 0; i < slats; i++) {
        const x = -width / 2 + 0.2 + ((width - 0.4) * (i + 0.5)) / slats;
        part(x, 0.1 + slatHeight / 2, 0, 0.07, slatHeight, 0.04);
    }
    game.world3d.defineMesh(name, new Float32Array(verts));
}
