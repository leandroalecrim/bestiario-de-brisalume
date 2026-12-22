// Weather, wind and party effects. Each one depends only on the time it is
// given, so any moment of a cutscene can be drawn on its own.
import { WIDTH, HEIGHT } from './Stage.js';

// A fixed "random" number from 0 to 1 for each seed.
export function noise(seed) {
    const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
    return value - Math.floor(value);
}

export const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
// How far time is between start and end, from 0 to 1.
export const progress = (time, start, end) => clamp((time - start) / (end - start));
export const easeOut = value => 1 - (1 - value) ** 3;

// Goes from 0 to 1, passing a little beyond before it settles.
export function spring(value) {
    if (value <= 0) return 0;
    if (value >= 1) return 1;
    return 1 + 2.7 * (value - 1) ** 3 + 1.7 * (value - 1) ** 2;
}

export function drawStars(stage, time, count = 34, bottom = 62) {
    for (let i = 0; i < count; i++) {
        const [x, y] = [noise(i) * WIDTH, noise(i + 90) * bottom];
        stage.dot(x, y, 3);
        if (i % 6 === 0 && Math.sin(time * 2 + i) > 0) {
            [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => stage.dot(x + dx, y + dy, 2.4));
        }
    }
}

// Gusts that cross the stage from the left, carrying petals.
export function drawWind(stage, time, strength = 1) {
    for (let i = 0; i < 9 * strength; i++) {
        const head = ((time * (95 + noise(i) * 50) + noise(i + 7) * 260) % 260) - 20;
        const y = 10 + noise(i + 31) * 66;
        const wave = x => y + Math.sin(x / 13 + i) * 3;
        for (let step = 0; step < 26; step++) {
            if (step > 14 && step % 2) continue;
            stage.dot(head - step, wave(head - step), 3);
        }
        if (i % 2) {
            const petal = head + 9;
            [[0, 0], [1, 0], [0, 1], [1, Math.floor(time * 8 + i) % 2 ? -1 : 1]]
                .forEach(([dx, dy]) => stage.dot(petal + dx, wave(petal) + 4 + dy, 2.6));
        }
    }
}

export function drawRain(stage, time, amount = 1) {
    for (let i = 0; i < 70 * amount; i++) {
        const fall = (noise(i) * 120 + time * (130 + noise(i + 50) * 50)) % 120;
        const x = (noise(i + 200) * 210 - fall * 0.3 + 40) % 200;
        for (let step = 0; step < 5; step++) stage.dot(x - step * 0.3, fall - 12 + step, 2.3);
    }
}

// Paper squares that flutter down, each in one of the given palettes.
export function drawConfetti(stage, time, paints, count = 46) {
    for (let i = 0; i < count; i++) {
        const y = ((noise(i) * 110 + time * (22 + noise(i + 60) * 22)) % 110) - 8;
        const x = noise(i + 120) * WIDTH + Math.sin(time * 2 + i) * 5;
        const paint = paints[i % paints.length];
        // Turns between a flat and an upright piece of paper.
        const flat = Math.sin(time * 7 + i * 2) > 0;
        const [width, height] = flat ? [3, 1] : [2, 2];
        for (let dx = 0; dx < width; dx++) {
            for (let dy = 0; dy < height; dy++) stage.dot(x + dx, y + dy, 3, paint);
            stage.dot(x + dx, y + height, 0, paint);
        }
    }
}

export function drawFireworks(stage, time, paints) {
    [0, 0.6, 1.2].forEach((offset, slot) => {
        const clock = time + offset;
        const burst = Math.floor(clock / 1.8);
        const age = clock % 1.8;
        const seed = burst * 3 + slot;
        const x = [24, 132, 78][slot] + (noise(seed) - 0.5) * 30;
        const y = 14 + noise(seed + 40) * 20;
        const paint = paints[seed % paints.length];

        if (age < 0.5) {
            const rocketY = HEIGHT - easeOut(age / 0.5) * (HEIGHT - y);
            for (let step = 0; step < 7; step++) stage.dot(x, rocketY + step, 3, paint);
            return;
        }
        const spread = easeOut(clamp((age - 0.5) / 0.7)) * 20;
        const fade = progress(age, 1.1, 1.8);
        for (let i = 0; i < 16; i++) {
            const angle = i * Math.PI / 8;
            for (let ring = 0; ring < 3; ring++) {
                if (noise(i * 3 + ring) < fade) continue;
                const distance = spread * (1 - ring * 0.22);
                const sparkX = Math.round(x + Math.cos(angle) * distance);
                const sparkY = Math.round(y + Math.sin(angle) * distance + (age - 0.5) ** 2 * 7);
                stage.dot(sparkX, sparkY, 3, paint);
                if (ring === 0) {
                    stage.dot(sparkX + 1, sparkY, 3, paint);
                    stage.dot(sparkX, sparkY + 1, 3, paint);
                    stage.dot(sparkX + 1, sparkY + 1, 3, paint);
                }
            }
        }
    });
}
