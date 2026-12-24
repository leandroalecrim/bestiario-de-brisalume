// The cutscenes of a win, of a loss and of the end of each chapter of the journey: what each shot shows, for how long, and its caption.
// art holds the sprites: the scenery by file name, plus hero, rival and
// companions. The last shot of a scene goes on until the player leaves.
// Each shot also names its song and the sound effects that follow the drawing:
// at is the time in the shot, and every repeats the effect from then on.
import { t } from '../i18n/language.js';
import { WIDTH, HEIGHT, flipSprite } from './Stage.js';
import {
    clamp, progress, easeOut, spring,
    drawStars, drawWind, drawRain, drawConfetti, drawFireworks
} from './effects.js';

const INK = [24, 12, 56];
const NIGHT = [[12, 14, 48], [40, 52, 112], [112, 132, 192], [220, 232, 248]];
const FESTIVE = [[40, 12, 56], [144, 40, 104], [248, 144, 72], [255, 240, 176]];
const STORM = [[8, 12, 32], [32, 46, 88], [88, 116, 152], [204, 220, 224]];
const MORNING = [[20, 40, 80], [56, 120, 152], [136, 200, 184], [255, 248, 208]];
const WOOD = [[32, 16, 32], [124, 72, 48], [224, 160, 80], [255, 236, 176]];
const LAMPLIGHT = [[32, 12, 32], [112, 52, 56], [224, 136, 64], [255, 232, 160]];
const PARTY_COLORS = [[255, 200, 61], [79, 227, 160], [97, 200, 255], [255, 93, 79], [255, 244, 208]];

// Palette numbers. Each scene sets what it uses in its palettes().
const COLD = 0;
const WARM = 1;
const HERO = 2;
const COMPANIONS = 3;
const PARTY = 6;
const partyPaints = PARTY_COLORS.map((_, i) => PARTY + i);
const partyPalettes = PARTY_COLORS.map(color => [INK, INK, color, color]);
// The other rivals, at the end of the journey.
const RIVALS = PARTY + PARTY_COLORS.length;

const MILL = { x: 100, y: 30 };
const FADE = 0.35;
const PARADE_SPEED = 100;
const PARADE_GAP = 56;

const distance = (x, y, point) => Math.hypot(x - point.x, y - point.y);
const hop = (time, height) => Math.abs(Math.sin(time)) * height;
const vertical = (from, to, bottom) => (x, y) => from + (to - from) * clamp(y / bottom);

// The village with its mill. Inside the light's radius it is warm and its
// windows are lit; the wheel turns with angle, in frames.
function drawVillage(stage, art, { time, angle, light, clouds = null }) {
    stage.fill(vertical(0.2, 1.7, 80), COLD);
    drawStars(stage, time);
    if (clouds !== null) stage.sprite(art.nuvens, time * 9, clouds, { wrap: true });
    stage.sprite(art.vila, 0, 0);
    stage.sprite(art['vila-janelas'], 0, 0, { visible: (x, y) => distance(x, y, MILL) < light });
    stage.sprite(art.catavento, MILL.x - 28, MILL.y - 28, { frame: Math.floor(angle) % 8, frames: 8 });
    stage.recolor(COLD, WARM, (x, y) => (light - distance(x, y, MILL)) / 26);
}

// The creatures cross the screen in a line, each with its palette number.
const getParadeLength = count => (WIDTH + 8 + PARADE_GAP * count) / PARADE_SPEED + 0.2;

function drawParade(stage, time, art, creatures) {
    const sun = { x: 80, y: 66 };
    stage.fill((x, y) => {
        const d = distance(x, y, sun);
        return d < 34 ? 3 : Math.max(0.5 + y / 60, 2.6 - (d - 34) / 22);
    }, WARM);
    drawConfetti(stage, time, partyPaints, 30);
    creatures.forEach(({ sprite, paint }, i) => {
        const x = WIDTH + i * PARADE_GAP - time * PARADE_SPEED;
        stage.sprite(sprite, x, 27 - hop(time * 9 + i, 6), { paint });
    });
    stage.sprite(art.mureta, 0, HEIGHT - 28, { paint: WARM });
}

// The turning rays and the fireworks behind the party.
function drawPartySky(stage, time) {
    const center = { x: 80, y: 56 };
    stage.fill((x, y) => {
        const ray = (Math.atan2(y - center.y, x - center.x) / Math.PI * 9 + time * 0.6 + 100) % 2;
        return (ray < 1 ? 1.15 : 0.35) + 1.5 * clamp(1 - distance(x, y, center) / 62);
    }, WARM);
    drawFireworks(stage, time, partyPaints);
}

