// Runs the game on the page: menu actions, the flow of each duel and the
// saved game. The rules are in GameEngine.js and the drawing in js/ui/.
import { Game, isValidSavedGame } from './GameEngine.js';
import { getOpponentStat, statLabels } from './Stat.js';
import { WIND_BONUS } from './Wind.js';
import { KEEPSAKE_BONUS, getKeepsakeHeirs } from './Keepsake.js';
import { Collection } from './Collection.js';
import * as SavedGameStore from './SavedGameStore.js';
import { elements, getElement, hideElements, showElement } from './ui/dom.js';
import { addLog, setNotes, resetLog, showAnnouncedStats, showDuelResult } from './ui/log.js';
import {
    hideContinueButton, showContinueButton, updateTurnMessage, updateLanterns, updateWind, showWindOptions, hideWindOptions, showDuelCard, showHiddenCard,
    clearDuelCards, revealOpponentCard, markDuelWinner, renderHand, showHelperButton, emptyHandPlace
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
// Your turn: what choosing a stat does and the notes of the table.
let turn = null;
let helper = null;
let choosingHelper = false;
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
    showHelperButton(null);
    elements.table.dataset.mode = game.mode;
    resetLog();
    clearDuelCards();
    updateLanterns(game);
    updateWind(game);
    playEffect('dealCards');
    saveGame();
    if (game.windTurner === 'you') return awaitWindChoice();
    if (game.pendingKeepsake?.player === 'you') return awaitHeirChoice();
    startAttack(settleOpponentChoice());
}

// What the opponent does after losing a duel, when the mode lets it choose
// something. Returns a note about it.
function settleOpponentChoice() {
    if (game.windTurner) return turnOpponentWind();
    if (game.pendingKeepsake) {
        const { stat } = game.pendingKeepsake;
        giveKeepsake(game.pickOpponentHeir());
        return `O oponente guardou uma lembrança de ${statLabels[stat]}.`;
    }
    return game.wind && `Vento em ${game.wind}: esse elemento soma ${WIND_BONUS}.`;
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

// Your creature that lost leaves a keepsake to one of the hand.
function awaitHeirChoice() {
    const { card, stat } = game.pendingKeepsake;
    updateTurnMessage('keepsake');
    addLog(`Lembrança de ${card.name}: +${KEEPSAKE_BONUS} em ${statLabels[stat]}. Quem fica com ela?`);
    renderHand(game, {
        picks: getKeepsakeHeirs(game.hands.you, game.keepsakes),
        pickLabel: 'Escolher',
        onPick: heir => {
            giveKeepsake(heir);
            resetLog();
            startAttack();
        }
    });
}

function giveKeepsake(card) {
    game.giveKeepsake(card);
    playEffect('giveKeepsake');
    saveGame();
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

// Your turn to choose a stat and, in the helpers mode, who helps.
function openTurn(onChoose, ...notes) {
    turn = { onChoose, notes, state: elements.turnMessage.dataset.state };
    helper = null;
    choosingHelper = false;
    renderTurn();
}

function renderTurn() {
    updateTurnMessage(choosingHelper ? 'helper' : turn.state);
    if (choosingHelper) {
        setNotes('A ajudante soma metade do valor dela e sai do jogo junto.');
        renderHand(game, { picks: game.hands.you, pickLabel: 'Chamar', onPick: chooseHelper });
        showHelperButton('Voltar', () => chooseHelper(null));
        return;
    }
    setNotes(...turn.notes);
    renderHand(game, { onChoose: turn.onChoose, helper });
    if (helper) showHelperButton('Dispensar ajudante', () => chooseHelper(null));
    else if (game.canCallHelper('you')) showHelperButton(`Chamar ajudante (${game.calls.you})`, openHelperChoice);
    else showHelperButton(null);
}

function openHelperChoice() {
    choosingHelper = true;
    playEffect('select');
    renderTurn();
}

function chooseHelper(card) {
    helper = card;
    choosingHelper = false;
    playEffect(card ? 'callHelper' : 'select');
    renderTurn();
}

// note: what happened between the last duel and this one.
function startAttack(note = null) {
    if (game.attacker === 'you') {
        if (game.attack) return awaitOpponentAnswer();
        updateTurnMessage('attack');
        openTurn(attack, 'Toque em um atributo de uma das suas criaturas.', note);
    } else {
        if (game.attack) return showOpponentAttack();
        updateTurnMessage('opponent');
        setNotes(note);
        renderHand(game);
        scheduleGameTimeout(opponentAttack, OPPONENT_THINKING_DELAY);
    }
}

function attack(card, stat) {
    if (game.attack) return;
    game.declareAttack(card, stat, helper);
    saveGame();
    playEffect('choose');
    awaitOpponentAnswer();
}

function awaitOpponentAnswer() {
    const { card, stat, helper: yourHelper } = game.attack;
    resetLog();
    showHelperButton(null);
    renderHand(game);
    [card, yourHelper].filter(Boolean).forEach(emptyHandPlace);
    showDuelCard('you', card, yourHelper);
    showAnnouncedStats({ you: stat, opponent: getOpponentStat(stat) });
    updateTurnMessage('opponent');
    scheduleGameTimeout(() => {
        const answer = game.pickOpponentAnswer();
        playEffect('opponentChoose');
        showHiddenCard('opponent', answer.card, answer.helper);
        settleDuel(answer.card, answer.helper);
    }, OPPONENT_THINKING_DELAY);
}

function opponentAttack() {
    const choice = game.pickOpponentAttack();
    game.declareAttack(choice.card, choice.stat, choice.helper);
    saveGame();
    playEffect('opponentChoose');
    showOpponentAttack();
}

function showOpponentAttack() {
    const { card, stat, helper: rivalHelper } = game.attack;
    const answerStat = getOpponentStat(stat);
    const bonus = game.getShownBonus(card, stat, rivalHelper);
    const source = rivalHelper ? rivalHelper.name : 'uma lembrança';
    resetLog();
    showHiddenCard('opponent', card, rivalHelper);
    showAnnouncedStats({ you: answerStat, opponent: stat });
    updateTurnMessage('answer');
    openTurn(answer, `O oponente atacou com ${statLabels[stat]}${bonus ? ` (+${bonus} de ${source})` : ''}. Escolha quem responde com ${statLabels[answerStat]}.`);
}

function answer(card) {
    if (answering) return;
    answering = true;
    playEffect('choose');
    showHelperButton(null);
    [card, helper].filter(Boolean).forEach(emptyHandPlace);
    showDuelCard('you', card, helper);
    settleDuel(card, helper);
}

// Turns the opponent's card over and shows who won. The rules are applied only
// then, so a game left in the middle is resumed with the answer still open.
function settleDuel(answerCard, answerHelper) {
    const opponent = game.attacker === 'opponent' ? game.attack : { card: answerCard, helper: answerHelper };
    revealOpponentCard(opponent.card, opponent.helper, scheduleGameTimeout, () => {
        lastDuel = game.answerAttack(answerCard, answerHelper);
        const { winner, lantern } = lastDuel;
        showDuelResult(lastDuel, game);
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
