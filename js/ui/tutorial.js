// The guide of the guided game: what it says on the table, what it points at
// and its dialog, which invites new players and says goodbye at the end.
import { elements, getElement, getLivingImage } from './dom.js';
import { bringForward } from './hand.js';
import { playEffect } from './sound.js';
import { cardCatalog } from '../CardData.js';
import { GUIDE } from '../Tutorial.js';

const dialog = getElement('guide-dialog');
let onDismiss = null;

const findStat = ({ card, stat }) => [...elements.hand.children]
    .find(element => element.dataset.card === card)?.querySelector(`.stat[data-stat="${stat}"]`);

function findFocus(focus) {
    if (!focus) return null;
    if (typeof focus === 'object') return findStat(focus);
    return {
        lanterns: getElement('lantern-panel'),
        hand: elements.hand,
        hint: elements.opponentCard.querySelector('.duel-type')
    }[focus];
}

// focus: see lessons in Tutorial.js. Without it, the guide points at nothing.
export function showGuide(text, focus = null) {
    clearGuideFocus();
    getElement('guide').hidden = false;
    getElement('guide-text').innerText = text;
    const target = findFocus(focus);
    target?.classList.add('guided');
    // The card of the stat may be behind the others.
    if (target?.matches('.stat')) bringForward(target.closest('.hand-card'));
}

export function clearGuideFocus() {
    elements.table.querySelectorAll('.guided').forEach(element => element.classList.remove('guided'));
}

export function setGuideVisible(visible) {
    clearGuideFocus();
    getElement('guide').hidden = !visible;
    getElement('guide-leave').hidden = !visible;
    getElement('guide-text').innerText = '';
}

// picture: an element shown above the text, if any.
// actions: [{ label, onClick }], the main one first. dismiss: what closing the
// dialog without choosing does.
export function openGuideDialog({ title, text, picture = null, actions, dismiss = () => {} }) {
    getElement('guide-dialog-title').innerText = title;
    getElement('guide-dialog-text').innerText = text;
    getElement('guide-dialog-picture').replaceChildren(...(picture ? [picture] : []));
    getElement('guide-dialog-actions').replaceChildren(...actions.map(({ label, onClick }, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = i ? 'primary-action secondary' : 'primary-action';
        button.innerText = label;
        button.addEventListener('click', () => {
            onDismiss = null;
            dialog.close();
            onClick();
        });
        return button;
    }));
    onDismiss = dismiss;
    dialog.showModal();
}

export function setupGuide({ onStart, onLeave }) {
    const guide = cardCatalog.get(GUIDE);
    document.querySelectorAll('.guide-art').forEach(image => { image.src = getLivingImage(guide); });
    getElement('open-tutorial').addEventListener('click', onStart);
    getElement('guide-leave').addEventListener('click', () => {
        playEffect('select');
        onLeave();
    });
    // Esc closes the dialog by itself.
    dialog.addEventListener('close', () => {
        // The event comes late, when a choice may have opened the dialog again.
        if (dialog.open) return;
        const dismiss = onDismiss;
        onDismiss = null;
        dismiss?.();
    });
}