const victory = {
    title: t('Vitória!'),
    palettes: art => [
        NIGHT, FESTIVE, art.hero.palette,
        ...[0, 1, 2].map(i => art.companions[i]?.palette ?? FESTIVE),
        ...partyPalettes
    ],
    shots: [
        {
            length: () => 4.4,
            caption: () => t('A brisa voltou a soprar em Brisalume...'),
            song: 'victoryDawn',
            effects: [{ at: 0.4, name: 'wind' }, { at: 2.3, name: 'lights' }],
            draw(stage, time, art) {
                const turning = Math.max(0, time - 0.9);
                const angle = turning < 1.5 ? turning ** 2 * 5 : 11.25 + (turning - 1.5) * 15;
                drawVillage(stage, art, { time, angle, light: Math.max(0, time - 2.3) * 125 });
                if (time > 0.4) drawWind(stage, time - 0.4, progress(time, 0.4, 1.6));
            }
        },
        {
            length: cast => getParadeLength(cast.companions.length + 1),
            caption: ({ hero, companions }) => companions.length
                ? t('{hero} e companhia voltaram para a festa.', { hero: hero.label })
                : t('{hero} voltou para a festa.', { hero: hero.label }),
            song: 'victoryParade',
            draw(stage, time, art) {
                drawParade(stage, time, art, [art.hero, ...art.companions].map((sprite, i) => ({ sprite, paint: HERO + i })));
            }
        },
        {
            length: () => Infinity,
            still: 2.2,
            caption: ({ hero }) => t('Você venceu a partida com {hero}!', { hero: hero.label }),
            song: 'victoryParty',
            effects: [{ at: 0, every: 3.6, name: 'firework' }],
            draw(stage, time, art) {
                drawPartySky(stage, time);
                art.companions.slice(0, 2).forEach((creature, i) => {
                    const rise = spring(progress(time, 0.6 + i * 0.2, 1.1 + i * 0.2));
                    stage.sprite(creature, i ? 99 : -3, HEIGHT - rise * 63 - hop(time * 4 + i * 1.5, 3) * rise, { paint: COMPANIONS + i });
                });
                const rise = spring(progress(time, 0.1, 0.7));
                stage.sprite(art.hero, 48, HEIGHT - rise * 70 - hop(time * 4, 4) * rise, { paint: HERO });
                stage.sprite(art.mureta, 0, HEIGHT - 26, { paint: WARM });
                drawConfetti(stage, time, partyPaints);
            }
        }
    ]
};

// How bright the lightning is: two short flashes in the second shot.
const LIGHTNING = [0.9, 2.1];
const lightning = time => Math.max(0, ...LIGHTNING.map(start => time < start ? 0 : 1 - (time - start) / 0.45));

