// Runs the game on the page: menu actions, the flow of each duel and the
// saved game. The rules are in GameEngine.js and the drawing in js/ui/.
import { Game, isValidSavedGame } from './GameEngine.js';
import { getOpponentStat, statLabels } from './Stat.js';
import { WIND_BONUS } from './Wind.js';
import { Collection } from './Collection.js';
import * as SavedGameStore from './SavedGameStore.js';
import { elements, getElement, hideElements, showElement } from './ui/dom.js';
import { addLog, resetLog, showAnnouncedStats, showDuelResult } from './ui/log.js';
import {
    hideContinueButton, showContinueButton, updateTurnMessage, updateLanterns, updateWind, showWindOptions, hideWindOptions, showDuelCard, showHiddenCard,
    clearDuelCards, revealOpponentCard, markDuelWinner, renderHand, emptyHandPlace
} from './ui/table.js';
import {
    getGameMode, setGameMode, setupModePicker, getOpponentDifficulty, setOpponentDifficulty, setupDifficultyPicker,
    setResumeVisible, showGameResult
} from './ui/menu.js';
import { setupBestiary, showOpenedPages } from './ui/bestiary.js';
import { setupTypeChart } from './ui/typeChart.js';
import { setupTypeTip } from './ui/typeTip.js';
import { setupLayout } from './ui/layout.js';
import { setupSound, playEffect, playSong } from './ui/sound.js';
import { pickCast } from './cutscene/cast.js';
import { playCutscene, preloadCutscene } from './ui/cutscene.js';

const OPPONENT_THINKING_DELAY = 900;
const LANTERN_SOUND_DELAY = 350;
const DUEL_EFFECTS = { you: 'roundWon', opponent: 'roundLost' };
const LANTERN_EFFECTS = { you: 'lightLantern', opponent: 'rivalLantern' };
const DUEL_MESSAGES = { you: 'won', opponent: 'lost' };
const SAVED_GAME_KEY = 'bestiario-de-brisalume:partida:v2';
// Games saved under the old rules can't continue under the current ones.
const OLD_SAVED_GAME_KEY = 'bestiario-de-brisalume:partida:v1';
const COLLECTION_KEY = 'bestiario-de-brisalume:colecao:v1';

const collection = new Collection(localStorage, COLLECTION_KEY);

let game = null;
let lastDuel = null;
let answering = false;
let openedPages = [];
let gameTimeoutGeneration = 0;
const pendingGameTimeouts = new Set();

function cancelPendingGameTimeouts() {
    gameTimeoutGeneration += 1;
    pendingGameTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
    pendingGameTimeouts.clear();
}

function scheduleGameTimeout(callback, delay) {
    const generation = gameTimeoutGeneration;
    const timeoutId = setTimeout(() => {
        pendingGameTimeouts.delete(timeoutId);
        if (generation !== gameTimeoutGeneration) return;
        callback();
    }, delay);
    pendingGameTimeouts.add(timeoutId);
}

// Saved game
function readSavedGame() {
    return SavedGameStore.read(localStorage, SAVED_GAME_KEY, isValidSavedGame);
}

function updateResumeOption() {
    setResumeVisible(!!readSavedGame());
}

function saveGame() {
    SavedGameStore.write(localStorage, SAVED_GAME_KEY, game.toSavedGame());
}

function clearSavedGame() {
    SavedGameStore.remove(localStorage, SAVED_GAME_KEY);
    setResumeVisible(false);
}

function resumeSavedGame() {
    const savedGame = readSavedGame();
    if (!savedGame) {
        updateResumeOption();
        return;
    }

    cancelPendingGameTimeouts();
    game = Game.fromSavedGame(savedGame);
    setOpponentDifficulty(game.difficulty);
    setGameMode(game.mode);
    openTable();
    mountDuel();
}

function openTable() {
    hideElements('.menu', 'header');
    showElement('table');
    playSong('match');
}

// Game flow
function startGame() {
    clearSavedGame();
    cancelPendingGameTimeouts();
    playEffect('openPack');
    openTable();
    game = new Game({ mode: getGameMode(), difficulty: getOpponentDifficulty() });
    game.deal();
    mountDuel();
}

// Shows the start of a duel, or the middle of it in a saved game.
function mountDuel() {
    cancelPendingGameTimeouts();
    answering = false;
    hideContinueButton();
    hideWindOptions();
    resetLog();
    clearDuelCards();
    updateLanterns(game);
    updateWind(game);
    playEffect('dealCards');
    saveGame();
    if (game.windTurner === 'you') return awaitWindChoice();

    const windMessage = game.windTurner ? turnOpponentWind()
        : game.wind && `Vento em ${game.wind}: esse elemento soma ${WIND_BONUS}.`;
    startAttack();
    if (windMessage) addLog(windMessage);
}

