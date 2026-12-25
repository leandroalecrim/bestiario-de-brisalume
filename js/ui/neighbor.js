// The neighbours on the page: the dialog that opens before a game, for you to choose one,
// the button that asks for the help on the table, and what each one does, in the help.
import { t } from '../i18n/language.js';
import { getNeighbor, neighbors } from '../Neighbors.js';
import { createImage, elements, getElement, getLivingArt } from './dom.js';
import { playEffect } from './sound.js';

const dialog = getElement('neighbor-dialog');
let onChosen = null;

const createPortrait = ({ id }) => createImage(getLivingArt('moradores', id));

function createOption(neighbor) {
    const button = document.createElement('button');
    const text = document.createElement('span');
    const name = document.createElement('strong');
    button.type = 'button';
    // The help has the whole explanation.
    button.setAttribute('aria-label', t('{title}: {text}', { title: neighbor.name, text: neighbor.help }));
    name.textContent = neighbor.name;
    text.append(name, ' ', neighbor.short);
    button.append(createPortrait(neighbor), text);
    button.addEventListener('click', () => choose(neighbor.id));
    return button;
}

function choose(id) {
    const start = onChosen;
    dialog.close();
    start(id);
}

// onChoose(id) starts the game, with null to play without help. Closing the dialog starts
// nothing.
export function chooseNeighbor(onChoose) {
    onChosen = onChoose;
    playEffect('select');
    dialog.showModal();
    dialog.scrollTop = 0;
}

export function setupNeighbors() {
    getElement('neighbor-options').replaceChildren(...neighbors.map(createOption));
    getElement('neighbor-none').addEventListener('click', () => choose(null));
    getElement('neighbor-close').addEventListener('click', () => dialog.close());
    getElement('help-neighbors').append(...neighbors.map(({ name, help }) => {
        const rule = document.createElement('div');
        const title = document.createElement('dt');
        const text = document.createElement('dd');
        title.innerText = name;
        text.innerText = help;
        rule.append(title, text);
        return rule;
    }));
}

// The button that asks for the help: id is null when it can't be asked for now.
export function showNeighborButton(id, onClick) {
    const button = elements.neighborButton;
    button.hidden = !id;
    button.onclick = onClick;
    if (!id) return;
    const neighbor = getNeighbor(id);
    const name = document.createElement('small');
    const text = document.createElement('span');
    name.textContent = neighbor.name;
    text.append(name, ' ', neighbor.short);
    button.setAttribute('aria-label', t('{title}: {text}', { title: neighbor.name, text: neighbor.short }));
    button.replaceChildren(createPortrait(neighbor), text);
}
