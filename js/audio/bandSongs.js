// The songs of the band of the village: the one of the games with music and the one that
// ends the third chapter of the journey. They too open with "the breeze" of the menu waltz.
import { accompany, repeat } from './notes.js';

// ---- The band in the square: tuba and drums, a little too proud ----
const bandChords = 'G C D G Em Am D D G C D Em C G D G C G D Em C G A D';
const band = {
    step: 0.19,
    barSteps: 8,
    loop: true,
    parts: [
        {
            instrument: 'brass',
            volume: 0.8,
            echo: 3,
            notes: `
                B4 D5 G5:2 G5 A5 G5:2  | E5:2 G5:2 C5:4       | F#5 G5 A5:2 F#5 D5 A4:2 | B4:2 D5:2 G4:2 -:2   |
                G5 A5 B5:2 G5:2 E5:2   | C5:2 E5:2 A5:4       | A5 G5 F#5 E5 D5:2 F#5:2 | A5:4 -:4             |
                B4 D5 G5:2 G5 A5 G5:2  | E5:2 G5:2 C6:4       | A5 B5 A5:2 F#5:2 D5:2   | G5:2 E5:2 B4:4       |
                C5 E5 G5:2 E5:2 C5:2   | D5:2 G5:2 B5:4       | A5:2 F#5 G5 A5 F#5 D5:2 | G5:4 -:4             |
                E5:3 G5 C6:4           | B5:3 G5 D5:4         | F#5:3 A5 D6:4           | B5:2 G5:2 E5:4       |
                E5:3 G5 C6:2 G5:2      | B5:2 D6:2 G5:4       | C#5:2 E5:2 A5:2 G5:2    | F#5:2 E5 F#5 D5:2 -:2`
        },
        { instrument: 'pluck', volume: 0.85, notes: accompany(bandChords, 4, '- 5 8 5 - 5 10 5') },
        { instrument: 'bass', notes: accompany(bandChords, 2, '1:2 -:2 5:2 -:2') },
        { notes: `${repeat('kick - snare hat kick - snare snare', 23)} | kick - snare snare kick snare snare snare`, volume: 0.6 }
    ]
};

// ---- Canção de ninar: only the flute and the guitar, slower and slower to the eye ----
const lullabyChords = 'G D Em Bm C G Am D G D Em Bm C G D G';
const lullaby = {
    step: 0.3,
    barSteps: 6,
    loop: true,
    parts: [
        {
            instrument: 'flute',
            volume: 0.8,
            echo: 2,
            notes: `
                B4:2 D5 G5:3 | F#5:2 E5 D5:3 | G5:2 E5 B4:3 | D5:4 -:2 |
                E5:2 G5 C5:3 | D5:2 B4 G4:3  | C5:2 E5 A4:3 | D5:4 -:2 |
                B4:2 D5 G5:3 | A5:2 F#5 D5:3 | B5:2 G5 E5:3 | F#5:4 D5:2 |
                E5:2 D5 C5:3 | B4:2 D5 G4:3  | A4:2 B4 F#4:3 | G4:4 -:2`
        },
        { instrument: 'pluck', volume: 0.7, notes: accompany(lullabyChords, 4, '1 5 8 10 8 5') },
        { instrument: 'bass', volume: 0.5, notes: accompany(lullabyChords, 2, '1:6') }
    ]
};

export const bandSongs = { band, lullaby };
