// The game's music, written for it. One small tune, "the breeze" (B D G, going
// up), ties the pieces together: it opens the menu waltz, the parade and the
// party, stops halfway when the mill stops, and comes back in a minor key, and
// then in a major one, under the lamp.
import { accompany, repeat } from './notes.js';
import { bandSongs } from './bandSongs.js';
import { eventSongs } from './eventSongs.js';
import { placeSongs } from './placeSongs.js';

// ---- Menu: a waltz that turns like the mill ----
const menuTheme = `
    B4:2 D5 G5:3    | A5:2 F#5 D5:3   | E5:2 G5 B5:3    | A5 G5 E5 C5:3 |
    D5:2 G5 B5:2 A5 | F#5:4 D5:2      | E5 F#5 G5 E5:3  | D5:4 -:2      |`;
const menuAnswer = `
    B4:2 D5 G5:3    | A5:2 F#5 D5:3   | E5:2 G5 B5:3    | C6:2 B5 G5:3  |
    A5 B5 C6 E5:3   | F#5:2 A5 D5:3   | G5:6            |`;
const menuBridge = `
    G5:4 E5:2       | F#5:4 D5:2      | E5 G5 C6 B5:3   | D5:6          |
    C5 E5 A5 G5:3   | G5:2 F#5 E5:3   | E5:2 D5 C5:2 E5 | D5:4 -:2      |`;
const menuChords = 'G D Em C G Bm C D  G D Em C Am D G G  Em Bm C G Am Em C D  G D Em C Am D G G'.replace(/  /g, ' ');

const menu = {
    step: 0.21,
    barSteps: 6,
    loop: true,
    parts: [
        { instrument: 'flute', echo: 2, notes: `${menuTheme} ${menuAnswer} -:3 D5 E5 F#5 | ${menuBridge} ${menuAnswer} -:6` },
        { instrument: 'pluck', notes: accompany(menuChords, 4, '1 5 8 10 8 5') },
        { instrument: 'bass', volume: 0.8, notes: accompany(menuChords, 2, '1:3 5:2 8') },
        { notes: `${repeat('-:6', 8)} | ${repeat('hat -:2 hat - hat', 24)}`, volume: 0.8 }
    ]
};

// ---- Match: a steady pulse that leaves room to think ----
const matchTheme = `
    D5:3 F5:3 A5:2  | G5 F5 E5 F5 D5:4 | D5:3 F5:3 Bb5:2       | A5 G5 F5 G5 E5:4 |`;
const matchChords = 'Dm Dm Bb C Dm F Gm A Dm Dm Bb C F C Gm/A Dm Bb C Am Dm Bb C F A Dm C Bb A Dm C Gm A';

const match = {
    step: 0.224,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'lead',
            volume: 0.8,
            echo: 3,
            notes: `${matchTheme}
                F5:3 A5:3 D6:2       | C6:2 A5:2 F5:4      | G5 A5 Bb5 A5 G5:2 D5:2 | E5:4 C#5:4 |
                ${matchTheme}
                A5:3 C6:3 A5:2       | G5:2 E5:2 C5:2 E5:2 | D5:2 G5:2 E5:2 C#5:2   | D5:6 -:2   |
                F5:4 D5:2 F5:2       | G5:4 E5:2 G5:2      | A5:4 C6:2 E5:2         | F5:6 -:2   |
                D5:2 F5:2 Bb5:4      | C6:2 Bb5:2 G5:4     | A5:3 G5:3 F5:2         | E5:4 -:4   |
                D5:6 -:2             | E5:6 -:2            | F5:4 D5:4              | E5:8       |
                A5:6 -:2             | G5:6 -:2            | Bb5:4 G5:4             | A5:4 C#5:2 E5:2`
        },
        { instrument: 'pluck', volume: 0.85, notes: accompany(matchChords, 4, '1 5 8 5 1 5 10 5') },
        { instrument: 'bass', notes: accompany(matchChords, 2, '1 - 1 8 - 1 5 8') },
        {
            volume: 0.75,
            notes: `${repeat('kick hat snare hat kick kick snare hat', 24)} | ${repeat('kick - hat - hat - hat -', 7)} | kick - snare - kick snare snare snare`
        }
    ]
};

// ---- Victory: each piece starts with a shot of the cutscene ----
// The first piece lasts exactly as long as its shot, and speeds up with the mill.
const victoryDawn = {
    step: 0.1375,
    barSteps: 16,
    parts: [
        { instrument: 'flute', echo: 3, notes: '-:6 D4:4 G4:3 A4:3 | B4:2 D5:2 E5:2 F#5:2 G5 A5 B5 C6 D6:4' },
        { instrument: 'pluck', notes: `-:16 | ${accompany('D', 4, '1 5 8 5 1 5 8 5 1 5 8 10 8 10 8 10')}` },
        { instrument: 'bass', notes: 'C3:16 | D3:12 D3:2 D3:2' },
        { notes: '-:16 | -:8 snare:2 snare:2 snare snare snare snare', volume: 0.5 }
    ]
};