const defeat = {
    title: t('Derrota'),
    palettes: () => [STORM, LAMPLIGHT],
    shots: [
        {
            length: () => 4.4,
            caption: () => t('O cata-vento parou, e a chuva chegou a Brisalume.'),
            song: 'defeatStill',
            draw(stage, time, art) {
                const slowing = Math.min(time, 2.6);
                const angle = slowing * 12 - slowing ** 2 * 12 / 5.2;
                const light = 170 * (1 - progress(time, 1.2, 3));
                drawVillage(stage, art, { time, angle, light, clouds: -40 + easeOut(progress(time, 0.6, 3)) * 34 });
                if (time > 1.8) drawRain(stage, time, progress(time, 1.8, 3.4));
            }
        },
        {
            length: () => 3.9,
            caption: ({ rival }) => t('{rival} acendeu o último lampião do rival.', { rival: rival.label }),
            song: 'defeatStorm',
            effects: LIGHTNING.map(at => ({ at, name: 'thunder' })),
            draw(stage, time, art) {
                const flash = lightning(time);
                stage.fill((x, y) => 0.3 + y / 75 + flash * 1.9, COLD);
                stage.sprite(art.nuvens, time * 9, -8, { wrap: true, toneMap: [0, 1, 2, 3].map(tone => tone + flash * 0.8) });
                // A dark shape until the second flash shows who it is.
                const reveal = time < 2.1 ? flash * 0.8 : Math.max(flash, 0.72);
                stage.sprite(art.giantRival, 16, HEIGHT - easeOut(progress(time, 0.1, 1.7)) * 94, {
                    toneMap: [0, 1, 2, 3].map(tone => tone * reveal)
                });
                stage.sprite(art.colina, -40, HEIGHT - 18, { wrap: true });
                drawRain(stage, time);
            }
        },
        {
            length: () => Infinity,
            still: 6,
            caption: () => t('Você perdeu a partida, mas a brisa sempre volta.'),
            song: 'defeatLamp',
            draw(stage, time, art) {
                const lamp = { x: 109, y: 71 };
                const toy = { x: 133, y: 48 };
                const glow = 50 + Math.sin(time * 2.2) * 3;
                stage.fill(vertical(0.1, 1.1, 70), COLD);
                stage.sprite(art.nuvens, time * 5, -18, { wrap: true });
                stage.shade((x, y) => 1.3 * clamp(1 - distance(x, y, lamp) / glow));
                stage.sprite(art.hero, 34, 22 + (Math.sin(time * 1.8) > 0 ? 1 : 0));
                for (let y = toy.y; y < 80; y++) {
                    [0, 3, 0].forEach((tone, i) => stage.dot(toy.x - 1 + i, y, tone && 2));
                }
                stage.sprite(art.colina, 0, HEIGHT - 34, { wrap: true });
                stage.sprite(art.lampiao, lamp.x - 8, lamp.y - 14);
                // The toy wheel starts to turn again as the rain eases.
                const turning = Math.max(0, time - 2.6);
                stage.sprite(art['catavento-pequeno'], toy.x - 10, toy.y - 10, {
                    frame: Math.floor(Math.min(turning ** 2, turning * 5)) % 8, frames: 8
                });
                drawRain(stage, time, 0.75 - 0.55 * progress(time, 2, 5));
                stage.recolor(COLD, WARM, (x, y) => (glow - distance(x, y, lamp)) / 20);
            }
        }
    ]
};

// The end of the journey: the last rival gives the fire back, and all six go to
// the party. Where each of the others stands in the last shot, back row first.
const PARTY_PLACES = [{ x: 4, top: 74 }, { x: 92, top: 74 }, { x: 48, top: 80 }, { x: -12, top: 52 }, { x: 108, top: 52 }];
const EMBERS = 6;

