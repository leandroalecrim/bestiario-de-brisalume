// The game's instruments, in the style of old consoles: pulse waves, a triangle
// and noise. A voice is described by:
//   wave       pulse12, pulse25, pulse50, triangle or noise
//   frequency  in Hz; for noise, where its filter is. slideTo: where it ends
//   duration   seconds until the release
//   attack, decay, sustain, release: the envelope
//   vibrato    depth, in cents
export const instruments = {
    lead: { wave: 'pulse25', volume: 0.2, attack: 0.008, decay: 0.12, sustain: 0.55, release: 0.09, vibrato: 9 },
    flute: { wave: 'triangle', volume: 0.42, attack: 0.03, decay: 0.2, sustain: 0.7, release: 0.18, vibrato: 7 },
    brass: { wave: 'pulse50', volume: 0.15, attack: 0.015, decay: 0.15, sustain: 0.6, release: 0.08, vibrato: 6 },
    pluck: { wave: 'pulse12', volume: 0.12, attack: 0.004, decay: 0.16, sustain: 0.15, release: 0.06 },
    bass: { wave: 'triangle', volume: 0.42, attack: 0.006, decay: 0.1, sustain: 0.75, release: 0.04 },
    drone: { wave: 'pulse50', volume: 0.13, attack: 0.25, decay: 0.3, sustain: 0.8, release: 0.4, vibrato: 14 },

    // Drums and weather have no pitch of their own: a song names them as notes.
    kick: { wave: 'triangle', volume: 0.55, frequency: 150, slideTo: 42, length: 0.11, attack: 0.002, sustain: 0, decay: 0.11 },
    snare: { wave: 'noise', filter: 'bandpass', volume: 0.3, frequency: 2100, length: 0.1, attack: 0.002, sustain: 0, decay: 0.1 },
    hat: { wave: 'noise', filter: 'highpass', volume: 0.07, frequency: 7000, length: 0.035, attack: 0.001, sustain: 0, decay: 0.035 },
    rain: { wave: 'noise', filter: 'bandpass', volume: 0.16, frequency: 1500, attack: 0.9, decay: 0.1, sustain: 1, release: 0.9 }
};

const WAVES = { pulse12: 0.125, pulse25: 0.25, pulse50: 0.5 };
const kits = new WeakMap();

function createPulse(context, duty) {
    const harmonics = 40;
    const real = new Float32Array(harmonics);
    const imaginary = new Float32Array(harmonics);
    for (let i = 1; i < harmonics; i++) real[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * duty);
    return context.createPeriodicWave(real, imaginary);
}

function createNoise(context) {
    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    return noise;
}

// The waves are made once for each audio context.
function getKit(context) {
    if (!kits.has(context)) {
        const pulses = Object.entries(WAVES).map(([name, duty]) => [name, createPulse(context, duty)]);
        kits.set(context, { ...Object.fromEntries(pulses), noise: createNoise(context) });
    }
    return kits.get(context);
}

function createSource(context, voice, start) {
    if (voice.wave === 'noise') {
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        source.buffer = getKit(context).noise;
        source.loop = true;
        filter.type = voice.filter ?? 'lowpass';
        filter.Q.value = 0.8;
        source.connect(filter);
        source.start(start, Math.random());
        return { source, output: filter, pitch: filter.frequency };
    }
    const source = context.createOscillator();
    if (voice.wave === 'triangle') source.type = 'triangle';
    else source.setPeriodicWave(getKit(context)[voice.wave]);
    source.start(start);
    return { source, output: source, pitch: source.frequency };
}

// Plays one voice into output, starting at a time of the audio context.
export function playVoice(context, output, voice, start) {
    const { volume, duration, attack = 0.003, decay = 0.05, sustain = 1, release = 0.03 } = voice;
    const end = start + duration;
    const peak = start + Math.min(attack, duration / 2);
    const settled = Math.min(peak + decay, end);
    const { source, output: sound, pitch } = createSource(context, voice, start);
    const envelope = context.createGain();

    pitch.setValueAtTime(voice.frequency, start);
    if (voice.slideTo) pitch.exponentialRampToValueAtTime(voice.slideTo, end);

    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, peak);
    envelope.gain.linearRampToValueAtTime(volume * sustain, settled);
    envelope.gain.setValueAtTime(volume * sustain, end);
    envelope.gain.linearRampToValueAtTime(0, end + release);

    // Only long notes sway, and only after they have settled.
    if (voice.vibrato && duration > 0.35) {
        const sway = context.createOscillator();
        const depth = context.createGain();
        sway.frequency.value = 5.5;
        depth.gain.setValueAtTime(0, start + 0.2);
        depth.gain.linearRampToValueAtTime(voice.vibrato, start + 0.45);
        sway.connect(depth).connect(source.detune);
        sway.start(start);
        sway.stop(end + release);
    }

    sound.connect(envelope).connect(output);
    source.stop(end + release + 0.01);
}

// Plays a note of a song, as arrange() describes it.
export function playNote(context, output, { instrument, frequency, duration, volume }, start) {
    const base = instruments[instrument];
    playVoice(context, output, {
        ...base,
        frequency: frequency ?? base.frequency,
        // A small gap keeps repeated notes apart.
        duration: base.length ?? duration * 0.92,
        volume: base.volume * volume
    }, start);
}
