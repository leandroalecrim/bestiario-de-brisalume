// One song for each place of the village (see js/Places.js). All of them quote the first notes of
// the menu waltz, "the breeze" (degrees 3, 5 and 8 of a chord, going up).
import { accompany, repeat } from './notes.js';

// ---- Ponte do Rio: the water goes by under a calm stroll ----
const bridgeChords = 'F C Dm Bb F C Bb C Dm Am Bb F Gm C F F';
const ponte = {
    step: 0.19,
    barSteps: 6,
    loop: true,
    parts: [
        {
            instrument: 'flute',
            echo: 2,
            notes: `
                A4 C5 F5:2 E5 D5 | E5:2 D5 C5:3      | F5:2 E5 D5 A4 D5 | D5:4 -:2 |
                A4 C5 F5:2 G5 A5 | G5:2 E5 C5:3      | D5 F5 Bb5:2 A5 F5 | G5:4 -:2 |
                A5:3 F5:3        | E5:2 F5 E5 C5 A4  | D5:3 F5:3        | C5:4 -:2 |
                Bb4 D5 G5:2 F5 D5 | E5:2 F5 G5:3     | A5:2 G5 F5 C5 A4 | F5:4 -:2`
        },
        { instrument: 'pluck', notes: accompany(bridgeChords, 4, '1 5 8 10 8 5') },
        { instrument: 'bass', volume: 0.8, notes: accompany(bridgeChords, 2, '1:3 5:3') },
        { notes: repeat('kick - - hat - hat', 16), volume: 0.6 }
    ]
};

// ---- Clareira da Mata: small feet hopping between mushrooms ----
const woodsChords = 'C C F G C Am F/G C Am Em F C Dm G C G';
const mata = {
    step: 0.17,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'flute',
            echo: 3,
            notes: `
                E5 G5 C6:2 G5 E5 C5:2 | G5 - E5 - D5 E5 C5:2 | A4 C5 F5:2 A5 F5 C5:2   | B4 D5 G5:4 -:2 |
                E5 G5 C6:2 B5 G5 E5:2 | A5 - E5 - C5 D5 E5:2 | F5 A5 C6 A5 G5 F5 D5 B4 | C5:4 -:4       |
                C6:3 A5:3 E5:2        | G5:3 E5:3 B4:2       | A4 C5 F5 A5 G5 F5 E5 F5 | G5:4 E5:4      |
                F5:2 D5:2 A5:2 F5:2   | G5 F5 D5 B4 G4:4     | E5 G5 C6:2 E6:2 C6:2    | B5:2 G5:2 D5:2 -:2`
        },
        { instrument: 'pluck', notes: accompany(woodsChords, 4, '1 - 5 - 8 - 5 10') },
        { instrument: 'bass', volume: 0.85, notes: accompany(woodsChords, 2, '1:2 -:2 5:2 -:2') },
        { notes: repeat('kick - hat - - hat snare -', 16), volume: 0.5 }
    ]
};

// ---- Moinho de Vento: a waltz that turns too fast ----
const millChords = 'Em D C B Em G Am B G D Am Em C G Am B Em D C D Em C B Em';
const moinho = {
    step: 0.15,
    barSteps: 6,
    loop: true,
    parts: [
        {
            instrument: 'lead',
            volume: 0.8,
            echo: 2,
            notes: `
                E5 G5 B5 G5 E5 B4 | F#5:2 D5 A4:3        | E5 G5 C6 G5 E5 C5    | D#5:2 F#5 B5:3     |
                G5:2 A5 B5:3      | D6:2 B5 G5:3         | C6 B5 A5 G5 A5 C6    | B5:4 -:2           |
                B4 D5 G5:4        | A5:2 F#5 D5:3        | C5 E5 A5:4           | G5:2 E5 B4:3       |
                E5 G5 C6:4        | B5:2 G5 D5:3         | A5 B5 C6 A5 E5 C5    | B4 D#5 F#5 B5:3    |
                E5 G5 B5 G5 E5 B4 | F#5 A5 D6 A5 F#5 D5  | G5 C6 E6 C6 G5 E5    | A5:3 F#5:3         |
                B5:2 G5 E5:3      | C6:2 G5 E5:3         | D#5 F#5 B5 A5 F#5 D#5 | E5:4 -:2`
        },
        { instrument: 'pluck', notes: accompany(millChords, 4, '1 5 8 10 8 5') },
        { instrument: 'bass', notes: accompany(millChords, 2, '1:3 5:3') },
        { notes: repeat('kick - hat snare - hat', 24), volume: 0.6 }
    ]
};

