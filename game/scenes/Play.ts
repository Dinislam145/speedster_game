import { game } from '../engine.js';
import { advance, openRoad, run, startDrive, steer } from '../drive.js';
import { control, showGraphic } from '../interface.js';
import { dragReader } from '../input.js';

let rollingRoad: ReturnType<typeof openRoad> | undefined;

export function enterRollingDrive(draw: ReturnType<typeof openRoad>): void {
    rollingRoad = draw;
    startDrive();
    // Keep the title scene's road, vehicle and traffic alive while the race takes over.
    game.scenes.push('play', { suspend: false });
}

function showDriveControls(): () => void {
    showGraphic('telemetry', 139, 79);
    const distance = game.text('0', 52, 96, {
        align: 'left',
        font: 'mono-bold',
        size: 38,
        color: '#fff4da',
        z: 8,
    });
    const hint = showGraphic('hint', 360, 1174);
    control('pause-key', 653, 70, () => game.scenes.push('pause'));
    return () => {
        distance.text = String(Math.floor(run.distance));
        hint.visible = run.hint;
    };
}

export const Play = {
    name: 'play',
    enter(): void {
        const draw = rollingRoad ?? openRoad(false);
        rollingRoad = undefined;
        const drag = dragReader();
        const updateHud = showDriveControls();
        game.step('drive', (dt) => {
            if (game.input.keyPressed('KeyP') || game.input.keyPressed('Escape')) {
                game.scenes.push('pause');
                return;
            }
            const shift = steer(drag());
            advance(dt);
            if (draw(dt, shift / dt)) {
                game.scenes.go('title');
                return;
            }
            updateHud();
        });
    },
};