const festival = {
    title: t('Festa!'),
    palettes: art => [
        NIGHT, FESTIVE, art.hero.palette, FESTIVE, FESTIVE, FESTIVE, ...partyPalettes,
        ...art.companions.map(({ palette }) => palette)
    ],
    shots: [
        {
            length: () => 4.4,
            caption: ({ rival }) => t('{rival} devolveu o fogo dos seis lampiões.', { rival: rival.label }),
            song: 'victoryDawn',
            effects: [{ at: 2.3, name: 'lights' }],
            draw(stage, time, art) {
                drawVillage(stage, art, { time, angle: time * 6, light: Math.max(0, time - 2.3) * 125 });
                // One flame for each lantern comes down from the chimney to the mill.
                for (let i = 0; i < EMBERS; i++) {
                    const fall = progress(time, 0.3 + i * 0.22, 1.4 + i * 0.22);
                    if (fall === 0 || fall === 1) continue;
                    const x = WIDTH - 4 - (WIDTH - 4 - MILL.x) * fall;
                    const y = 4 + i * 3 + (MILL.y - 4 - i * 3) * fall ** 2 - Math.sin(fall * Math.PI) * 8;
                    [[0, -2], [-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [0, 1]].forEach(([dx, dy]) =>
                        stage.dot(x + dx, y + dy, dy < 0 ? 2 : 3, WARM));
                }
            }
        },
        {
            length: cast => getParadeLength(cast.companions.length + 1),
            caption: () => t('Os rivais vieram para a festa, e nenhum chegou de mãos vazias.'),
            song: 'victoryParade',
            draw(stage, time, art) {
                drawParade(stage, time, art, [
                    ...art.companions.map((sprite, i) => ({ sprite, paint: RIVALS + i })), { sprite: art.hero, paint: HERO }
                ]);
            }
        },
        {
            length: () => Infinity,
            still: 2.6,
            caption: ({ rival }) => t('{rival} ganhou o lugar mais quentinho da vila.', { rival: rival.label }),
            song: 'victoryParty',
            effects: [{ at: 0, every: 3.6, name: 'firework' }],
            draw(stage, time, art) {
                drawPartySky(stage, time);
                art.companions.forEach((sprite, i) => {
                    const { x, top } = PARTY_PLACES[i % PARTY_PLACES.length];
                    const rise = spring(progress(time, 0.5 + i * 0.15, 1.1 + i * 0.15));
                    stage.sprite(sprite, x, HEIGHT - rise * top - hop(time * 4 + i * 1.3, 3) * rise, { paint: RIVALS + i });
                });
                const rise = spring(progress(time, 0.1, 0.7));
                stage.sprite(art.hero, 48, HEIGHT - rise * 58 - hop(time * 4, 3) * rise, { paint: HERO });
                stage.sprite(art.mureta, 0, HEIGHT - 18, { paint: WARM });
                drawConfetti(stage, time, partyPaints);
            }
        }
    ]
};

// The end of the second chapter: the signs are back, and the last rival finds the way home.
// Where each sign lands on the hill of the village.
const SIGN_PLACES = [8, 34, 62, 114, 138, 88];
const SIGN_GAP = 0.32;
const FIRST_SIGN = 0.7;
const signLanding = i => FIRST_SIGN + i * SIGN_GAP + 0.3;

// A small sign of a few dots, with its foot at x, y.
function drawSmallSign(stage, x, y, paint) {
    for (let up = 0; up < 14; up++) [0, 1].forEach(dx => stage.dot(x + dx, y - up, up > 11 ? 1 : 1 + dx * 0.6, paint));
    for (let row = 0; row < 7; row++) {
        const point = 3 - Math.abs(row - 3);
        for (let dx = -6; dx <= 6 + point; dx++) {
            const isEdge = row === 0 || row === 6 || dx === -6 || dx === 6 + point;
            const isText = row === 3 && dx > -4 && dx < 5 && dx !== 0;
            stage.dot(x + dx, y - 13 + row, isEdge ? 0 : isText ? 1 : 3, paint);
        }
    }
}

// Where the others stand in the last shot, at the left of the sign. The higher ones are behind.
const HOME_PLACES = [{ x: -14, top: 82 }, { x: 18, top: 50 }, { x: 24, top: 86 }, { x: -18, top: 48 }, { x: 66, top: 80 }];

const homecoming = {
    title: t('Em casa!'),
    palettes: art => [
        MORNING, FESTIVE, art.hero.palette, WOOD, FESTIVE, FESTIVE, ...partyPalettes,
        ...art.companions.map(({ palette }) => palette)
    ],
    shots: [
        {
            length: () => 4.4,
            caption: () => t('As seis placas voltaram para o lugar certo.'),
            song: 'victoryDawn',
            effects: SIGN_PLACES.map((_, i) => ({ at: signLanding(i), name: 'choose' })),
            draw(stage, time, art) {
                stage.fill(vertical(1, 2.7, 80), COLD);
                stage.sprite(art.nuvens, time * 5, -10, { wrap: true, toneMap: [2, 2.4, 2.8, 3] });
                stage.sprite(art.vila, 0, 0, { toneMap: [0, 1, 2, 3] });
                stage.sprite(art.catavento, MILL.x - 28, MILL.y - 28, { frame: Math.floor(time * 8) % 8, frames: 8 });
                SIGN_PLACES.forEach((x, i) => {
                    const fall = progress(time, signLanding(i) - 0.3, signLanding(i));
                    if (fall) drawSmallSign(stage, x, 93 - (1 - fall ** 2) * 100, COMPANIONS);
                });
            }
        },
        {
            length: cast => getParadeLength(cast.companions.length + 1),
            caption: ({ rival }) => t('Os rivais foram na frente, mostrando o caminho a {rival}.', { rival: rival.label }),
            song: 'victoryParade',
            draw(stage, time, art) {
                drawParade(stage, time, art, [
                    ...art.companions.map((sprite, i) => ({ sprite, paint: RIVALS + i })), { sprite: art.hero, paint: HERO }
                ]);
            }
        },
        {
            length: () => Infinity,
            still: 2.6,
            caption: ({ rival }) => t('{rival} chegou em casa, e agora ela tem placa na porta.', { rival: rival.label }),
            song: 'victoryParty',
            effects: [{ at: 1.3, name: 'choose' }],
            draw(stage, time, art) {
                const sun = { x: 118, y: 30 };
                stage.fill((x, y) => distance(x, y, sun) < 15 ? 3 : Math.max(0.6 + y / 62, 2.5 - (distance(x, y, sun) - 15) / 26), WARM);
                stage.sprite(art.nuvens, time * 4, -16, { paint: WARM, wrap: true, toneMap: [1.4, 1.8, 2.2, 2.7] });
                const others = art.companions.map((sprite, i) => ({ sprite, i, ...HOME_PLACES[i % HOME_PLACES.length] }));
                others.sort((a, b) => b.top - a.top).forEach(({ sprite, i, x, top }) => {
                    const rise = spring(progress(time, 0.5 + i * 0.15, 1.1 + i * 0.15));
                    stage.sprite(sprite, x, HEIGHT - rise * top - hop(time * 3 + i * 1.3, 2) * rise, { paint: RIVALS + i });
                });
                const fall = progress(time, 1, 1.3);
                const rise = spring(progress(time, 0.1, 0.7));
                stage.sprite(art.hero, 54, HEIGHT - rise * 58 - hop(time * 3, 2) * rise, { paint: HERO });
                if (fall) stage.sprite(art.placa, 112, HEIGHT - 64 - (1 - fall ** 2) * 64, { paint: COMPANIONS });
                stage.sprite(art.colina, 0, HEIGHT - 16, { paint: WARM, wrap: true });
                drawConfetti(stage, time, partyPaints);
            }
        }
    ]
};

// The end of the third chapter: the band is back, and its last song puts the rival to sleep.
// A note of a few dots, with its head at x, y.
function drawNote(stage, x, y, paint, isDouble) {
    const head = left => [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, -1], [2, -1]].forEach(([dx, dy]) => stage.dot(left + dx, y + dy, 3, paint));
    const stem = left => { for (let up = 1; up < 9; up++) stage.dot(left + 3, y - up, 3, paint); };
    head(x);
    stem(x);
    if (isDouble) {
        head(x + 6);
        stem(x + 6);
        for (let dx = 3; dx < 10; dx++) [8, 9].forEach(up => stage.dot(x + dx, y - up, 3, paint));
    } else {
        [[4, 7], [5, 6], [5, 5]].forEach(([dx, up]) => stage.dot(x + dx, y - up, 3, paint));
    }
}

