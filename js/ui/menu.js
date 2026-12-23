// The menu: its views, mode, opponent level, the resume button and the last game's result.
import { elements, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { gameModes, getMode, DEFAULT_GAME_MODE, prizeModes } from '../Modes.js';
import { opponentDifficulties, DEFAULT_OPPONENT_DIFFICULTY } from '../OpponentAI.js';

const DIFFICULTY_KEY = 'bestiario-de-brisalume:dificuldade';
const MODE_KEY = 'bestiario-de-brisalume:modo';
const difficulties = {
    easy: { name: 'Fácil', description: 'Sempre joga o maior número da mão.' },
    normal: { name: 'Normal', description: 'Metade das vezes, planeja quais lampiões acender.' },
    hard: { name: 'Difícil', description: 'Planeja os lampiões e usa a dica de elemento da sua carta.' }
};
// The views of the menu, besides the first one, and the button of it that opens each.
const viewButtons = { 'menu-setup': 'open-setup', 'menu-help': 'open-help' };
let opponentDifficulty = DEFAULT_OPPONENT_DIFFICULTY;
let gameMode = DEFAULT_GAME_MODE;
// The modes that the chapters of the journey already opened.
const openPrizes = new Set();

// Shows one view of the menu. Without an id, the first one.
export function showMenuView(id = 'menu-home') {
    document.querySelectorAll('.menu-view').forEach(view => { view.hidden = view.id !== id; });
    document.querySelectorAll('#menu-help details').forEach(details => { details.open = false; });
}

function leaveMenuView() {
    const { id } = document.querySelector('.menu-view:not([hidden])');
    if (!viewButtons[id]) return;
    playEffect('select');
    showMenuView();
    getElement(viewButtons[id]).focus({ preventScroll: true });
}

export function setupMenuViews() {
    Object.entries(viewButtons).forEach(([id, opener]) => {
        const back = getElement(id).querySelector('.menu-back');
        getElement(opener).addEventListener('click', () => {
            playEffect('select');
            showMenuView(id);
            back.focus({ preventScroll: true });
        });
        back.addEventListener('click', leaveMenuView);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !getElement('menu').hidden && !document.querySelector('dialog[open]')) leaveMenuView();
    });
}

function updateMatchSummary() {
    getElement('match-summary').innerText = `Modo ${getMode(gameMode).name} · Oponente ${difficulties[opponentDifficulty].name}`;
}

export function getOpponentDifficulty() {
    return opponentDifficulty;
}

export function setOpponentDifficulty(difficulty) {
    if (!opponentDifficulties.includes(difficulty)) difficulty = DEFAULT_OPPONENT_DIFFICULTY;
    opponentDifficulty = difficulty;
    checkChoice('difficulty', difficulty);
    updateMatchSummary();
}

export function getGameMode() {
    return gameMode;
}

export function setGameMode(id) {
    gameMode = gameModes.some(mode => mode.id === id) && (!prizeModes.includes(id) || openPrizes.has(id)) ? id : DEFAULT_GAME_MODE;
    checkChoice('mode', gameMode);
    updateMatchSummary();
}

// Shows the modes that the end of each chapter of the journey opens.
export function openPrizeModes(ids) {
    ids.forEach(id => {
        openPrizes.add(id);
        document.querySelector(`input[name="mode"][value="${id}"]`).parentElement.hidden = false;
    });
}

function readChoice(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function storeChoice(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // The choice still applies to this visit.
    }
}

function checkChoice(group, value) {
    document.querySelectorAll(`input[name="${group}"]`).forEach(input => { input.checked = input.value === value; });
}

// A choice with its description always in sight.
function createChoice(group, value, { name, description }, onChoose) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    const text = document.createElement('span');
    const title = document.createElement('strong');
    Object.assign(input, { type: 'radio', name: group, value });
    title.textContent = name;
    text.append(title, ' ', description);
    label.append(input, text);
    input.addEventListener('change', () => {
        onChoose(value);
        playEffect('select');
    });
    return label;
}

export function setupModePicker(wonPrizes) {
    getElement('mode-picker').append(...gameModes.map(mode => {
        const choice = createChoice('mode', mode.id, mode, id => {
            setGameMode(id);
            storeChoice(MODE_KEY, id);
        });
        choice.hidden = prizeModes.includes(mode.id);
        return choice;
    }));
    openPrizeModes(wonPrizes);
    setGameMode(readChoice(MODE_KEY));
}

export function setupDifficultyPicker() {
    getElement('difficulty-picker').append(...opponentDifficulties.map(id => createChoice('difficulty', id, difficulties[id], value => {
        setOpponentDifficulty(value);
        storeChoice(DIFFICULTY_KEY, value);
    })));
    setOpponentDifficulty(readChoice(DIFFICULTY_KEY));
}

export function setResumeVisible(visible) {
    elements.resumeButton.hidden = !visible;
}

// Without an outcome, clears the message of the last game.
export function showGameResult(outcome = null) {
    const resultMessage = getElement('result-message');
    if (!outcome) {
        delete resultMessage.dataset.outcome;
        resultMessage.innerText = '';
        return;
    }
    resultMessage.dataset.outcome = outcome;
    resultMessage.innerText = {
        win: 'Você venceu a partida!',
        loss: 'O oponente venceu a partida',
        draw: 'A partida terminou empatada'
    }[outcome];
}
