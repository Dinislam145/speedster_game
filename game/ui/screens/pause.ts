import { control } from '../components/button.js';
import { showGraphic } from '../components/graphic.js';
import { layout } from '../layout.js';
import { game } from '../../engine.js';
import { SHADE } from '../theme.js';

export function showPause(resume: () => void, restart: () => void) {
    const { width, height } = game.screen;
    game.spawn({
        id: 'shade', layer: 'hud', x: width / 2, y: height / 2,
        width, height, tint: SHADE, alpha: 0.72,
    });
    showGraphic('pause-title', ...layout.title);
    control('resume', ...layout.resume, resume);
    control('restart', ...layout.restart, restart);
}
