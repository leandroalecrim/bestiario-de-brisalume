// Runs the game on the page: menu actions, the flow of each round and the
// saved game. The rules are in GameEngine.js and the drawing in js/ui/.
import { bestiaryPack } from './CardData.js';
import { Game, EVOLUTION_XP, isValidSavedGame } from './GameEngine.js';
import { Collection } from './Collection.js';
import * as SavedGameStore from './SavedGameStore.js';
import { elements, getElement, hideElements, showElement, prefersReducedMotion } from './ui/dom.js';
import { addLog, resetLog, addXpProgressLog, showRoundScore } from './ui/log.js';
import {
    updateXpDisplay, animateXpGain, getXpLabel, hideContinueButton, showContinueButton,
    updateTurnMessage, resetCardsAnimations, updateDecksLength, updateImgs, updateNameAndType,
    updateStatsButtons, disableYourButtons, revealCard, highlightStats, playEvolutionAnimation,
    refreshDisplayedCard, updateChosenStatValue, applyCardsAnimations
} from './ui/table.js';
import { getOpponentDifficulty, setOpponentDifficulty, setupDifficultyPicker, setResumeVisible, showGameResult } from './ui/menu.js';
import { setupBestiary, showOpenedPages } from './ui/bestiary.js';
import { setupOrientationPrompt } from './ui/orientation.js';
import { setupTypeChart } from './ui/typeChart.js';
import { setupLayout } from './ui/layout.js';
import { setupSound, playEffect, playSong } from './ui/sound.js';
import { pickCast } from './cutscene/cast.js';
import { playCutscene, preloadCutscene } from './ui/cutscene.js';

const OPPONENT_THINKING_DELAY = 600;
const ROUND_EFFECTS = { you: 'roundWon', opponent: 'roundLost' };
const ROUND_MESSAGES = { you: 'won', opponent: 'lost' };
const SAVED_GAME_KEY = 'bestiario-de-brisalume:partida:v1';
const COLLECTION_KEY = 'bestiario-de-brisalume:colecao:v1';

const collection = new Collection(localStorage, COLLECTION_KEY);

let game = null;
let roundResolving = false;
let lastRound = null;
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
    game = Game.fromSavedGame(savedGame, { difficulty: getOpponentDifficulty() });
    setOpponentDifficulty(game.difficulty);
    roundResolving = false;

    hideElements('.menu', 'header');
    showElement('table');
    playSong('match');

    if (game.yourCard && game.opponentCard) {
        mountCurrentRound();
    } else {
        popCards();
    }
}

// Game flow
function selectPack(pack, evolutionMode = false) {
    clearSavedGame();
    cancelPendingGameTimeouts();
    hideElements('.menu', 'header');
    showElement('table');
    playEffect('openPack');
    playSong('match');
    game = new Game({ pack, evolutionMode, difficulty: getOpponentDifficulty() });
    game.deal();
    saveGame();
    popCards();
}

function popCards() {
    cancelPendingGameTimeouts();
    if (!game.drawCards()) {
        return handleGameOver();
    }

    mountCurrentRound();
}

function mountCurrentRound() {
    roundResolving = false;
    game.roundPhase = 'idle';

    hideContinueButton();
    resetLog();
    resetCardsAnimations();
    updateDecksLength(game);
    updateImgs(game);
    updateNameAndType(game);
    updateStatsButtons(game, chooseStat);
    updateXpDisplay(game);
    updateTurnMessage(game.yourTurn ? 'human' : 'opponent');
    playEffect('dealCards');
    saveGame();

    if (!game.yourTurn) {
        scheduleGameTimeout(opponentChooseStat, OPPONENT_THINKING_DELAY);
    }
}

function chooseStat(stat) {
    if (!game.yourTurn || roundResolving) return;
    roundResolving = true;
    game.chooseStat(stat);
    saveGame();
    playEffect('choose');

    disableYourButtons();
    revealCard(game, scheduleGameTimeout, () => {
        highlightStats(game);
        resolveRound();
    });
}

function opponentChooseStat() {
    if (game.yourTurn || roundResolving) return;
    roundResolving = true;
    game.chooseStat(game.pickOpponentStat());
    saveGame();
    playEffect('opponentChoose');

    revealCard(game, scheduleGameTimeout, () => {
        highlightStats(game);
        resolveRound();
    });
}

function resolveRound() {
    const round = game.resolveRound();
    lastRound = round;
    const { yourBattle, opponentBattle } = round;

    updateChosenStatValue(round.yourStat, yourBattle.baseValue, yourBattle.value);
    updateChosenStatValue(`opp-${round.opponentStat}`, opponentBattle.baseValue, opponentBattle.value);
    showRoundScore(round);
    updateTurnMessage(ROUND_MESSAGES[round.winner] ?? 'tied');
    applyCardsAnimations(round.winner);
    playEffect(ROUND_EFFECTS[round.winner] ?? 'roundTied');
    showRoundOutcome(round);
}

function showRoundOutcome(round) {
    if (round.knockedOut.length === 2) {
        addLog('As duas cartas saíram do jogo.');
    } else {
        addLog(`${round.knockedOut[0].name} saiu do jogo.`);
    }

    const evolutionAnimating = round.evolution ? showEvolution(round.evolution, round.winner === 'you') : false;

    updateDecksLength(game);
    if (game.isOver) {
        clearSavedGame();
        // Saved now, so leaving before the cutscene doesn't lose the prize.
        openedPages = collection.openPagesFor(game);
        preloadCutscene(pickCast(game, round));
    } else {
        saveGame();
    }

    if (evolutionAnimating) {
        scheduleGameTimeout(() => showContinueButton(game), 2200);
    } else {
        showContinueButton(game);
    }
}

// Shows the XP a winning card gained and, when it evolved, its evolution.
// Returns true while an evolution animation is playing.
function showEvolution({ card, evolvedFrom }, isYourCard) {
    const xpElement = isYourCard ? elements.yourXp : elements.opponentXp;
    if (!evolvedFrom) {
        animateXpGain(xpElement, getXpLabel(card));
        addXpProgressLog(card);
        return false;
    }

    animateXpGain(xpElement, `XP ${EVOLUTION_XP}/${EVOLUTION_XP}`);
    addLog(`${evolvedFrom} evoluiu para ${card.name}!`);
    if (prefersReducedMotion()) {
        refreshDisplayedCard(card, isYourCard, true);
        return false;
    }
    playEvolutionAnimation(card, evolvedFrom, isYourCard, scheduleGameTimeout);
    return true;
}

async function handleGameOver() {
    clearSavedGame();
    updateDecksLength(game);
    const cast = pickCast(game, lastRound);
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
getElement('bestiary-pack').addEventListener('click', () => selectPack(bestiaryPack));
getElement('next-turn').addEventListener('click', () => popCards());
elements.resumeButton.addEventListener('click', resumeSavedGame);

setupDifficultyPicker();
setupBestiary(collection);
updateResumeOption();
setupSound();
playSong('menu');
setupOrientationPrompt();
setupTypeChart();
setupLayout();
