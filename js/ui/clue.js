// The clue of the week in the menu: its button and the dialog with the note and the suspects.
import { t } from '../i18n/language.js';
import { createImage, getElement, getLivingImage } from './dom.js';
import { getCardImage, openBook } from './bestiary.js';
import { playEffect } from './sound.js';
import { cardCatalog } from '../CardData.js';
import { DETECTIVE, EXTRA_CLUES, getDaysToNextClue } from '../Clue.js';

const REFRESH_DELAY = 30 * 1000;

const dialog = getElement('clue-dialog');
const guessButton = getElement('clue-guess');
let record = null;
let onFound = () => {};
// The suspect the player is about to name.
let chosen = null;
let shownState = null;

function describeState({ isSolved, canGuess }) {
    if (isSolved) return t('Você descobriu!');
    if (canGuess) return t('Quem é a criatura?');
    return getDaysToNextClue() === 1 ? t('Pista nova amanhã') : t('Novo palpite amanhã');
}

export function updateClueButton() {
    getElement('clue-summary').innerText = describeState(record.getState());
}

function getStatus({ answer, guesses, isSolved, canGuess }) {
    const days = getDaysToNextClue();
    if (isSolved) {
        return [
            t('Foi {creature}! A página dessa criatura ganhou o selo da Toupeira no Bestiário.', { creature: answer.label }),
            days === 1 ? t('A próxima pista chega amanhã.') : t('A próxima pista chega em {days} dias.', { days })
        ].join(' ');
    }
    if (canGuess) return t('Escolha uma criatura. Vale um palpite por dia.');
    const creature = cardCatalog.get(guesses.at(-1))?.label;
    if (days === 1) return t('Não foi {creature}. Amanhã chega uma pista nova!', { creature });
    return guesses.length === 1 && EXTRA_CLUES
        ? t('Não foi {creature}, e a Toupeira riscou mais duas da lista. Volte amanhã para outro palpite!', { creature })
        : t('Não foi {creature}. Volte amanhã para outro palpite!', { creature });
}

function createSuspect(card, { ruledOut, canGuess }) {
    const button = document.createElement('button');
    const name = document.createElement('span');
    const isOut = ruledOut.includes(card.name);
    button.type = 'button';
    button.dataset.card = card.name;
    button.disabled = isOut || !canGuess;
    button.classList.toggle('ruled-out', isOut);
    name.innerText = card.label;
    if (isOut) button.setAttribute('aria-label', t('{creature}, fora da lista', { creature: card.label }));
    else if (canGuess) button.setAttribute('aria-pressed', false);
    button.append(createImage(getCardImage(card)), name);
    button.addEventListener('click', () => choose(card));
    return button;
}

function choose(card) {
    chosen = card;
    playEffect('select');
    getElement('clue-suspects').querySelectorAll('[aria-pressed]').forEach(button => {
        button.setAttribute('aria-pressed', button.dataset.card === card.name);
    });
    guessButton.disabled = false;
}

function showState() {
    const state = record.getState();
    const { answer, suspects, riddle, isSolved, canGuess } = state;
    shownState = state;
    chosen = null;
    getElement('clue-riddle').innerText = riddle;
    getElement('clue-art').src = getLivingImage(DETECTIVE);
    getElement('clue-suspects').hidden = isSolved;
    getElement('clue-suspects').replaceChildren(...suspects.map(card => createSuspect(card, state)));
    getElement('clue-answer').hidden = !isSolved;
    if (isSolved) getElement('clue-answer-art').src = getLivingImage(answer);
    getElement('clue-status').innerText = getStatus(state);
    guessButton.hidden = !canGuess;
    guessButton.disabled = true;
    getElement('clue-page').hidden = !isSolved;
}

function guess() {
    if (!chosen) return;
    const isRight = record.guess(chosen.name);
    showState();
    updateClueButton();
    if (isRight) onFound(shownState.answer);
    else if (isRight === false) playEffect('roundLost');
    // The button that was pressed is gone.
    getElement(isRight ? 'clue-page' : 'clue-close').focus({ preventScroll: true });
}

function openClue() {
    playEffect('select');
    showState();
    dialog.showModal();
    dialog.scrollTop = 0;
    getElement('clue-close').focus({ preventScroll: true });
}

// onAnswer(card): what a right guess gives.
export function setupClue(clueRecord, onAnswer) {
    record = clueRecord;
    onFound = onAnswer;
    getElement('open-clue').addEventListener('click', openClue);
    guessButton.addEventListener('click', guess);
    getElement('clue-close').addEventListener('click', () => dialog.close());
    getElement('clue-page').addEventListener('click', () => {
        dialog.close();
        openBook(shownState.answer);
    });
    // A click outside closes it.
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    updateClueButton();
    // The page can stay open until the next day.
    setInterval(() => {
        updateClueButton();
        const { week, canGuess } = record.getState();
        if (dialog.open && (week !== shownState.week || canGuess !== shownState.canGuess)) showState();
    }, REFRESH_DELAY);
}
