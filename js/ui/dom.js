// Shortcuts for the page's elements, shared by the UI modules.
export const getElement = (id) => document.getElementById(id);
export const getQuerySelector = (selector) => document.querySelector(selector);

export const elements = {
    appShell: getQuerySelector('.app-shell'),
    header: getQuerySelector('header'),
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
    orientationPrompt: getElement('orientation-prompt'),
    orientationStatus: getElement('orientation-status'),
    enterLandscapeButton: getElement('enter-landscape'),
    continuePortraitButton: getElement('continue-portrait')
};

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
