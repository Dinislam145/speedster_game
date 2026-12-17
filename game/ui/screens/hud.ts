import { control } from '../components/button.js';
import { showGraphic } from '../components/graphic.js';
import { layout } from '../layout.js';
import { game } from '../../engine.js';
import { PAPER } from '../theme.js';

export function showHud(pause: () => void) {
    showGraphic('telemetry', ...layout.telemetry);
    const distance = game.text('0', ...layout.distance, {
        align: 'left',
        font: 'mono-bold',
        size: 38,
        color: PAPER,
        z: 8,
    });
    const hint = showGraphic('hint', ...layout.hint);
    control('pause-key', ...layout.pause, pause);
    return (run: { distance: number; hint: boolean }) => {
        distance.text = String(Math.floor(run.distance));
        hint.visible = run.hint;
    };
}
