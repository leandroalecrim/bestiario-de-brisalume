// The small pixel effects that fly over the page: an element going from one card
// to the other, the flame that lights a lantern and the bursts where they land.
// They only decorate what the page already says.
import { createImage, getLivingArt, prefersReducedMotion } from './dom.js';

const PIECES = 14;
const BURST_TIME = 650;

// colors: of the pieces. drift: how far they go up (negative) or down after spreading.
// reach: how far they spread.
const bursts = {
    Fogo: { colors: ['#ffd84d', '#ff9a2e', '#e8432a'], drift: -46, reach: 34 },
    Gelo: { colors: ['#ffffff', '#bdeeff', '#59b8e8'], drift: 34, reach: 44 },
    Mata: { colors: ['#a6e05a', '#4fae45', '#2b7a3a'], drift: 22, reach: 52 },
    Pedra: { colors: ['#d8c9a3', '#9c8a66', '#66593f'], drift: 54, reach: 34 },
    Raio: { colors: ['#ffffff', '#ffef7a', '#ffc83d'], drift: 0, reach: 62 },
    Sombra: { colors: ['#c9a4ff', '#7a4fc4', '#3b2470'], drift: -24, reach: 44 },
    you: { colors: ['#ffffff', '#ffe08a', '#4de3a0'], drift: -12, reach: 40 },
    opponent: { colors: ['#ffffff', '#ffe08a', '#ff8a7d'], drift: -12, reach: 40 }
};

const layer = document.createElement('div');
layer.className = 'sparks';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);

const getCenter = target => {
    const { left, top, width, height } = target.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
};

function animate(piece, keyframes, options) {
    layer.append(piece);
    piece.animate(keyframes, { fill: 'both', ...options }).addEventListener('finish', () => piece.remove());
}

export function clearSparks() {
    layer.replaceChildren();
}

// kind: an element or the player who gets a lantern.
export function burst(target, kind) {
    if (prefersReducedMotion()) return;
    const { x, y } = getCenter(target);
    const { colors, drift, reach } = bursts[kind];
    for (let i = 0; i < PIECES; i++) {
        const piece = document.createElement('i');
        const angle = (i + Math.random() * 0.6) / PIECES * Math.PI * 2;
        const distance = reach * (0.5 + Math.random() * 0.5);
        const [dx, dy] = [Math.cos(angle) * distance, Math.sin(angle) * distance];
        piece.style.background = colors[i % colors.length];
        animate(piece, [
            { transform: `translate(${x}px, ${y}px)`, opacity: 1 },
            { transform: `translate(${x + dx}px, ${y + dy}px)`, opacity: 1, offset: 0.45, easing: 'ease-in' },
            { transform: `translate(${x + dx}px, ${y + dy + drift}px)`, opacity: 0 }
        ], { duration: BURST_TIME * (0.7 + Math.random() * 0.3), easing: 'ease-out' });
    }
}

// Goes in an arc from one place of the page to another.
function fly(piece, from, to, options) {
    const [start, end] = [getCenter(from), getCenter(to)];
    const top = Math.min(start.y, end.y) - 28;
    const middle = `translate(${(start.x + end.x) / 2}px, ${(top + (start.y + end.y) / 2) / 2}px) scale(1.25)`;
    animate(piece, [
        { transform: `translate(${start.x}px, ${start.y}px) scale(0.6)` },
        { transform: middle },
        { transform: `translate(${end.x}px, ${end.y}px) scale(1)` }
    ], options);
}

export function flyElement(type, from, to, duration) {
    fly(createImage(getLivingArt('elementos', type.toLowerCase()), 'flying-element'), from, to, { duration, easing: 'ease-in' });
}

export function flyFlame(player, from, to, duration) {
    // The first is the flame and the others are its trail.
    for (let i = 0; i < 5; i++) {
        const flame = document.createElement('b');
        flame.dataset.owner = player;
        flame.style.opacity = 1 - i * 0.18;
        fly(flame, from, to, { duration: duration * 0.8, delay: i * duration * 0.05, easing: 'ease-in-out' });
    }
}
