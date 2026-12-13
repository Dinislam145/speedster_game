import { advance, openRoad, run } from '../drive.js';
import { game } from '../engine.js';
import { control, showGraphic } from '../interface.js';
import { enterRollingDrive } from './Play.js';

export const Title = {
    name: 'title',
    enter(): void {
        const draw = openRoad(true);
        const masthead = showGraphic('masthead', 360, 133);
        const removeStart = control('start', 360, 1174, start);
        const step = game.step('rolling', (dt) => {
            if (game.input.keyPressed('Space') || game.input.keyPressed('Enter')) start();
            else {
                advance(dt);
                draw(dt, 0);
            }
        });

        function start(): void {
            if (run.started) return;
            step.cancel();
            masthead.kill();
            removeStart();
            enterRollingDrive(draw);
        }
    },
};
