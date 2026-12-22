// Reads music written as text, with no DOM or audio, so tests can check it.
//
// A part is a line of tokens separated by spaces: a note (C4, F#5, Bb3), a drum
// name or - for silence, and optionally how many steps it lasts (G5:3). A | marks
// the end of a bar and is only checked by the tests.
const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const ACCIDENTALS = { '#': 1, b: -1, '': 0 };

// Semitones from C0, or null when the token isn't a note.
export function readPitch(token) {
    const match = /^([A-G])([#b]?)(\d)$/.exec(token);
    return match && SEMITONES[match[1]] + ACCIDENTALS[match[2]] + Number(match[3]) * 12;
}

export const pitchToFrequency = pitch => 440 * 2 ** ((pitch - 57) / 12);

export function readPart(text) {
    const notes = [];
    let start = 0;
    text.trim().split(/\s+/).filter(token => token !== '|').forEach(token => {
        const [name, steps = '1'] = token.split(':');
        if (name !== '-') notes.push({ name, start, steps: Number(steps) });
        start += Number(steps);
    });
    return { notes, steps: start };
}

// The pitches of a chord such as G, Bb or Am, by the degrees of its scale.
function readChord(name, octave) {
    const [, root, minor] = /^([A-G][#b]?)(m?)$/.exec(name);
    const base = readPitch(root + octave);
    return { 1: base, 3: base + (minor ? 3 : 4), 5: base + 7, 8: base + 12, 10: base + (minor ? 15 : 16) };
}

// Writes an accompaniment: the pattern of chord degrees, once for each bar of
// chords. A bar such as C/D changes the chord at half of the pattern.
export function accompany(chords, octave, pattern) {
    const tokens = pattern.split(' ');
    return chords.split(' ').map(bar => {
        const halves = bar.split('/').map(name => readChord(name, octave));
        return tokens.map((token, i) => {
            const [degree, steps] = token.split(':');
            if (degree === '-') return token;
            const pitch = halves[Math.floor(i * halves.length / tokens.length)][degree];
            const note = NAMES[pitch % 12] + Math.floor(pitch / 12);
            return steps ? `${note}:${steps}` : note;
        }).join(' ');
    }).join(' | ');
}

export const repeat = (text, times) => Array(times).fill(text).join(' | ');

// Turns a song into the sounds to play, in order, with times in seconds.
export function arrange({ step, parts }) {
    let steps = 0;
    const events = parts.flatMap(({ instrument, volume = 1, echo, notes: text }) => {
        const part = readPart(text);
        steps = Math.max(steps, part.steps);
        return part.notes.flatMap(note => {
            const pitch = readPitch(note.name);
            const event = {
                time: note.start * step,
                duration: note.steps * step,
                instrument: pitch === null ? note.name : instrument,
                frequency: pitch === null ? null : pitchToFrequency(pitch),
                volume
            };
            return echo ? [event, { ...event, time: event.time + echo * step, volume: volume * 0.3 }] : [event];
        });
    });
    return { duration: steps * step, events: events.sort((a, b) => a.time - b.time) };
}