// The loser of the last duel chooses where the wind goes before the next one.
function awaitWindChoice() {
    updateTurnMessage('wind');
    addLog(`Você perdeu, então escolhe para onde vai o vento. O elemento dele soma ${WIND_BONUS}.`);
    renderHand(game);
    showWindOptions(game.wind, element => {
        turnWind(element);
        hideWindOptions();
        resetLog();
        startAttack();
    });
}

// Returns what the opponent did, for the notes.
function turnOpponentWind() {
    const previous = game.wind;
    turnWind(game.pickOpponentWind());
    return game.wind === previous ? `O oponente deixou o vento em ${game.wind}.`
        : `O oponente girou o vento para ${game.wind}.`;
}

function turnWind(element) {
    game.turnWind(element);
    playEffect('turnWind');
    updateWind(game);
    saveGame();
}

function startAttack() {
    if (game.attacker === 'you') {
        if (game.attack) return awaitOpponentAnswer();
        updateTurnMessage('attack');
        addLog('Toque em um atributo de uma das suas criaturas.');
        renderHand(game, attack);
    } else {
        if (game.attack) return showOpponentAttack();
        updateTurnMessage('opponent');
        renderHand(game);
        scheduleGameTimeout(opponentAttack, OPPONENT_THINKING_DELAY);
    }
}

function attack(card, stat) {
    if (game.attack) return;
    game.declareAttack(card, stat);
    saveGame();
    playEffect('choose');
    awaitOpponentAnswer();
}

function awaitOpponentAnswer() {
    const { card, stat } = game.attack;
    resetLog();
    renderHand(game);
    emptyHandPlace(card);
    showDuelCard('you', card);
    showAnnouncedStats({ you: stat, opponent: getOpponentStat(stat) });
    updateTurnMessage('opponent');
    scheduleGameTimeout(() => {
        const answer = game.pickOpponentAnswer();
        playEffect('opponentChoose');
        showHiddenCard('opponent', answer);
        settleDuel(answer);
    }, OPPONENT_THINKING_DELAY);
}

function opponentAttack() {
    const { card, stat } = game.pickOpponentAttack();
    game.declareAttack(card, stat);
    saveGame();
    playEffect('opponentChoose');
    showOpponentAttack();
}

function showOpponentAttack() {
    const { card, stat } = game.attack;
    const answerStat = getOpponentStat(stat);
    resetLog();
    showHiddenCard('opponent', card);
    showAnnouncedStats({ you: answerStat, opponent: stat });
    updateTurnMessage('answer');
    addLog(`O oponente atacou com ${statLabels[stat]}. Escolha quem responde com ${statLabels[answerStat]}.`);
    renderHand(game, answer);
}

function answer(card) {
    if (answering) return;
    answering = true;
    playEffect('choose');
    emptyHandPlace(card);
    showDuelCard('you', card);
    settleDuel(card);
}

// Turns the opponent's card over and shows who won. The rules are applied only
// then, so a game left in the middle is resumed with the answer still open.
function settleDuel(answerCard) {
    const opponentCard = game.attacker === 'opponent' ? game.attack.card : answerCard;
    revealOpponentCard(opponentCard, scheduleGameTimeout, () => {
        lastDuel = game.answerAttack(answerCard);
        const { winner, lantern } = lastDuel;
        showDuelResult(lastDuel, game.wind);
        markDuelWinner(winner);
        updateLanterns(game, lantern);
        updateWind(game);
        updateTurnMessage(DUEL_MESSAGES[winner] ?? 'tied');
        playEffect(DUEL_EFFECTS[winner] ?? 'roundTied');
        if (lantern) scheduleGameTimeout(() => playEffect(LANTERN_EFFECTS[winner]), LANTERN_SOUND_DELAY);
        finishDuel();
    });
}

function finishDuel() {
    if (game.isOver) {
        clearSavedGame();
        // Saved now, so leaving before the cutscene doesn't lose the prize.
        openedPages = collection.openPagesFor(game);
        preloadCutscene(pickCast(game, lastDuel));
    } else {
        saveGame();
    }
    showContinueButton(game);
    elements.continueButton.focus({ preventScroll: true });
}

function continueGame() {
    if (game.isOver) handleGameOver();
    else mountDuel();
}

async function handleGameOver() {
    cancelPendingGameTimeouts();
    const cast = pickCast(game, lastDuel);
    if (cast) await playCutscene(cast);
    hideElements('.table');
    showElement('header');
    showElement('menu');
    showGameResult(game.outcome);
    playSong('menu');
    if (game.outcome === 'draw') playEffect('gameTied');
    showOpenedPages(openedPages);
    openedPages = [];
}

// Start-up
getElement('bestiary-pack').addEventListener('click', startGame);
getElement('next-turn').addEventListener('click', continueGame);
elements.resumeButton.addEventListener('click', resumeSavedGame);

SavedGameStore.remove(localStorage, OLD_SAVED_GAME_KEY);
setupModePicker();
setupDifficultyPicker();
setupBestiary(collection);
updateResumeOption();
setupSound();
playSong('menu');
setupTypeChart();
setupTypeTip();
setupLayout();
