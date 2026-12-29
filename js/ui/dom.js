// Shortcuts for the page's elements, shared by the UI modules.
export const getElement = (id) => document.getElementById(id);
export const getQuerySelector = (selector) => document.querySelector(selector);

export const elements = {
    appShell: getQuerySelector('.app-shell'),
    header: getQuerySelector('header'),
    table: getElement('table'),
    gameLog: getElement('game-log'),
    roundScore: getElement('round-score'),
    yourScore: getElement('your-score'),
    opponentScore: getElement('opponent-score'),
    lanterns: getElement('lanterns'),
    yourLanterns: getElement('your-lanterns'),
    opponentLanterns: getElement('opponent-lanterns'),
    yourCard: getElement('your-card'),
    opponentCard: getElement('opponent-card'),
    hand: getElement('hand'),
    cardsLeft: getElement('cards-left'),
    continueButton: getElement('next-turn'),
    resumeButton: getElement('resume-game'),
    turnMessage: getElement('turn-message'),
    wind: getElement('wind'),
    place: getElement('place'),
    windOptions: getElement('wind-options'),
    helperButton: getElement('call-helper'),
    sparkPicker: getElement('spark-picker'),
    yourSparks: getElement('your-sparks'),
    opponentSparks: getElement('opponent-sparks'),
    neighborButton: getElement('ask-neighbor')
};

// A decorative image: the text beside it says the same.
export function createImage(src, className = '') {
    const image = document.createElement('img');
    image.src = src;
    image.alt = '';
    image.className = className;
    return image;
}

// The moving picture of a creature, for where it appears big. The small ones and
// who asks for less motion on the device get the still picture.
export const getLivingImage = ({ slug }) => `img/criaturas/${prefersReducedMotion() ? '' : 'vivas/'}${slug}.png`;

// The same for the drawings of the elements and the portraits of the neighbours.
// folder: 'elementos' or 'moradores'.
export const getLivingArt = (folder, name) => `img/${folder}/${prefersReducedMotion() ? '' : 'vivos/'}${name}.png`;

// Whether another site, like itch.io, shows the game inside its page. There the game can't
// be installed, and each version comes from a new address, so nothing is kept for offline.
export const isEmbedded = window.self !== window.top;

const SVG = 'http://www.w3.org/2000/svg';

// One of the drawings in the first svg of index.html.
export function createIcon(name, className = '', viewBox = '0 0 8 8') {
    const icon = document.createElementNS(SVG, 'svg');
    icon.setAttribute('viewBox', viewBox);
    icon.setAttribute('class', className);
    icon.setAttribute('aria-hidden', 'true');
    icon.append(createUse(name));
    return icon;
}

// transform: places a drawing inside another.
export function createUse(name, transform) {
    const shape = document.createElementNS(SVG, 'use');
    shape.setAttribute('href', `#icon-${name}`);
    if (transform) shape.setAttribute('transform', transform);
    return shape;
}

// The drawing of a power: the same on the cards and on its lantern.
export function createStatIcon(stat) {
    const icon = createIcon(stat, 'stat-icon');
    icon.dataset.stat = stat;
    return icon;
}

// A term and its value, for a <dl>.
export function createPair(label, value) {
    const pair = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.innerText = label;
    description.innerText = value;
    pair.append(term, description);
    return pair;
}

// Display Handling
export function hideElements(...selectors) {
    selectors.forEach(selector => { getQuerySelector(selector).hidden = true; });
}

export function showElement(selector) {
    getElement(selector).hidden = false;
}

export function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