// Notes that go up swaying, from the bottom of the stage to the top.
function drawNotes(stage, time, paints, count = 9) {
    for (let i = 0; i < count; i++) {
        const y = HEIGHT + 10 - (time * (13 + i % 3 * 3) + i * 41) % (HEIGHT + 22);
        drawNote(stage, 6 + i * 53 % (WIDTH - 20) + Math.sin(time * 1.6 + i) * 4, y, paints[i % paints.length], i % 2);
    }
}

function drawSnore(stage, x, y, size, paint) {
    for (let i = 0; i < size; i++) [[i, 0], [size - 1 - i, i], [i, size - 1]].forEach(([dx, dy]) => stage.dot(x + dx, y + dy, 3, paint));
}

// Where each instrument comes from, the way to the mill, and when it leaves.
const NOTE_STARTS = [[-8, 80], [30, 100], [168, 74], [150, -10], [70, -10], [-8, 20]];
const noteLeaving = i => 0.5 + i * 0.3;
// Where the others sing in the last shot. The higher ones are behind.
const SINGER_PLACES = [{ x: -18, top: 56 }, { x: 114, top: 56 }, { x: 10, top: 36 }, { x: 88, top: 36 }, { x: 48, top: 26 }];

const BEAM = 22;

const goodnight = {
    title: t('Boa noite!'),
    palettes: art => [
        NIGHT, FESTIVE, art.hero.palette, WOOD, FESTIVE, FESTIVE, ...partyPalettes,
        ...art.companions.map(({ palette }) => palette)
    ],
    shots: [
        {
            length: () => 4.4,
            caption: () => t('Os seis instrumentos voltaram para a banda.'),
            song: 'victoryDawn',
            effects: [{ at: 2.6, name: 'lights' }],
            draw(stage, time, art) {
                drawVillage(stage, art, { time, angle: time * 6, light: Math.max(0, time - 2.6) * 125 });
                NOTE_STARTS.forEach(([x, y], i) => {
                    const way = easeOut(progress(time, noteLeaving(i), noteLeaving(i) + 1.3));
                    if (way > 0 && way < 1) drawNote(stage, x + (MILL.x - x) * way, y + (MILL.y - y) * way - Math.sin(way * Math.PI) * 10, partyPaints[i % partyPaints.length], i % 2);
                });
            }
        },
        {
            length: cast => getParadeLength(cast.companions.length),
            caption: ({ rival }) => t('Todos foram ao moinho tocar para {rival}.', { rival: rival.label }),
            song: 'victoryParade',
            draw(stage, time, art) {
                drawParade(stage, time, art, art.companions.map((sprite, i) => ({ sprite, paint: RIVALS + i })));
                drawNotes(stage, time, partyPaints, 6);
            }
        },
        {
            length: () => Infinity,
            still: 4,
            caption: ({ rival }) => t('{rival} dormiu antes do refrão. Boa noite, Brisalume!', { rival: rival.label }),
            song: 'lullaby',
            draw(stage, time, art) {
                const moon = { x: 138, y: 34 };
                stage.fill((x, y) => distance(x, y, moon) < 11 ? 3 : Math.max(0.1 + y / 90, 1.7 - (distance(x, y, moon) - 11) / 20), COLD);
                drawStars(stage, time);
                stage.sprite(art.nuvens, time * 3, -22, { wrap: true, toneMap: [0.6, 1, 1.5, 2] });
                drawNotes(stage, time * 0.6, partyPaints, 7);
                // Upside down, as vampires sleep, on a beam of the mill, below the title.
                const down = easeOut(progress(time, 0.2, 1.2));
                const breath = Math.round(Math.sin(time * 1.5));
                stage.sprite(flipSprite(art.hero), 48, BEAM + 2 - (1 - down) * 80 + breath, { paint: HERO });
                for (let y = 0; y < 5; y++) {
                    for (let x = 0; x < WIDTH; x++) stage.dot(x, BEAM + y, y % 4 === 0 ? 0 : (x + y * 7) % 23 < 2 ? 1 : 2, COMPANIONS);
                }
                [0, 1, 2].forEach(i => {
                    const rise = (time * 0.45 + i / 3) % 1;
                    if (time > 1.4) drawSnore(stage, 98 + rise * 12 + Math.sin(rise * 6) * 2, 62 - rise * 28, 4 + Math.floor(rise * 4), PARTY + 4);
                });
                const singers = art.companions.map((sprite, i) => ({ sprite, i, ...SINGER_PLACES[i % SINGER_PLACES.length] }));
                singers.sort((a, b) => b.top - a.top).forEach(({ sprite, i, x, top }) => {
                    const rise = spring(progress(time, 0.5 + i * 0.15, 1.1 + i * 0.15));
                    stage.sprite(sprite, x + Math.sin(time * 1.6 + i) * 1.5, HEIGHT - rise * top, { paint: RIVALS + i });
                });
                stage.sprite(art.mureta, 0, HEIGHT - 12, { paint: WARM });
            }
        }
    ]
};

