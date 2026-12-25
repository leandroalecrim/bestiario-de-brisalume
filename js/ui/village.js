// The parts of the menu that open little by little (js/Village.js).
import { getElement } from './dom.js';
import { basicStats, stats } from '../Stat.js';
import { updateEventHelp } from './event.js';
import { playEffect } from './sound.js';

// The button of each part in the first view of the menu. The neighbours have none.
const buttons = { event: 'open-event', clue: 'open-clue', daily: 'open-daily', setup: 'open-setup', deck: 'menu-deck' };

// The powers the player already has: the book, the deck and the help only tell about those.
export const getKnownStats = () => document.body.hasAttribute('data-basic') ? basicStats : stats;

// opened: the parts that the last game opened, to call attention to them.
export function updateVillage(village, opened = []) {
    Object.entries(buttons).forEach(([part, id]) => {
        const button = getElement(id);
        button.toggleAttribute('data-closed', !village.isOpen(part));
        button.classList.toggle('just-opened', opened.includes(part));
    });
    document.body.toggleAttribute('data-basic', !village.isOpen('powers'));
    updateEventHelp();
    // Without another choice, the mode and the level are one thing less to read.
    getElement('match-summary').toggleAttribute('data-closed', !village.isOpen('setup'));
    getElement('open-village').hidden = village.isComplete;
}

export function setupVillage(village) {
    updateVillage(village);
    getElement('open-village').addEventListener('click', () => {
        village.openAll();
        playEffect('openPack');
        updateVillage(village, Object.keys(buttons));
        // Back to the menu, where the new buttons are.
        getElement('menu-help').querySelector('.menu-back').click();
    });
    // Seen once, it's not news anymore.
    Object.values(buttons).forEach(id => getElement(id).addEventListener('click', () => getElement(id).classList.remove('just-opened')));
}
