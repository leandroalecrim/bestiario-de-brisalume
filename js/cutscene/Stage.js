// The cutscenes' drawing surface, with no DOM. Everything is drawn in four
// tones, like the cards: a pixel holds a tone from 0 (darkest) to 3 (lightest)
// and the palette that colors it. Tones in between become an ordered dither.
export const WIDTH = 160;
export const HEIGHT = 96;
const TRANSPARENT = 255;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(value => value / 16 + 1 / 32);

const threshold = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const luminance = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11;

// Turns RGBA pixels into tones. Scenery is drawn in four fixed grays; creatures
// have four colors of their own, sorted here from darkest to lightest.
export function createSprite({ width, height, data }) {
    const colors = [];
    // Some browsers add slight noise to the pixels they return, so close colors count as one.
    const findColor = (r, g, b) => colors.findIndex(c => Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b) < 12);
    const colorIds = new Uint8Array(width * height).fill(TRANSPARENT);

    for (let i = 0; i < colorIds.length; i++) {
        const [r, g, b, alpha] = data.subarray(i * 4, i * 4 + 4);
        if (alpha < 128) continue;
        let id = findColor(r, g, b);
        if (id < 0) id = colors.push([r, g, b]) - 1;
        if (id > 3) throw new Error('A sprite can have up to four colors');
        colorIds[i] = id;
    }

    const isGray = colors.every(([r, g, b]) => Math.abs(r - g) + Math.abs(g - b) < 12);
    const palette = [...colors].sort((a, b) => luminance(a) - luminance(b));
    const toneOf = colors.map(color => isGray ? Math.round(color[0] / 85) : palette.indexOf(color));
    return { width, height, palette, tones: colorIds.map(id => id === TRANSPARENT ? TRANSPARENT : toneOf[id]) };
}

// Doubles a sprite with the Scale2x rules, which keep outlines one pixel sharp
// instead of turning each pixel into a block.
export function doubleSprite({ width, height, palette, tones }) {
    const doubled = new Uint8Array(width * height * 4);
    const inside = (value, size) => Math.max(0, Math.min(size - 1, value));
    const at = (x, y) => tones[inside(y, height) * width + inside(x, width)];

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const center = at(x, y);
            const [up, left, right, down] = [at(x, y - 1), at(x - 1, y), at(x + 1, y), at(x, y + 1)];
            const smooth = up !== down && left !== right;
            const i = y * 2 * width * 2 + x * 2;
            doubled[i] = smooth && left === up ? left : center;
            doubled[i + 1] = smooth && up === right ? right : center;
            doubled[i + width * 2] = smooth && left === down ? left : center;
            doubled[i + width * 2 + 1] = smooth && down === right ? right : center;
        }
    }
    return { width: width * 2, height: height * 2, palette, tones: doubled };
}

// The sprite upside down.
export function flipSprite({ width, height, palette, tones }) {
    return { width, height, palette, tones: tones.map((_, i) => tones[(height - 1 - Math.floor(i / width)) * width + i % width]) };
}

export class Stage {
    constructor() {
        this.tones = new Float32Array(WIDTH * HEIGHT);
        this.paints = new Uint8Array(WIDTH * HEIGHT);
        this.palettes = [];
    }

    // Paints the whole stage. toneAt(x, y) gives each pixel's tone.
    fill(toneAt, paint = 0) {
        for (let y = 0; y < HEIGHT; y++) {
            for (let x = 0; x < WIDTH; x++) this.tones[y * WIDTH + x] = toneAt(x, y);
        }
        this.paints.fill(paint);
    }

    dot(x, y, tone = 3, paint = 0) {
        x = Math.round(x);
        y = Math.round(y);
        if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return;
        this.tones[y * WIDTH + x] = tone;
        this.paints[y * WIDTH + x] = paint;
    }

    // frame/frames: which part of a strip of frames to draw. wrap repeats the
    // sprite sideways. toneMap changes each tone, and visible(x, y) masks pixels.
    sprite({ width, height, tones }, left, top, { paint = 0, frame = 0, frames = 1, wrap = false, toneMap = null, visible = null } = {}) {
        left = Math.round(left);
        top = Math.round(top);
        const frameWidth = width / frames;
        const startX = wrap ? 0 : Math.max(0, left);
        const endX = wrap ? WIDTH : Math.min(WIDTH, left + frameWidth);

        for (let y = Math.max(0, top); y < Math.min(HEIGHT, top + height); y++) {
            for (let x = startX; x < endX; x++) {
                const column = wrap ? ((x - left) % frameWidth + frameWidth) % frameWidth : x - left;
                const tone = tones[(y - top) * width + frame * frameWidth + column];
                if (tone === TRANSPARENT || (visible && !visible(x, y))) continue;
                this.tones[y * WIDTH + x] = toneMap ? toneMap[tone] : tone;
                this.paints[y * WIDTH + x] = paint;
            }
        }
    }

    // Moves pixels from one palette to another where amountAt(x, y) is 1, with
    // a dithered edge as it falls to 0.
    recolor(from, to, amountAt) {
        for (let y = 0; y < HEIGHT; y++) {
            for (let x = 0; x < WIDTH; x++) {
                const i = y * WIDTH + x;
                if (this.paints[i] === from && amountAt(x, y) > threshold(x, y)) this.paints[i] = to;
            }
        }
    }

    // Adds to the tones already drawn, for light and shadow.
    shade(toneAt) {
        for (let y = 0; y < HEIGHT; y++) {
            for (let x = 0; x < WIDTH; x++) this.tones[y * WIDTH + x] += toneAt(x, y);
        }
    }

    // Writes the finished picture as RGBA pixels. darkness goes from 0 to 3,
    // where everything is at its palette's darkest tone.
    render(pixels, darkness = 0) {
        for (let i = 0; i < this.tones.length; i++) {
            const tone = this.tones[i] - darkness;
            const base = Math.floor(tone);
            const level = Math.max(0, Math.min(3, base + (tone - base > threshold(i % WIDTH, Math.floor(i / WIDTH)) ? 1 : 0)));
            const color = this.palettes[this.paints[i]][level];
            pixels[i * 4] = color[0];
            pixels[i * 4 + 1] = color[1];
            pixels[i * 4 + 2] = color[2];
            pixels[i * 4 + 3] = 255;
        }
    }
}
