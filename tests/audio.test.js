import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { readPitch, pitchToFrequency, readPart, accompany, arrange } from '../js/audio/notes.js';
import { instruments } from '../js/audio/instruments.js';
import { songs } from '../js/audio/songs.js';
import { effects } from '../js/audio/effects.js';
import { SoundPlayer } from '../js/audio/SoundPlayer.js';
import { scenes, findEffects } from '../js/cutscene/scenes.js';

const KEY = 'som';

test('notes are read as pitches', () => {
    assert.equal(pitchToFrequency(readPitch('A4')), 440);
    assert.equal(readPitch('Bb3'), readPitch('A#3'));
    assert.equal(readPitch('kick'), null);
});

test('a part gives each note its start and length', () => {
    assert.deepEqual(readPart('C4:2 - | D4'), {
        notes: [{ name: 'C4', start: 0, steps: 2 }, { name: 'D4', start: 3, steps: 1 }],
        steps: 4
    });
});

test('an accompaniment follows its chords, also when they change inside a bar', () => {
    assert.equal(accompany('C Am', 4, '1 3 5:2'), 'C4 E4 G4:2 | A4 C5 E5:2');
    assert.equal(accompany('C/D', 3, '1 - 8 5'), 'C3 - D4 A3');
});

for (const [name, song] of Object.entries(songs)) {
    test(`the song ${name} has whole bars, parts of the same length and known instruments`, () => {
        const lengths = song.parts.map(({ instrument, notes }) => {
            notes.split('|').forEach((bar, i, bars) => {
                // Rain lasts for many bars at once.
                if (/rain/.test(notes)) return;
                assert.equal(readPart(bar).steps, song.barSteps, `bar ${i + 1} of ${bars.length}: ${bar.trim()}`);
            });
            readPart(notes).notes.forEach(note => {
                assert.ok(readPitch(note.name) === null ? instruments[note.name] : instruments[instrument], note.name);
            });
            return readPart(notes).steps;
        });
        assert.equal(new Set(lengths).size, 1, `lengths: ${lengths}`);
        assert.ok(arrange(song).events.every(({ frequency }) => frequency === null || (frequency > 40 && frequency < 3000)));
    });
}

test('every sound the game asks for exists', () => {
    const files = ['js/script.js', ...readdirSync('js/ui').map(file => `js/ui/${file}`)];
    const code = files.map(file => readFileSync(file, 'utf8')).join('\n');
    [...code.matchAll(/playEffect\('(\w+)'\)/g)].forEach(([, name]) => assert.ok(effects[name], name));
    [...code.matchAll(/playSong\('(\w+)'\)/g)].forEach(([, name]) => assert.ok(songs[name], name));
    Object.values(scenes).flatMap(scene => scene.shots).forEach(shot => {
        assert.ok(songs[shot.song], shot.song);
        shot.effects?.forEach(({ name }) => assert.ok(effects[name], name));
    });
});

test('the first pieces of the cutscenes last as long as their shots', () => {
    assert.ok(Math.abs(arrange(songs.victoryDawn).duration - scenes.win.shots[0].length()) < 0.01);
    assert.ok(Math.abs(arrange(songs.defeatStill).duration - scenes.loss.shots[0].length()) < 0.01);
});

test('the effects of a shot play once, and the repeated ones come back', () => {
    const shot = { effects: [{ at: 1, name: 'once' }, { at: 0, every: 2, name: 'again' }] };
    assert.deepEqual(findEffects(shot, -1, 0), ['again']);
    assert.deepEqual(findEffects(shot, 0, 0.5), []);
    assert.deepEqual(findEffects(shot, 0.95, 1), ['once']);
    assert.deepEqual(findEffects(shot, 1.95, 2), ['again']);
    assert.deepEqual(findEffects(shot, 2, 2.05), []);
});

// Just enough of the Web Audio API to count what is played.
function createFakeAudio() {
    const audio = { opened: 0, played: 0, context: null };
    const param = () => new Proxy({ value: 0 }, { get: (target, name) => target[name] ?? (() => {}), set: () => true });
    const node = () => {
        const params = {};
        return new Proxy({}, {
            get: (_, name) => {
                if (name === 'connect') return other => other;
                if (name === 'start') return () => { audio.played += 1; };
                if (['stop', 'disconnect', 'setPeriodicWave'].includes(name)) return () => {};
                return params[name] ??= param();
            },
            set: () => true
        });
    };
    audio.createContext = () => {
        audio.opened += 1;
        const context = {
            state: 'suspended', currentTime: 0, sampleRate: 100, destination: {},
            resume: async () => { context.state = 'running'; },
            suspend: async () => { context.state = 'suspended'; },
            createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
            createPeriodicWave: () => ({}),
            createGain: node, createOscillator: node, createBufferSource: node, createBiquadFilter: node, createDynamicsCompressor: node
        };
        audio.context = context;
        return context;
    };
    return audio;
}

function createStorage(value = null) {
    return { value, getItem() { return this.value; }, setItem(_, next) { this.value = next; } };
}

function createPlayer(t, storage = createStorage()) {
    const audio = createFakeAudio();
    const player = new SoundPlayer({ createContext: audio.createContext, storage: () => storage, key: KEY });
    t.after(() => player.playSong(null));
    return { audio, player, storage };
}

test('nothing plays until the player touches the page, and then the song starts', t => {
    const { audio, player } = createPlayer(t);
    player.playSong('menu');
    player.playEffect('select');
    assert.equal(audio.opened, 0);
    player.unlock();
    assert.equal(audio.context.state, 'running');
    assert.ok(audio.played > 0);
});

test('muting is saved, stops the audio and keeps effects silent', t => {
    const { audio, player, storage } = createPlayer(t);
    player.unlock();
    player.setMuted(true);
    assert.equal(storage.value, 'off');
    assert.equal(audio.context.state, 'suspended');
    player.playEffect('select');
    player.unlock();
    assert.equal(audio.played, 0);
    assert.equal(audio.context.state, 'suspended');
});

test('a player who muted before stays muted, and unmuting starts the current song', t => {
    const { audio, player, storage } = createPlayer(t, createStorage('off'));
    player.playSong('match');
    player.unlock();
    assert.equal(audio.opened, 0);
    player.setMuted(false);
    assert.equal(storage.value, 'on');
    assert.ok(audio.played > 0);
});

test('a hidden page is silent and only comes back if it is not muted', t => {
    const { audio, player } = createPlayer(t);
    player.unlock();
    player.setPaused(true);
    assert.equal(audio.context.state, 'suspended');
    player.unlock();
    assert.equal(audio.context.state, 'suspended');
    player.setPaused(false);
    assert.equal(audio.context.state, 'running');
});

test('without storage or audio in the browser, the game goes on in silence', () => {
    const player = new SoundPlayer({
        createContext: () => { throw new Error('no audio'); },
        storage: () => { throw new Error('blocked'); },
        key: KEY
    });
    player.playSong('menu');
    player.unlock();
    player.playEffect('select');
    player.setMuted(true);
    assert.equal(player.muted, true);
});
