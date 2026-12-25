// The game's sound effects. Each one is a list of voices (see instruments.js),
// with the time each starts at. Nothing here depends on a particular creature.
import { pitchToFrequency, readPitch } from './notes.js';

const hz = note => pitchToFrequency(readPitch(note));

// Short notes one after the other.
const run = (notes, gap, voice) => notes.split(' ').map((note, i) => ({
    at: i * gap, wave: 'pulse25', frequency: hz(note), duration: gap, volume: 0.2, release: 0.08, ...voice
}));

const noise = (at, duration, frequency, slideTo, volume, voice) => ({
    at, wave: 'noise', filter: 'bandpass', frequency, slideTo, duration, volume, attack: duration / 3, decay: duration * 2 / 3, sustain: 0.1, ...voice
});

const thud = (at, volume) => ({ at, wave: 'triangle', frequency: 170, slideTo: 50, duration: 0.12, volume, decay: 0.12, sustain: 0 });

export const effects = {
    // Menu and table
    select: run('D5 A5', 0.045, { wave: 'pulse12' }),
    choose: [...run('A4 E5', 0.05), thud(0, 0.25)],
    opponentChoose: [...run('E4 A3', 0.06, { wave: 'pulse50', volume: 0.15 }), thud(0, 0.25)],
    openPack: [noise(0, 0.28, 900, 5200, 0.5), ...run('G4 B4 D5 A5', 0.07).map(voice => ({ ...voice, at: voice.at + 0.2 }))],
    dealCards: [noise(0, 0.09, 2600, 1300, 0.6), noise(0.11, 0.09, 3000, 1500, 0.6)],
    flipCard: [noise(0, 0.28, 800, 3600, 0.65), { at: 0.28, wave: 'pulse12', frequency: hz('D6'), duration: 0.04, volume: 0.12 }],

    // Duels
    throwElement: [noise(0, 0.4, 700, 3000, 0.45)],
    numberUp: [thud(0, 0.35), ...run('C5 D5 E5 G5 A5 C6', 0.075, { wave: 'pulse12', volume: 0.12 })],
    numberDown: [thud(0, 0.35), ...run('A4 G4 E4 D4 C4 A3', 0.075, { wave: 'pulse12', volume: 0.12 })],
    roundWon: [thud(0, 0.4), ...run('F4 C5 A5', 0.08), ...run('A4 F5 C6', 0.08, { wave: 'pulse12', volume: 0.1 })],
    roundLost: [
        thud(0, 0.4), ...run('A4 F4', 0.12, { wave: 'pulse50', volume: 0.15 }),
        { at: 0.24, wave: 'pulse50', frequency: hz('D4'), slideTo: hz('A3'), duration: 0.24, volume: 0.15, decay: 0.24, sustain: 0.3 }
    ],
    roundTied: [thud(0, 0.4), thud(0.16, 0.4), ...run('A4 A4', 0.16, { duration: 0.09 })],
    gameTied: run('D5 G4 D5 G4', 0.16, { duration: 0.12 }),

    lightLantern: [noise(0, 0.14, 1200, 4200, 0.35), ...run('B5 D6 G6', 0.07, { wave: 'triangle', volume: 0.3, release: 0.25 }).map(voice => ({ ...voice, at: voice.at + 0.08 }))],
    rivalLantern: [noise(0, 0.14, 1200, 500, 0.35), ...run('G4 D4 B3', 0.08, { wave: 'pulse50', volume: 0.1, release: 0.15 }).map(voice => ({ ...voice, at: voice.at + 0.08 }))],
    // The band agrees with the winner
    keepLantern: run('D6 B5 D6 G6', 0.08, { wave: 'pulse12', volume: 0.09, release: 0.2 }).map(voice => ({ ...voice, at: voice.at + 0.35 })),
    turnWind: [noise(0, 0.45, 500, 1900, 0.6), ...run('E5 G5 A5', 0.08, { wave: 'triangle', volume: 0.2, release: 0.15 })],
    giveKeepsake: run('E5 B5 G5 D6', 0.07, { wave: 'triangle', volume: 0.28, release: 0.2 }),
    // Paper, then the bow comes undone
    swapGifts: [noise(0, 0.12, 2200, 3800, 0.5), noise(0.14, 0.12, 2600, 4400, 0.5), ...run('G5 E5 C6 G6', 0.07, { wave: 'triangle', volume: 0.28, release: 0.25 }).map(voice => ({ ...voice, at: voice.at + 0.24 }))],
    // A slide whistle up and another down, as they pass each other
    tradeCostumes: [
        { at: 0, wave: 'triangle', frequency: hz('G4'), slideTo: hz('G5'), duration: 0.45, volume: 0.24, release: 0.08 },
        { at: 0, wave: 'pulse12', frequency: hz('E6'), slideTo: hz('E5'), duration: 0.45, volume: 0.06, release: 0.08 },
        ...run('C6 G6', 0.08, { volume: 0.12, release: 0.15 }).map(voice => ({ ...voice, at: voice.at + 0.5 }))
    ],
    // A match being struck
    spendSpark: [noise(0, 0.12, 2400, 5200, 0.4), ...run('A5 E6', 0.05, { wave: 'pulse12', volume: 0.12 }).map(voice => ({ ...voice, at: voice.at + 0.08 }))],
    askNeighbor: [thud(0, 0.25), ...run('D5 G5 B5 D6', 0.07, { wave: 'pulse12', volume: 0.14 })],
    callHelper: [thud(0, 0.25), ...run('G4 C5 E5', 0.06, { volume: 0.15 })],

    // Bestiary
    openBook: [thud(0, 0.35), noise(0.06, 0.26, 700, 2400, 0.4)],
    closeBook: [noise(0, 0.14, 1900, 700, 0.35), thud(0.13, 0.5)],
    turnPage: [noise(0, 0.2, 1300, 4200, 0.6)],
    sealedPage: [thud(0, 0.35), { at: 0.04, wave: 'pulse50', frequency: hz('G3'), duration: 0.09, volume: 0.1 }],
    newPages: [
        ...run('G4 D5 E5 B5', 0.11, { wave: 'triangle', volume: 0.35, release: 0.25 }),
        ...run('B5 E6 G6 D7', 0.055, { wave: 'pulse12', volume: 0.05, release: 0.2 }).map(voice => ({ ...voice, at: voice.at + 0.44 }))
    ],
    // The stamp on the wax, then the fanfare
    newSeal: [
        thud(0, 0.6), noise(0.02, 0.1, 700, 250, 0.4),
        ...run('D5 G5 B5', 0.09, { volume: 0.18 }).map(voice => ({ ...voice, at: voice.at + 0.2 })),
        ...run('D6 G6', 0.09, { wave: 'triangle', volume: 0.32, release: 0.35 }).map(voice => ({ ...voice, at: voice.at + 0.47 }))
    ],

    // Cutscenes
    wind: [noise(0, 2.6, 350, 1500, 0.85, { sustain: 0 }), noise(0.9, 2.4, 900, 500, 0.5, { sustain: 0 })],
    lights: run('G5 B5 D6 G6 B6', 0.09, { wave: 'pulse12', volume: 0.14, release: 0.25 }),
    thunder: [
        noise(0, 0.12, 3000, 900, 1.1, { attack: 0.004, sustain: 0.4 }),
        noise(0.05, 1.5, 420, 70, 2.2, { filter: 'lowpass', attack: 0.02, decay: 1.48, sustain: 0 })
    ],
    firework: [
        { at: 0, wave: 'pulse12', frequency: 500, slideTo: 1700, duration: 0.42, volume: 0.035, attack: 0.1 },
        noise(0.5, 0.55, 1900, 420, 0.55, { attack: 0.004, decay: 0.54, sustain: 0 })
    ]
};