// ---- Sótão da Casa Velha: tiptoes on boards that creak ----
const atticChords = 'Am Am Dm E Am F Dm E Dm Am E Am F C E E';
const sotao = {
    step: 0.25,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'flute',
            echo: 3,
            notes: `
                C5 - E5 - A5:2 G#5 A5 | E5:2 D#5 E5 C5:2 -:2 | D5 - F5 - A5:2 G#5 A5   | B5:2 G#5:2 E5:4 |
                C5 - E5 - A5:2 B5 C6  | A5:2 F5:2 C5:2 -:2   | D5 F5 A5 F5 D5:2 F5:2   | E5:3 D#5 E5:4   |
                F5:3 E5 D5:4          | C5:3 B4 A4:4         | B4 - G#4 - B4 - D5 -    | C5:2 B4:2 A4:4  |
                A4 C5 F5:2 E5 F5 C5:2 | E5 G5 C6:2 G5:4      | B5 - G#5 - E5 - D5 -    | G#4:2 B4:2 E5:2 -:2`
        },
        { instrument: 'pluck', volume: 0.8, notes: accompany(atticChords, 4, '1 - 8 - 5 - 10 -') },
        { instrument: 'bass', volume: 0.8, notes: accompany(atticChords, 2, '1:2 -:2 5:2 -:2') },
        { notes: repeat('kick - - hat - - hat -', 16), volume: 0.5 }
    ]
};

// ---- Padaria da Serra: little bells, snow outside and dough inside ----
const bakeryChords = 'D A Bm G D G A D G D Em A Bm G A A';
const padaria = {
    step: 0.19,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'flute',
            echo: 2,
            notes: `
                F#5 A5 D6:2 C#6 A5 F#5:2 | E5:2 A5:2 E5:4      | D5 F#5 B5:2 A5 F#5 D5:2  | G5:2 B5:2 D5:4  |
                F#5 A5 D6:2 E6 D6 A5:2   | B5:2 G5:2 D5:2 G5:2 | A5 G5 E5 C#5 E5:2 A5:2   | D5:6 -:2        |
                B4 D5 G5:2 B5:4          | A5:2 F#5:2 D5:4     | G5 F#5 E5:2 B4:2 E5:2    | C#5:2 E5:2 A5:4 |
                B5:3 A5 F#5:4            | G5:3 F#5 D5:4       | E5 F#5 G5 A5 C#6:2 B5:2  | A5:6 -:2`
        },
        { instrument: 'pluck', notes: accompany(bakeryChords, 5, '8 5 10 5 8 5 10 5') },
        { instrument: 'bass', volume: 0.85, notes: accompany(bakeryChords, 2, '1:4 5:4') },
        { notes: repeat('hat hat - hat hat hat - hat', 16), volume: 1.1 }
    ]
};

// ---- Alto da Chaminé: the fire is close and the beat doesn't rest ----
const chimneyChords = 'Dm Dm Bb A Dm C Bb A Gm Dm A Dm Bb C A A Dm F C Gm Bb C Dm A';
const chamine = {
    step: 0.16,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'brass',
            echo: 3,
            notes: `
                D5:2 D5 F5 A5:4        | G5 F5 E5 F5 D5:4     | D5:2 F5:2 Bb5:4         | A5:2 G5 E5 C#5:4 |
                D5:2 D5 F5 A5:4        | C6:2 Bb5 G5 E5:4     | F5 G5 Bb5 D6 Bb5:4      | A5:6 -:2         |
                Bb5:3 A5 G5:2 D5:2     | F5:3 E5 D5:4         | E5:2 C#5:2 A4:2 C#5:2   | D5:2 F5:2 A5:4   |
                Bb5:2 D6:2 F5:4        | C6:2 G5:2 E5:4       | C#6:2 A5:2 E5:2 C#5:2   | A4 C#5 E5 A5 G5 E5 C#5 A4 |
                F5 A5 D6:6             | C6:2 A5:2 F5:4       | E5 G5 C6:6              | Bb5:2 G5:2 D5:4  |
                D5 F5 Bb5:4 F5:2       | E5 G5 C6:4 G5:2      | A5:2 F5:2 D5:2 F5:2     | E5:2 C#5:2 A4:4`
        },
        { instrument: 'pluck', volume: 0.85, notes: accompany(chimneyChords, 4, '1 5 8 5 10 5 8 5') },
        { instrument: 'bass', notes: accompany(chimneyChords, 2, '1 1 8 1 5 1 8 5') },
        { notes: repeat('kick hat snare hat kick kick snare hat', 24), volume: 0.75 }
    ]
};

export const placeSongs = { ponte, mata, moinho, sotao, padaria, chamine };
