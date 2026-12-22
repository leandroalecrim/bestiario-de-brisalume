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
    yourPoints: getQuerySelector('#your-points'),
    opponentPoints: getQuerySelector('#opponent-points'),
    yourCards: getQuerySelector('#your-cards'),
    opponentCards: getQuerySelector('#opponent-cards'),
    yourXp: getElement('your-xp'),
    opponentXp: getElement('opponent-xp'),
    yourName: getQuerySelector('#your-label'),
    opponentName: getQuerySelector('#opponent-label'),
    yourType: getQuerySelector('#your-type'),
    yourTypeName: getQuerySelector('#your-type-name'),
    opponentType: getQuerySelector('#opponent-type'),
    opponentTypeName: getQuerySelector('#opponent-type-name'),
    yourImg: getElement('your-img'),
    opponentImg: getElement('opponent-img'),
    yourOptions: getQuerySelector('#your-options'),
    opponentOptions: getQuerySelector('#opponent-options'),
    yourEvolutionBanner: getElement('your-evolution-banner'),
    opponentEvolutionBanner: getElement('opponent-evolution-banner'),
    selectedStat: getQuerySelector('#selected-stat'),
    yourStatValue: getQuerySelector('#your-stat-value'),
    opponentStatValue: getQuerySelector('#opponent-stat-value'),
    typeMultiplier: getQuerySelector('#type-multiplier'),
    result: getQuerySelector('#result'),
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
