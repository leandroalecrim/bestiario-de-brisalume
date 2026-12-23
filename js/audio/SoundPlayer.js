// Plays the music and the effects. It knows nothing about the page: the audio
// context and the storage are given to it.
//
// Browsers only allow sound after the player touches the page, so the audio
// starts in unlock(). Until then, and while muted, the player just remembers
// which song should be on.
import { arrange } from './notes.js';
import { songs } from './songs.js';
import { effects } from './effects.js';
import { playNote, playVoice } from './instruments.js';

const SCHEDULE_INTERVAL = 100;
// How far ahead notes are scheduled, in seconds, so a busy page doesn't delay them.
const LOOKAHEAD = 0.35;
const MUSIC_VOLUME = 0.45;
const EFFECTS_VOLUME = 0.8;
const FADE = 0.25;
// An effect that had to wait longer than this for the audio is dropped.
const LATE_EFFECT = 400;

// One performance of a song, scheduled little by little.
class Performance {
    #context;
    #output;
    #song;
    #loop;
    #start;
    #next = 0;

    constructor(context, output, song) {
        this.#context = context;
        this.#song = arrange(song);
        this.#loop = !!song.loop;
        this.#start = context.currentTime + 0.05;
        this.#output = context.createGain();
        this.#output.connect(output);
    }

    schedule() {
        const { events, duration } = this.#song;
        const now = this.#context.currentTime;
        for (;;) {
            if (this.#next === events.length) {
                if (!this.#loop) return;
                this.#next = 0;
                this.#start += duration;
            }
            const event = events[this.#next];
            const time = this.#start + event.time;
            if (time > now + LOOKAHEAD) return;
            // Notes missed while the page was stuck are skipped, not piled up.
            if (time > now - 0.05) playNote(this.#context, this.#output, event, Math.max(time, now));
            this.#next += 1;
        }
    }

    stop() {
        const { gain } = this.#output;
        gain.setValueAtTime(1, this.#context.currentTime);
        gain.linearRampToValueAtTime(0, this.#context.currentTime + FADE);
        setTimeout(() => this.#output.disconnect(), FADE * 1000 + 50);
    }
}

export class SoundPlayer {
    #createContext;
    #storage;
    #key;
    #context = null;
    #musicOutput = null;
    #effectsOutput = null;
    #muted;
    #paused = false;
    #songName = null;
    #performance = null;
    #timer = null;

    constructor({ createContext, storage, key }) {
        this.#createContext = createContext;
        this.#storage = storage;
        this.#key = key;
        this.#muted = this.#readMuted();
    }

    get muted() {
        return this.#muted;
    }

    get songName() {
        return this.#songName;
    }

    #readMuted() {
        try {
            return this.#storage().getItem(this.#key) === 'off';
        } catch {
            return false;
        }
    }

    setMuted(muted) {
        this.#muted = muted;
        try {
            this.#storage().setItem(this.#key, muted ? 'off' : 'on');
        } catch {
            // The choice still applies to this visit.
        }
        if (muted) this.#context?.suspend();
        else this.unlock();
    }

    // Call it from a click, a touch or a key: starts the audio if it is allowed.
    unlock() {
        if (this.#muted || this.#paused) return;
        if (!this.#context) this.#open();
        if (this.#context && this.#context.state !== 'running') this.#context.resume().catch(() => {});
    }

    #open() {
        try {
            this.#context = this.#createContext();
        } catch {
            // Without audio in this browser, the game goes on in silence.
            return;
        }
        const limiter = this.#context.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.ratio.value = 12;
        limiter.connect(this.#context.destination);
        this.#musicOutput = this.#context.createGain();
        this.#musicOutput.gain.value = MUSIC_VOLUME;
        this.#musicOutput.connect(limiter);
        this.#effectsOutput = this.#context.createGain();
        this.#effectsOutput.gain.value = EFFECTS_VOLUME;
        this.#effectsOutput.connect(limiter);
        this.#startSong();
    }

    // Silence while the page is hidden; the song goes on from the same point.
    setPaused(paused) {
        this.#paused = paused;
        if (paused) this.#context?.suspend();
        else if (this.#context) this.unlock();
    }

    // Changes the song, or stops it with null. The same song just goes on.
    playSong(name) {
        if (name === this.#songName) return;
        this.#songName = name;
        if (this.#context) this.#startSong();
    }

    #startSong() {
        clearInterval(this.#timer);
        this.#performance?.stop();
        this.#performance = null;
        if (!this.#songName) return;
        this.#performance = new Performance(this.#context, this.#musicOutput, songs[this.#songName]);
        this.#performance.schedule();
        this.#timer = setInterval(() => this.#performance.schedule(), SCHEDULE_INTERVAL);
    }

    playEffect(name) {
        if (this.#muted || this.#paused || !this.#context) return;
        const context = this.#context;
        const play = () => effects[name].forEach(({ at, ...voice }) =>
            playVoice(context, this.#effectsOutput, voice, context.currentTime + 0.005 + at));

        if (context.state === 'running') {
            play();
            return;
        }
        // The first click both starts the audio and asks for a sound.
        const asked = Date.now();
        context.resume().then(() => {
            if (!this.#muted && Date.now() - asked < LATE_EFFECT) play();
        }).catch(() => {});
    }
}
