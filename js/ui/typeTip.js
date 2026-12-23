// The tip of an element: what it beats and what beats it. It opens with the
// mouse over the element, with the keyboard focus on it or with a tap.
import { elements, getElement } from './dom.js';
import { getTypeMatchups, formatMultiplier, STRONG_MULTIPLIER, WEAK_MULTIPLIER } from '../Type.js';

const SCREEN_MARGIN = 8;
const TRIGGER_GAP = 8;
// Time for the mouse to go from the element to the tip without closing it.
const LEAVE_DELAY = 120;

const tip = getElement('type-tip');
let openTrigger = null;
// A tip opened by a tap or by the keyboard ignores a mouse left on the page.
let openedByHover = false;
let leaveTimeout = null;

function createElement(tag, className, ...children) {
    const element = document.createElement(tag);
    element.className = className;
    element.append(...children);
    return element;
}

function createTypeName(type) {
    const icon = document.createElement('img');
    icon.src = `img/elementos/${type.toLowerCase()}.png`;
    icon.alt = '';
    return createElement('span', 'type-tip-name', icon, type);
}

function createMatchup(kind, label, types, multiplier) {
    const row = createElement('p', 'type-tip-matchup',
        createElement('span', 'type-tip-label', `${label} contra `),
        createElement('strong', 'type-tip-multiplier', `×${formatMultiplier(multiplier)} `),
        createElement('span', 'type-tip-names', createTypeName(types[0]), ...types.slice(1).flatMap(type => [' e ', createTypeName(type)])));
    row.dataset.kind = kind;
    return row;
}

function createSection(type) {
    const { strong, weak } = getTypeMatchups(type);
    return createElement('div', 'type-tip-section',
        createElement('p', 'type-tip-title', createTypeName(type)),
        createMatchup('strong', 'Forte', strong, STRONG_MULTIPLIER),
        createMatchup('weak', 'Fraco', weak, WEAK_MULTIPLIER));
}

// Over the element, so it doesn't cover the stats of the card. Without room
// there, it goes to one side on a wide screen and under the element on a tall one.
function placeTip() {
    const target = openTrigger.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = tip;
    const { clientWidth, clientHeight } = document.documentElement;
    const maxLeft = clientWidth - width - SCREEN_MARGIN;
    const maxTop = clientHeight - height - SCREEN_MARGIN;
    let left = target.left + (target.width - width) / 2;
    let top = target.top - TRIGGER_GAP - height;
    if (top < SCREEN_MARGIN && clientWidth < clientHeight) {
        top = target.bottom + TRIGGER_GAP;
    } else if (top < SCREEN_MARGIN) {
        const before = target.left - TRIGGER_GAP - width;
        left = before >= SCREEN_MARGIN ? before : target.right + TRIGGER_GAP;
        top = target.top + (target.height - height) / 2;
    }
    tip.style.left = `${Math.max(SCREEN_MARGIN, Math.min(left, maxLeft))}px`;
    tip.style.top = `${Math.max(SCREEN_MARGIN, Math.min(top, maxTop))}px`;
}

function closeTip() {
    clearTimeout(leaveTimeout);
    openTrigger?.removeAttribute('aria-describedby');
    openTrigger = null;
    tip.hidden = true;
}

function openTip(trigger, types, byHover = false) {
    clearTimeout(leaveTimeout);
    if (openTrigger === trigger) return;
    closeTip();
    openTrigger = trigger;
    openedByHover = byHover;
    trigger.setAttribute('aria-describedby', tip.id);
    tip.replaceChildren(createElement('div', 'type-tip-sections', ...types.map(createSection)),
        createElement('p', 'type-tip-note', 'Multiplica Força e Magia sempre, e Vida ou Agilidade só para quem ataca.'));
    tip.hidden = false;
    placeTip();
}

function closeAfterLeaving(event) {
    if (event.pointerType !== 'mouse' || !openedByHover) return;
    clearTimeout(leaveTimeout);
    leaveTimeout = setTimeout(closeTip, LEAVE_DELAY);
}

// Makes a button open the tip of one or more elements.
export function addTypeTip(trigger, types) {
    // Waits for the mouse to move: a card drawn under a still mouse also gets a
    // pointerenter, and would open the tip by itself.
    let hovered = false;
    trigger.addEventListener('pointermove', event => {
        if (hovered || event.pointerType !== 'mouse') return;
        hovered = true;
        openTip(trigger, types, true);
    });
    trigger.addEventListener('pointerleave', event => {
        hovered = false;
        closeAfterLeaving(event);
    });
    trigger.addEventListener('focus', () => {
        if (trigger.matches(':focus-visible')) openTip(trigger, types);
    });
    trigger.addEventListener('blur', closeTip);
    trigger.addEventListener('click', event => {
        // The mouse already opened it by getting here.
        if (openTrigger === trigger && event.pointerType !== 'mouse') closeTip();
        else openTip(trigger, types);
    });
}

export function setupTypeTip() {
    tip.addEventListener('pointerenter', () => clearTimeout(leaveTimeout));
    tip.addEventListener('pointerleave', closeAfterLeaving);
    // Only on the click: closing earlier would let the tap reach a stat below.
    tip.addEventListener('click', closeTip);
    document.addEventListener('pointerdown', event => {
        if (openTrigger && !openTrigger.contains(event.target) && !tip.contains(event.target)) closeTip();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeTip();
    });
    window.addEventListener('resize', closeTip);
    window.addEventListener('scroll', closeTip, true);
    // The cards are drawn again during the duel, and the tip goes with its card.
    new MutationObserver(() => {
        if (openTrigger && !openTrigger.isConnected) closeTip();
    }).observe(elements.table, { childList: true, subtree: true });
}
