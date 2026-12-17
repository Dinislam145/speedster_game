import { game } from '../engine.js';
import { actions } from '../gameplay/actions.js';
import { enterSession, exitSession, currentSettings, selectLocation, selectDifficulty } from '../gameplay/session.js';
import { showTitle } from '../ui/screens/title.js';
import { backPressed, startPressed } from '../input/keyboard.js';

export const Title = {
    name: 'title',
    enter(): void {
        const session = enterSession('title');
        const view = showTitle({
            ...currentSettings(), start, chooseMap: selectLocation, chooseDifficulty: selectDifficulty,
        });
        const step = game.step('rolling', dt => {
            if (backPressed()) view.back();
            if (view.canStart && startPressed()) start();
            else session.tick(dt);
        });

        function start(): void {
            if (!view.canStart || session.state.progress.started) return;
            step.cancel();
            view.hide();
            actions.start();
        }
    },
    exit: () => exitSession('title'),
};
