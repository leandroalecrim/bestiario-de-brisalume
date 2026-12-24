// One song for each event of the village, by its id (see js/Events.js). Like the ones of
// the places, they open with "the breeze" of the menu waltz.
import { accompany, repeat } from './notes.js';

// ---- Natal na Vila: a music box and sleigh bells ----
const christmasChords = 'C G Am F C Em F G F C Dm G Am F G C';
const natal = {
    step: 0.2,
    barSteps: 6,
    loop: true,
    parts: [
        {
            instrument: 'flute',
            echo: 2,
            notes: `
                E5 G5 C6:3 G5   | B5:2 G5 D5:3    | C6 B5 A5 E5:3     | F5:2 A5 C6:3    |
                E5 G5 C6:3 E6   | D6:2 B5 G5:3    | A5 C6 A5 F5:2 E5  | D5:4 -:2        |
                A5:2 F5 C6:3    | G5:2 E5 C5:3    | D5 F5 A5 D6:2 C6  | B5:3 G5:3       |
                A5 C6 E6 C6:2 A5 | F5 A5 C6 A5:2 F5 | G5 A5 B5 D6:2 B5 | C6:4 -:2`
        },
        { instrument: 'pluck', notes: accompany(christmasChords, 5, '1 5 3 8 5 3') },
        { instrument: 'bass', volume: 0.75, notes: accompany(christmasChords, 2, '1:3 5:3') },
        { notes: repeat('hat hat hat hat - hat', 16), volume: 1.1 }
    ]
};

// ---- Virada na Vila: a street band that can't wait for midnight ----
const newYearChords = 'F F Bb C F Dm Gm C Bb F Gm C F/Dm Gm/C F F';
const virada = {
    step: 0.15,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'brass',
            echo: 3,
            notes: `
                A4 C5 F5:2 F5 A5 F5:2    | C6:2 A5:2 F5:2 C5:2   | D5 F5 Bb5:2 Bb5 D6 Bb5:2 | C6:2 G5:2 E5:4       |
                A5:2 A5 G5 F5 A5 C6:2    | D6:3 C6 A5:4          | Bb5 A5 G5 Bb5 D6:2 Bb5:2 | C6:2 G5:2 C6:2 -:2   |
                D6:2 D6 C6 Bb5:4         | C6:2 C6 A5 F5:4       | Bb5:2 A5 G5 D5:2 G5:2    | E5 G5 C6:4 -:2       |
                A5 C6 F6:2 D6:2 A5:2     | Bb5:2 G5:2 C6:2 E5:2  | F5:2 A5:2 C6:2 A5:2      | F5:4 -:4`
        },
        { instrument: 'pluck', notes: accompany(newYearChords, 4, '- 5 8 5 - 5 10 5') },
        { instrument: 'bass', notes: accompany(newYearChords, 2, '1:2 5:2 1:2 5 8') },
        { notes: `${repeat('kick hat snare hat kick kick snare hat', 15)} | kick - snare snare kick snare snare snare`, volume: 0.75 }
    ]
};

// ---- Carnaval na Vila: a street parade that has gone around the square three times ----
const carnivalChords = 'C Am Dm G C Am Dm/G C F C Dm/G C A Dm F/G C';
const carnaval = {
    step: 0.13,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'brass',
            echo: 3,
            notes: `
                E5 G5 C6:2 G5:2 E5:2      | A5 C6 E6:2 C6:2 A5:2      | F5 A5 D6:2 A5:2 F5:2     | G5:3 A5 B5:2 D6:2        |
                E6:2 C6 G5 E5:2 G5:2      | C6:2 A5 E5 C5:2 E5:2      | D5 F5 A5:2 B5 D6 G5:2    | C6:4 -:4                 |
                - A5 A5 C6 F6:2 C6:2      | - G5 G5 C6 E6:2 C6:2      | - F5 A5 D6 B5:2 G5:2     | E5 G5 C6:2 G5:4          |
                C#6:2 E6 C#6 A5:2 G5:2    | F5:2 A5 D6 F6:2 D6:2      | C6 A5 F5:2 G5 B5 D6:2    | C6:2 G5:2 C6:2 -:2`
        },
        { instrument: 'pluck', notes: accompany(carnivalChords, 4, '- 5 8 - 10 - 8 5') },
        { instrument: 'bass', notes: accompany(carnivalChords, 2, '1:3 1 5:3 5') },
        { notes: `${repeat('kick hat snare hat hat snare kick snare', 15)} | kick snare snare - snare snare snare snare`, volume: 0.75 }
    ]
};

// The January parties go on with the song of Christmas, and the one with doughnuts, with the one of Carnival.
export const eventSongs = { natal, virada, reis: natal, galette: natal, carnaval, mardigras: carnaval };
