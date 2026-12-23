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
    helperButton: getElement('call-helper')
};

// A decorative image: the text beside it says the same.
export function createImage(src, className = '') {
    const image = document.createElement('img');
    image.src = src;
    image.alt = '';
    image.className = className;
    return image;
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