const victoryParade = {
    step: 0.1375,
    barSteps: 16,
    loop: true,
    parts: [
        { instrument: 'brass', notes: 'B4:4 D5:4 G5:4 D5:2 G5:2 | A5:4 F#5:2 G5:2 A5:4 D5:4' },
        { instrument: 'brass', volume: 0.6, notes: 'G4:4 B4:4 D5:4 B4:2 D5:2 | F#5:4 D5:2 E5:2 F#5:4 A4:4' },
        { instrument: 'bass', notes: accompany('G D', 2, '1:4 5:4 1:4 5:4') },
        { notes: repeat('kick:4 snare:2 snare snare kick:4 snare:4', 2), volume: 0.7 }
    ]
};

const partyChords = 'G D Em C G D C/D G C D Bm Em Am D G D';
const victoryParty = {
    step: 0.1375,
    barSteps: 16,
    loop: true,
    parts: [
        {
            instrument: 'lead',
            echo: 3,
            notes: `
                B4:2 D5:2 G5:4 A5:2 G5:2 D5:4 | A5:4 F#5:2 D5:2 A5:4 -:4       | E5:2 G5:2 B5:4 A5:2 G5:2 E5:4 | C6:4 B5:2 A5:2 G5:4 E5:4 |
                D5:2 G5:2 B5:4 D6:4 B5:4      | A5:2 B5:2 A5:2 F#5:2 D5:4 F#5:4 | E5:2 G5:2 C6:4 A5:2 F#5:2 D5:4 | G5:8 -:8 |
                G5:4 E5:4 C6:4 G5:4           | F#5:4 D5:4 A5:4 F#5:4          | B5:4 F#5:4 D5:4 F#5:4         | G5:8 E5:4 G5:4 |
                C6:4 A5:4 E5:4 A5:4           | F#5:2 G5:2 A5:4 D6:4 A5:4      | B5:6 A5:2 G5:4 D5:4           | A5:8 -:8`
        },
        { instrument: 'pluck', notes: accompany(partyChords, 4, '1:2 8:2 5:2 8:2 1:2 10:2 5:2 8:2') },
        { instrument: 'bass', notes: accompany(partyChords, 2, '1:4 8:2 5:2 1:4 8:2 5:2') },
        { notes: repeat('kick:2 hat:2 snare:2 hat:2 kick:2 kick:2 snare:2 hat hat', 16), volume: 0.75 }
    ]
};

// ---- Defeat ----
const defeatStill = {
    step: 0.1,
    barSteps: 44,
    parts: [
        { instrument: 'flute', echo: 3, notes: 'B4:2 D5:2 G5:3 F5:3 D5:4 Bb4:6 G4:24' },
        { instrument: 'bass', volume: 0.7, notes: 'G2:7 -:7 Eb2:30' },
        { notes: '-:18 rain:26' }
    ]
};

const defeatStorm = {
    step: 0.1,
    barSteps: 39,
    loop: true,
    parts: [
        { instrument: 'drone', notes: 'G2:39' },
        { instrument: 'drone', volume: 0.7, notes: '-:8 D3:13 Eb3:18' },
        { notes: 'rain:39', volume: 1.3 }
    ]
};

const lampChords = 'Gm Eb Bb F Gm Eb Cm D Eb F Gm Bb Eb F G G';
const defeatLamp = {
    step: 0.29,
    barSteps: 6,
    loop: true,
    parts: [
        {
            instrument: 'flute',
            echo: 2,
            notes: `
                Bb4:2 D5 G5:3 | F5:2 Eb5 Bb4:3 | D5:2 F5 Bb5:3 | A5:2 F5 C5:3 | Bb4:2 D5 G5:3 | G5:2 F5 Eb5:3 | C5 D5 Eb5 G5:3 | F#5:4 -:2 |
                G5:4 Bb5:2    | A5:3 F5:3      | G5:2 A5 Bb5:3 | F5:4 D5:2    | Eb5:2 F5 G5:3 | A5:2 G5 F5:3  | B4:2 D5 G5:3   | G5:3 -:3`
        },
        { instrument: 'pluck', volume: 0.8, notes: accompany(lampChords, 4, '1 5 8 10 8 5') },
        { instrument: 'bass', volume: 0.7, notes: accompany(lampChords, 2, '1:6') },
        { notes: repeat('rain:48', 2), volume: 0.6 }
    ]
};

export const songs = {
    menu, match, victoryDawn, victoryParade, victoryParty, defeatStill, defeatStorm, defeatLamp, ...placeSongs, ...eventSongs, ...bandSongs
};
