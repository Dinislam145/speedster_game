import { NIGHT_CITY_CONFIG } from '../config.js';

export const NIGHT_HAZE = '#020308';
export const NIGHT_LIGHTING = {
    // A low angled fill separates the side walls and rooflines from the dark sky.
    sun: { x: 0.55, y: -0.75, z: -0.4 },
    sunColor: '#a4b9ee',
    sunIntensity: 0.12,
    skyColor: '#bbc8e8',
    groundColor: '#8790a9',
    ambient: 0.32,
    environment: 0.09,
    fogColor: NIGHT_HAZE,
    fogStart: 150,
    fogEnd: NIGHT_CITY_CONFIG.visibility.fogEnd,
    shadows: false,
};
