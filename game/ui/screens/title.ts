import type { LocationId } from '../../locations/registry.js';
import type { Difficulty } from '../../player/config.js';
import { control } from '../components/button.js';
import { showGraphic } from '../components/graphic.js';
import { layout } from '../layout.js';
import { showDifficultyPicker, showMapPicker } from './settings.js';

interface TitleControls {
    start(): void;
    chooseMap(id: LocationId): void;
    chooseDifficulty(value: Difficulty): void;
    locationId: LocationId;
    difficulty: Difficulty;
}

export function showTitle(controls: TitleControls) {
    const header = showGraphic('masthead', ...layout.masthead);
    let removeMenu: (() => void) | undefined;
    let removeButtons = showButtons();

    function back() {
        if (!removeMenu) return;
        removeMenu();
        removeMenu = undefined;
        removeButtons = showButtons();
    }

    function showButtons() {
        const removals = [
            control('start', ...layout.start, controls.start),
            control('map', ...layout.map, () => {
                removeButtons();
                removeMenu = showMapPicker(controls.locationId, id => {
                    if (id === controls.locationId) back();
                    else controls.chooseMap(id);
                }, back);
            }),
            control('difficulty', ...layout.difficulty, () => {
                removeButtons();
                removeMenu = showDifficultyPicker(controls.difficulty, value => {
                    if (value === controls.difficulty) back();
                    else controls.chooseDifficulty(value);
                }, back);
            }),
        ];
        return () => {
            for (const remove of removals) remove();
        };
    }

    return {
        back,
        get canStart() { return !removeMenu; },
        hide() {
            header.kill();
            if (removeMenu) removeMenu();
            else removeButtons();
        },
    };
}