export const scenes = { win: victory, loss: defeat, journey: festival, signs: homecoming, band: goodnight };

// The shot on screen at a time, and the time since it began.
export function findShot(scene, cast, time) {
    let start = 0;
    let index = 0;
    while (time - start >= scene.shots[index].length(cast)) {
        start += scene.shots[index].length(cast);
        index += 1;
    }
    return { shot: scene.shots[index], start, time: time - start, isLast: index === scene.shots.length - 1 };
}

// The sound effects of a shot that start after one time and up to another.
export function findEffects(shot, after, until) {
    return (shot.effects ?? []).filter(({ at, every }) => {
        const latest = every && until > at ? at + Math.floor((until - at) / every) * every : at;
        return latest > after && latest <= until;
    }).map(({ name }) => name);
}

// When to stop for players who prefer no motion: the last shot, all in place.
export function getStillTime(scene, cast) {
    const lastShot = scene.shots.at(-1);
    return scene.shots.slice(0, -1).reduce((total, shot) => total + shot.length(cast), 0) + lastShot.still;
}

// Draws one moment of a scene into RGBA pixels, fading between shots.
export function drawScene(scene, stage, { cast, art, time, pixels }) {
    const { shot, time: shotTime } = findShot(scene, cast, time);
    const toEdge = Math.min(shotTime, shot.length(cast) - shotTime);
    stage.palettes = scene.palettes(art);
    shot.draw(stage, shotTime, art);
    stage.render(pixels, 3 * (1 - clamp(toEdge / FADE)));
}
