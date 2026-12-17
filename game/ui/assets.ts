import { game } from '../engine.js';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../player/config.js';
import { LOCATION_IDS, locations } from '../locations/registry.js';
import { INK, PAPER, ORANGE } from './theme.js';

export const frames = new Map<string, { frame: number; width: number; height: number }>();
type Brush = Parameters<Parameters<typeof game.paint>[3]>[0];

function paint(key: string, width: number, height: number, draw: (ctx: Brush) => void): void {
    frames.set(key, { frame: game.paint(key, width, height, draw), width, height });
}
function lettering(
    ctx: Brush,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    weight = 700,
): void {
    ctx.font = weight + ' ' + size + 'px Arial, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
}
function cutPanel(ctx: Brush, w: number, h: number, color: string): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h - 15);
    ctx.lineTo(w - 15, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
}

function prepareSettings(): void {
    for (const [key, label] of [['map', 'КАРТА'], ['difficulty', 'СЛОЖНОСТЬ'], ['settings-back', 'НАЗАД']]) {
        paint(key, 204, 64, c => {
            cutPanel(c, 204, 64, INK);
            c.textAlign = 'center';
            lettering(c, label, 102, 41, 22, PAPER, 800);
            c.fillStyle = ORANGE;
            c.fillRect(0, 0, 5, 64);
        });
    }
    paint('settings-panel', 592, 562, c => {
        cutPanel(c, 592, 562, '#0f202c');
        c.fillStyle = ORANGE;
        c.fillRect(0, 0, 592, 4);
    });
    for (const [key, label] of [['map-title', 'КАРТА'], ['difficulty-title', 'СЛОЖНОСТЬ']]) {
        paint(key, 440, 56, c => {
            c.textAlign = 'center';
            lettering(c, label, 220, 41, 34, PAPER, 900);
        });
    }
    for (const [key, direction] of [['map-previous', -1], ['map-next', 1]] as const) {
        paint(key, 64, 64, c => {
            cutPanel(c, 64, 64, INK);
            c.strokeStyle = PAPER;
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(32 - direction * 7, 18);
            c.lineTo(32 + direction * 7, 32);
            c.lineTo(32 - direction * 7, 46);
            c.stroke();
        });
    }
    for (const id of LOCATION_IDS) {
        paint('map-name-' + id, 424, 52, c => {
            c.textAlign = 'center';
            lettering(c, locations[id].name, 212, 37, 32, PAPER, 800);
        });
    }
    paint('map-select', 312, 68, c => {
        cutPanel(c, 312, 68, ORANGE);
        c.textAlign = 'center';
        lettering(c, 'ВЫБРАТЬ', 156, 44, 26, INK, 900);
    });
    for (const id of DIFFICULTY_ORDER) {
        const { label, speedMps } = DIFFICULTIES[id];
        for (const active of [false, true]) {
            paint('difficulty-' + id + (active ? '-active' : ''), 428, 78, c => {
                cutPanel(c, 428, 78, active ? ORANGE : INK);
                const textColor = active ? INK : PAPER;
                lettering(c, label, 26, 50, 30, textColor, 800);
                c.textAlign = 'right';
                lettering(c, speedMps + ' м/с', 400, 50, 24, textColor, 800);
            });
        }
    }
}

export function prepareInterface(): void {
    paint('masthead', 628, 154, (c) => {
        cutPanel(c, 628, 154, INK);
        c.fillStyle = ORANGE;
        c.fillRect(0, 0, 8, 154);
        c.save();
        c.translate(28, 0);
        c.transform(1, 0, -0.16, 1, 0, 0);
        lettering(c, 'SPEEDSTER', 12, 96, 94, PAPER, 900);
        c.restore();
        c.fillStyle = ORANGE;
        for (let i = 0; i < 3; i++) {
            c.beginPath();
            c.moveTo(28 + i * 12, 120);
            c.lineTo(36 + i * 12, 120);
            c.lineTo(30 + i * 12, 134);
            c.lineTo(22 + i * 12, 134);
            c.fill();
        }
        lettering(c, 'СВОБОДНЫЙ ЗАЕЗД', 79, 135, 21, '#b6d5cc');
    });
    for (const [key, label] of [
        ['start', 'СТАРТ'],
        ['resume', 'ПРОДОЛЖИТЬ'],
        ['restart', 'НАЧАТЬ СНАЧАЛА'],
    ]) {
        paint(key, 428, 78, (c) => {
            cutPanel(c, 428, 78, key === 'restart' ? INK : ORANGE);
            const color = key === 'restart' ? PAPER : INK;
            lettering(c, label, 26, 50, 31, color, 800);
            c.strokeStyle = color;
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(376, 39);
            c.lineTo(401, 39);
            c.moveTo(392, 30);
            c.lineTo(402, 39);
            c.lineTo(392, 48);
            c.stroke();
        });
    }
    paint('hint', 486, 60, (c) => {
        cutPanel(c, 486, 60, INK);
        lettering(c, 'Веди пальцем влево и вправо', 27, 39, 28, PAPER);
    });
    paint('telemetry', 218, 92, (c) => {
        cutPanel(c, 218, 92, INK);
        c.fillStyle = ORANGE;
        c.fillRect(0, 0, 6, 92);
        lettering(c, 'ДИСТАНЦИЯ / М', 20, 27, 16, '#b6d5cc');
    });
    paint('pause-key', 74, 74, (c) => {
        cutPanel(c, 74, 74, INK);
        c.fillStyle = PAPER;
        c.fillRect(23, 20, 9, 34);
        c.fillRect(42, 20, 9, 34);
    });
    prepareSettings();
    paint('pause-title', 428, 80, (c) => {
        cutPanel(c, 428, 80, INK);
        lettering(c, 'ПАУЗА', 25, 59, 57, PAPER, 900);
    });
}
