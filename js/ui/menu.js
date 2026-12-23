// The menu: mode, opponent level, the resume button and the last game's result.
import { elements, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { gameModes, isGameMode, DEFAULT_GAME_MODE } from '../Modes.js';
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
    gameMode = isGameMode(id) ? id : DEFAULT_GAME_MODE;
    document.querySelectorAll('input[name="mode"]').forEach(input => { input.checked = input.value === gameMode; });
    getElement('mode-description').innerText = gameModes.find(mode => mode.id === gameMode).description;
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

export function setupModePicker() {
    getElement('mode-description').before(...gameModes.map(({ id, name }) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        const text = document.createElement('span');
        Object.assign(input, { type: 'radio', name: 'mode', value: id });
        text.textContent = name;
        label.append(input, text);
        input.addEventListener('change', () => {
            setGameMode(id);
            playEffect('select');
            storeChoice(MODE_KEY, id);
        });
        return label;
    }));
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

export function showGameResult(outcome) {
    const resultMessage = getElement('result-message');
    resultMessage.dataset.outcome = outcome;
    resultMessage.innerText = {
        win: 'Você venceu a partida!',
        loss: 'O oponente venceu a partida',
        draw: 'A partida terminou empatada'
    }[outcome];
}
