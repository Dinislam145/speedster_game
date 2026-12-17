import { game } from '../../engine.js';
import { LOCATION_IDS, locationPreviewKey, type LocationId } from '../../locations/registry.js';
import { DIFFICULTY_ORDER, type Difficulty } from '../../player/config.js';
import { control } from '../components/button.js';
import { showGraphic } from '../components/graphic.js';
import { layout } from '../layout.js';
import { SHADE } from '../theme.js';

function showPanel(kind: 'map' | 'difficulty', back: () => void) {
    const { width, height } = game.screen;
    const shade = game.spawn({
        id: 'settings-shade', layer: 'hud', x: width / 2, y: height / 2,
        width, height, tint: SHADE, alpha: 0.74,
    });
    const panel = showGraphic('settings-panel', ...layout.settingsPanel);
    const heading = showGraphic(kind + '-title', ...layout.settingsTitle);
    const removeBack = control('settings-back', ...layout.settingsBack, back);
    return () => {
        shade.kill();
        panel.kill();
        heading.kill();
        removeBack();
    };
}

export function showMapPicker(selected: LocationId, choose: (id: LocationId) => void, back: () => void) {
    const removePanel = showPanel('map', back);
    let index = LOCATION_IDS.indexOf(selected);
    const [x, y] = layout.mapPreview;
    const picture = game.spawn({
        id: 'map-preview', layer: 'hud', x, y, width: 364, height: 219,
        texture: locationPreviewKey(selected),
    });
    let label = showGraphic('map-name-' + selected, ...layout.mapName);

    function step(direction: number) {
        index = (index + direction + LOCATION_IDS.length) % LOCATION_IDS.length;
        const id = LOCATION_IDS[index];
        picture.frame = game.assets.frame(locationPreviewKey(id)).index;
        label.kill();
        label = showGraphic('map-name-' + id, ...layout.mapName);
    }

    const disabled = LOCATION_IDS.length < 2;
    const removePrevious = control('map-previous', ...layout.mapPrevious, () => step(-1), { disabled });
    const removeNext = control('map-next', ...layout.mapNext, () => step(1), { disabled });
    const removeSelect = control('map-select', ...layout.mapSelect, () => choose(LOCATION_IDS[index]));
    return () => {
        picture.kill();
        label.kill();
        removePrevious();
        removeNext();
        removeSelect();
        removePanel();
    };
}

export function showDifficultyPicker(selected: Difficulty, choose: (value: Difficulty) => void, back: () => void) {
    const removePanel = showPanel('difficulty', back);
    const options = DIFFICULTY_ORDER.map((id, i) => {
        const key = 'difficulty-' + id;
        const [x, y] = layout.difficultyOptions[i];
        return control(key, x, y, () => choose(id), { art: id === selected ? key + '-active' : key });
    });
    return () => {
        for (const remove of options) remove();
        removePanel();
    };
}
