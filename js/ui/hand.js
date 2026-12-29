// The fan of the hand on phones: one card in front and the others
// behind it, at the sides. In the other layouts all the cards stay side by side.
import { elements } from './dom.js';
import { playEffect } from './sound.js';

const SWIPE = 40;
const fan = matchMedia('(max-width: 600px) and (orientation: portrait), (min-width: 540px) and (max-width: 1366px) and (max-height: 560px) and (orientation: landscape)');
let front = 1;

// The cards make a circle, so each side always has the next one of its way.
function getPlace(index, count) {
    if (index === front) return 'front';
    if (count === 2) return index > front ? 'right' : 'left';
    return (index - front + count) % count === 1 ? 'right' : 'left';
}

// A card that comes to the hand takes the place of the one that left, so the
// same place stays in front.
export function arrangeHand() {
    const cards = [...elements.hand.children];
    front = Math.max(0, Math.min(front, cards.length - 1));
    cards.forEach((card, i) => {
        card.dataset.place = getPlace(i, cards.length);
        const behind = fan.matches && i !== front;
        [...card.children].forEach(child => {
            child.inert = child.matches('.hand-turn') ? !behind : behind;
        });
    });
}

export function bringForward(card) {
    front = [...elements.hand.children].indexOf(card);
    arrangeHand();
}

// In the fan, the played card leaves no place behind: the next one comes to the front.
export function leaveFan(card) {
    card.classList.add('played');
    if (!fan.matches || card.dataset.place !== 'front') return;
    const next = [...elements.hand.children].find(element => !element.matches('.played, .helping'))
        ?? elements.hand.querySelector('.hand-card:not(.played)');
    if (next) bringForward(next);
}

// Leaves one of these cards in front, changing the one there only if needed.
export function bringForwardAny(cards) {
    const names = cards.map(({ name }) => name);
    const choices = [...elements.hand.children].filter(element => names.includes(element.dataset.card));
    if (choices.length && !choices.some(({ dataset }) => dataset.place === 'front')) bringForward(choices[0]);
}

function turnTo(card) {
    if (!card || card.dataset.place === 'front') return;
    playEffect('select');
    bringForward(card);
    elements.hand.focus({ preventScroll: true });
}

export function setupHand() {
    const { hand } = elements;
    let start = null;
    let swiped = false;

    fan.addEventListener('change', arrangeHand);
    hand.addEventListener('pointerdown', event => {
        start = event.isPrimary ? event.clientX : null;
        swiped = false;
    });
    // On the window, because a swipe can end out of the hand.
    window.addEventListener('pointerup', event => {
        const distance = start === null ? 0 : event.clientX - start;
        start = null;
        if (!fan.matches || Math.abs(distance) < SWIPE) return;
        swiped = true;
        turnTo(hand.querySelector(`[data-place="${distance < 0 ? 'right' : 'left'}"]:not(.played)`)
            ?? hand.querySelector(':is([data-place="left"], [data-place="right"]):not(.played)'));
    });
    window.addEventListener('pointercancel', () => { start = null; });
    // A swipe that starts on a stat must not choose it.
    hand.addEventListener('click', event => {
        if (swiped) {
            event.stopPropagation();
            event.preventDefault();
        } else {
            const turn = event.target.closest('.hand-turn');
            if (turn) turnTo(turn.closest('.hand-card'));
        }
        swiped = false;
    }, true);
    hand.addEventListener('keydown', event => {
        const side = { ArrowLeft: 'left', ArrowRight: 'right' }[event.key];
        if (side && fan.matches) turnTo(hand.querySelector(`[data-place="${side}"]:not(.played)`));
    });
}
