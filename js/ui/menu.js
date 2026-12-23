// The menu: mode, opponent level, the resume button and the last game's result.
import { elements, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { gameModes, getMode, DEFAULT_GAME_MODE, prizeModes } from '../Modes.js';
import { opponentDifficulties, DEFAULT_OPPONENT_DIFFICULTY } from '../OpponentAI.js';

const DIFFICULTY_KEY = 'bestiario-de-brisalume:dificuldade';
const MODE_KEY = 'bestiario-de-brisalume:modo';
const difficultyDescriptions = {
    easy: 'Sempre joga o maior número da mão.',
    normal: 'Metade das vezes, planeja quais lampiões acender.',
    hard: 'Planeja os lampiões e usa a dica de elemento da sua carta.'
};
const difficultyInputs = document.querySelectorAll('input[name="difficulty"]');
let opponentDifficulty = DEFAULT_OPPONENT_DIFFICULTY;
let gameMode = DEFAULT_GAME_MODE;
// The modes that the chapters of the journey already opened.
const openPrizes = new Set();

export function getOpponentDifficulty() {
    return opponentDifficulty;
}

export function setOpponentDifficulty(difficulty) {
    if (!opponentDifficulties.includes(difficulty)) difficulty = DEFAULT_OPPONENT_DIFFICULTY;
    opponentDifficulty = difficulty;
    difficultyInputs.forEach(input => { input.checked = input.value === difficulty; });
    getElement('difficulty-description').innerText = difficultyDescriptions[difficulty];
}

export function getGameMode() {
    return gameMode;
}

export function setGameMode(id) {
    gameMode = gameModes.some(mode => mode.id === id) && (!prizeModes.includes(id) || openPrizes.has(id)) ? id : DEFAULT_GAME_MODE;
    document.querySelectorAll('input[name="mode"]').forEach(input => { input.checked = input.value === gameMode; });
    getElement('mode-description').innerText = getMode(gameMode).description;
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

export function setupModePicker(wonPrizes) {
    getElement('mode-description').before(...gameModes.map(({ id, name }) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        const text = document.createElement('span');
        Object.assign(input, { type: 'radio', name: 'mode', value: id });
        text.textContent = name;
        label.hidden = prizeModes.includes(id);
        label.append(input, text);
        input.addEventListener('change', () => {
            setGameMode(id);
            playEffect('select');
            storeChoice(MODE_KEY, id);
        });
        return label;
    }));
    openPrizeModes(wonPrizes);
    setGameMode(readChoice(MODE_KEY));
}

export function setupDifficultyPicker() {
    difficultyInputs.forEach(input => input.addEventListener('change', () => {
        setOpponentDifficulty(input.value);
        playEffect('select');
        storeChoice(DIFFICULTY_KEY, opponentDifficulty);
    }));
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
