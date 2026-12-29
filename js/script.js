// Runs the game on the page: menu actions, the flow of each duel and the
// saved game. The rules are in GameEngine.js and the drawing in js/ui/.
import { t } from './i18n/language.js';
import { Game, isValidSavedGame } from './GameEngine.js';
import { getOpponentStat, getStatValue, statLabels } from './Stat.js';
import { getTypeName } from './Type.js';
import { SNACK_BONUS } from './Neighbors.js';
import { WIND_BONUS } from './Wind.js';
import { SPARK_BONUS } from './Sparks.js';
import { DUELS_PER_SONG } from './Music.js';
import { DUELS_PER_PLACE, getPlace } from './Places.js';
import { KEEPSAKE_BONUS, getKeepsakeBonus, getKeepsakeHeirs } from './Keepsake.js';
import { Achievements } from './Achievements.js';
import { cardCatalog } from './CardData.js';
import { ClueRecord } from './Clue.js';
import { Collection, PAGES_PER_WIN } from './Collection.js';
import { DailyGame, DailyRecord, getDay } from './Daily.js';
import { Deck } from './Deck.js';
import { getEvent, getEventCards, getEventPack, getNextVisitor } from './Events.js';
import { GIFT_BONUS, getGiftOptions } from './Gifts.js';
import { eventModes } from './Modes.js';
import { Journey, getChosenCards, getChapter, getStop, getStopCard, isLastStop } from './Journey.js';
import { TutorialGame } from './Tutorial.js';
import { LevelTip } from './LevelTip.js';
import { Notices } from './Notices.js';
import { Statistics } from './Statistics.js';
import { Village } from './Village.js';
import * as SavedGameStore from './SavedGameStore.js';
import { getKeys } from './Progress.js';
import { isStorageBlocked, storage } from './storage.js';
import { elements, getElement, hideElements, showElement } from './ui/dom.js';
import { addLog, setNotes, resetLog, showAnnouncedStats, showDuelResult, showSpiedNumber } from './ui/log.js';
import {
    hideContinueButton, showContinueButton, updateTurnMessage, setRivalColor, updateLanterns, updateWind, updateScene, showWindOptions, hideWindOptions, showDuelCard, showHiddenCard, showSpiedCard, showLanternsInPlay, setupLanternPointer,
    clearDuelCards, revealOpponentCard, markDuelWinner, renderHand, isSimpleTable, showHelperButton, updateSparks, showSparkPicker, hideSparkPicker, showArrival, emptyHandPlace,
    createNewLanterns, markNewPowers
} from './ui/table.js';
import {
    getGameMode, setGameMode, setupModePicker, getOpponentDifficulty, setOpponentDifficulty, setupDifficultyPicker,
    DIFFICULTY_KEY, chooseOpponentDifficulty, getDifficultyName,
    setResumeVisible, showGameResult, openPrizeModes, setupMenuViews, showMenuView
} from './ui/menu.js';
import { addToBook, setupBestiary } from './ui/bestiary.js';
import { setupClue, updateClueButton } from './ui/clue.js';
import { setupDaily, showDailyResult, updateDailyButton } from './ui/daily.js';
import { setupEvent, updateEventButton } from './ui/event.js';
import { announceNews, setupNotices, showNewVersion, updateBell } from './ui/notices.js';
import { setupDeck } from './ui/deck.js';
import { chooseNeighbor, setupNeighbors, showNeighborButton } from './ui/neighbor.js';
import { setupJourney, showJourney, updateJourneyButton, updateJourneyRules } from './ui/journey.js';
import { getOpponentName, setOpponentName } from './ui/opponent.js';
import { setupTypeChart } from './ui/typeChart.js';
import { setupTypeTip } from './ui/typeTip.js';
import { playDuelScene, setupDuelScene, stopDuelScene } from './ui/duelScene.js';
import { clearGuideFocus, openGuideDialog, setGuideVisible, setupGuide, showGuide } from './ui/tutorial.js';
import { setupFullscreen } from './ui/fullscreen.js';
import { setupInstall, welcomeToApp } from './ui/install.js';
import { setupUpdates } from './ui/update.js';
import { setupVillage, updateVillage } from './ui/village.js';
import { setupHand } from './ui/hand.js';
import { LANGUAGE_KEY, openLanguageDialog, otherLanguageNames, setupLanguage, translatePage } from './ui/language.js';
import { setupLayout } from './ui/layout.js';
import { preloadCards, setupPreload } from './ui/preload.js';
import { setupSound, playEffect, playSong } from './ui/sound.js';
import { getJourneyCast, pickCast } from './cutscene/cast.js';
import { playCutscene, preloadCutscene } from './ui/cutscene.js';

const OPPONENT_THINKING_DELAY = 900;
const DUEL_EFFECTS = { you: 'roundWon', opponent: 'roundLost' };
const LANTERN_EFFECTS = { you: 'lightLantern', opponent: 'rivalLantern' };
const DUEL_MESSAGES = { you: 'won', opponent: 'lost' };
const SAVED_GAME_KEY = 'bestiario-de-brisalume:partida:v2';
// Games saved under the old rules can't continue under the current ones.
const OLD_SAVED_GAME_KEY = 'bestiario-de-brisalume:partida:v1';
const COLLECTION_KEY = 'bestiario-de-brisalume:colecao:v1';

const DECK_KEY = 'bestiario-de-brisalume:baralho:v1';
const JOURNEY_KEY = 'bestiario-de-brisalume:jornada:v1';
const ACHIEVEMENTS_KEY = 'bestiario-de-brisalume:conquistas:v1';
const NOTICES_KEY = 'bestiario-de-brisalume:avisos:v1';
const STATISTICS_KEY = 'bestiario-de-brisalume:estatisticas:v1';
const LEVEL_TIP_KEY = 'bestiario-de-brisalume:sugestao-nivel:v1';
const TUTORIAL_KEY = 'bestiario-de-brisalume:tutorial:v1';
// The challenge of the day has a saved game of its own, beside the one of the menu.
const DAILY_GAME_KEY = 'bestiario-de-brisalume:desafio-partida:v1';
const DAILY_RECORD_KEY = 'bestiario-de-brisalume:desafio:v1';
const CLUE_KEY = 'bestiario-de-brisalume:pista:v1';
const VILLAGE_KEY = 'bestiario-de-brisalume:vila:v1';

// Checked before anything is saved: who already played isn't invited to the tutorial.
translatePage();
const isFirstVisit = !hasSavedData();
const collection = new Collection(storage, COLLECTION_KEY);
const deck = new Deck(storage, DECK_KEY, collection);
const journey = new Journey(storage, JOURNEY_KEY);
const achievements = new Achievements(storage, ACHIEVEMENTS_KEY, collection, journey);
const notices = new Notices(storage, NOTICES_KEY);
const statistics = new Statistics(storage, STATISTICS_KEY);
const levelTip = new LevelTip(storage, LEVEL_TIP_KEY);
const dailyRecord = new DailyRecord(storage, DAILY_RECORD_KEY);
const clueRecord = new ClueRecord(storage, CLUE_KEY);
const village = new Village(storage, VILLAGE_KEY, isFirstVisit);

let game = null;
// The stop of the journey being played, or null in a game started from the menu.
let stop = null;
// The event of the village the game belongs to, or null.
let event = null;
// Names of the cards in the game that came from your own deck.
let ownCards = [];
let lastDuel = null;
let answering = false;
// Your turn: what choosing a stat does and the notes of the table.
let turn = null;
let helper = null;
let choosingHelper = false;
// The sparks you put in this duel.
let sparks = 0;
// What the last game earned: { pages, seals, modes }.
let bookNews = {};
// The parts of the menu that the last games opened, until the menu shows them.
let openedParts = [];
// Whether this is the first game with Health and Agility.
let hasNewPowers = false;
// In the tutorial, what the guide still has to say before the duel.
let guideSteps = [];
let gameTimeoutGeneration = 0;
const pendingGameTimeouts = new Set();

// The notices, the language, the level and what the menu shows alone aren't progress: they are
// stored even to who never played.
function hasSavedData() {
    return getKeys(storage).some(key => ![NOTICES_KEY, DIFFICULTY_KEY, LANGUAGE_KEY, VILLAGE_KEY].includes(key));
}

const isTutorial = () => game instanceof TutorialGame;
const isDaily = () => game instanceof DailyGame;

function cancelPendingGameTimeouts() {
    gameTimeoutGeneration += 1;
    pendingGameTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
    pendingGameTimeouts.clear();
    stopDuelScene();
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
// The visitors of an event only exist in it, so its games need to know which one it was.
const isValidMenuGame = saved => isValidSavedGame(saved) && (!eventModes.some(({ id }) => id === saved.mode) || !!getEvent(saved.event));

function readSavedGame() {
    return SavedGameStore.read(storage, SAVED_GAME_KEY, isValidMenuGame);
}

function updateResumeOption() {
    setResumeVisible(!!readSavedGame());
}

// The tutorial isn't saved, so it never replaces a game left in the middle.
function saveGame() {
    if (isTutorial()) return;
    if (isDaily()) {
        SavedGameStore.write(storage, DAILY_GAME_KEY, game.toSavedGame());
        return;
    }
    SavedGameStore.write(storage, SAVED_GAME_KEY, { ...game.toSavedGame(), stop: stop?.id ?? null, event: event?.id ?? null, ownCards });
}

function clearSavedGame() {
    SavedGameStore.remove(storage, SAVED_GAME_KEY);
    setResumeVisible(false);
}

function resumeSavedGame() {
    const savedGame = readSavedGame();
    if (!savedGame) {
        updateResumeOption();
        return;
    }

    cancelPendingGameTimeouts();
    // An event left in the middle can be finished after its last day.
    event = getEvent(savedGame.event) ?? null;
    game = Game.fromSavedGame(savedGame, event ? { pack: getEventPack(event) } : {});
    stop = getStop(savedGame.stop);
    ownCards = Array.isArray(savedGame.ownCards) ? savedGame.ownCards.filter(name => cardCatalog.has(name)) : [];
    if (!stop) {
        setOpponentDifficulty(game.difficulty);
        if (!event) setGameMode(game.mode);
    }
    openTable();
    mountDuel();
}

function openTable() {
    hideElements('.menu', '.journey', 'header');
    showElement('table');
    setGuideVisible(isTutorial());
    setOpponentName(stop?.nickname);
    setRivalColor(stop ? cardCatalog.get(stop.rival).type : '');
}

// Game flow
// Before each game you choose who helps you. The tutorial and the challenge of the day,
// which is the same for everyone, have no neighbours, and they only come after your first game.
function prepareGame(journeyStop = null, villageEvent = null) {
    if (village.hasNewPowers) return presentPowers(() => prepareGame(journeyStop, villageEvent));
    if (!village.isOpen('neighbors')) return startGame(journeyStop, villageEvent, null);
    chooseNeighbor(neighbor => startGame(journeyStop, villageEvent, neighbor));
}

// Who is new plays the first games with four powers. The guide presents the other two right
// before the first game that has them. onReady: starts that game.
function presentPowers(onReady) {
    const start = () => {
        village.meetPowers();
        hasNewPowers = true;
        onReady();
    };
    playEffect('newSeal');
    openGuideDialog({
        title: t('A vila acendeu mais dois lampiões!'),
        text: t('Vida é de quem aguenta mais, e Agilidade, de quem é mais rápido. Vida enfrenta Vida, e Agilidade enfrenta Agilidade. Agora vence quem acender 4 dos 6!'),
        picture: createNewLanterns(),
        actions: [{ label: t('Vamos lá!'), onClick: start }],
        dismiss: start
    });
}

// journeyStop: where the game is played, in the journey. villageEvent: the event it is
// part of. A game from the menu has neither. neighbor: the id of who helps you, or null.
function startGame(journeyStop, villageEvent, neighbor) {
    stop = journeyStop;
    event = villageEvent;
    clearSavedGame();
    cancelPendingGameTimeouts();
    playEffect('openPack');
    const difficulty = getOpponentDifficulty();
    game = new Game({ neighbor, basic: !village.isOpen('powers'), ...(stop ?? (event ? { pack: getEventPack(event), mode: event.mode, difficulty } : { mode: getGameMode(), difficulty })) });
    openTable();
    const chosen = stop ? getChosenCards(stop, deck.cardsToDeal)
        : event ? getEventCards(event, collection, deck.cardsToDeal)
        : { you: deck.cardsToDeal };
    game.deal(chosen);
    // A visitor takes the place of the last card of a full deck.
    const dealt = [...game.decks.you, ...game.hands.you];
    ownCards = deck.cardsToDeal.filter(card => dealt.includes(card)).map(card => card.name);
    mountDuel();
}

// Challenge of the day
const readDailyGame = day => SavedGameStore.read(storage, DAILY_GAME_KEY, saved => DailyGame.isValidSave(saved, day));

// Starts the challenge or continues the one left in the middle today. Your own
// deck stays out, since the cards are the same for everyone.
function playDaily() {
    if (village.hasNewPowers) return presentPowers(playDaily);
    const day = getDay();
    const savedGame = readDailyGame(day);
    cancelPendingGameTimeouts();
    stop = null;
    event = null;
    ownCards = [];
    if (savedGame) {
        game = DailyGame.fromSavedGame(savedGame, { day });
    } else {
        playEffect('openPack');
        game = new DailyGame({ day });
        game.deal();
    }
    openTable();
    mountDuel();
}

// Clue of the week: the page of who wrote the note and, with it, maybe a seal of the collection.
function rewardClue({ name }) {
    const pages = collection.openPage(name) ? [name] : [];
    const seals = achievements.award();
    keepNews({ pages, seals });
    addToBook(bookNews);
    announceNews(bookNews);
    if (!pages.length && !seals.length) playEffect('newSeal');
    bookNews = {};
}

// Tutorial
const isValidTutorial = saved => saved?.version === 1 && typeof saved.done === 'boolean';

const isTutorialDone = () => !!SavedGameStore.read(storage, TUTORIAL_KEY, isValidTutorial)?.done;

function saveTutorial(done) {
    SavedGameStore.write(storage, TUTORIAL_KEY, { version: 1, done: done || isTutorialDone() });
}

function startTutorial() {
    saveTutorial(false);
    cancelPendingGameTimeouts();
    playEffect('openPack');
    stop = null;
    event = null;
    ownCards = [];
    game = new TutorialGame();
    game.deal();
    openTable();
    mountDuel();
}

function leaveTutorial() {
    cancelPendingGameTimeouts();
    hideElements('.table');
    showElement('header');
    playSong('menu');
    openMenu();
    getElement('open-help').focus({ preventScroll: true });
}

// What the guide says before the duel, one step at a time.
function showGuideStep() {
    const step = guideSteps.shift();
    if (!step) {
        hideContinueButton();
        startAttack();
        return;
    }
    updateTurnMessage('lesson');
    renderHand(game);
    showGuide(step.text, step.focus);
    showContinueButton(t('Entendi'));
}

// Returns whether the guide stopped a choice that would spoil the lesson.
function isStoppedByGuide(card, stat) {
    const correction = isTutorial() && game.getCorrection(card, stat);
    if (!correction) return false;
    playEffect('sealedPage');
    showGuide(correction, game.prompt.focus);
    return true;
}

function inviteToTutorial() {
    openGuideDialog({
        title: t('Primeira vez em Brisalume?'),
        text: t('Eu sou a Gosma Enxerida e adoro espiar as cartas dos outros. Quer aprender jogando? A partida guiada é curta, e dá para repetir quando quiser.'),
        actions: [
            { label: t('Jogar a partida guiada'), onClick: startTutorial },
            { label: t('Já sei jogar'), onClick: () => saveTutorial(false) },
            // Nothing was saved yet, so the invitation comes again, in the language chosen.
            { label: otherLanguageNames, onClick: () => openLanguageDialog(inviteToTutorial) }
        ],
        dismiss: () => saveTutorial(false)
    });
}

function endTutorial(pages) {
    const repeat = { label: t('Repetir a partida guiada'), onClick: startTutorial };
    const toMenu = { label: t('Ir para o menu'), onClick: () => {} };
    openGuideDialog({
        title: t('Você aprendeu a jogar!'),
        text: [
            t('Agora a vila é toda sua.'),
            ...(village.isOpen('powers') ? [t('Nas outras partidas há mais dois poderes, Vida e Agilidade, e vence quem acender 4 lampiões.')] : []),
            ...(pages.length ? [t('A vitória abriu as primeiras páginas do seu Bestiário.')] : []),
            village.isComplete ? t('Na Jornada, os rivais esperam por você. No menu, há outros modos, o baralho e as conquistas.')
                : t('Na Jornada, os rivais esperam por você. A cada partida, a vila mostra uma coisa nova!')
        ].join(' '),
        actions: [{ label: t('Ir para a Jornada'), onClick: openJourney }, repeat, toMenu]
    });
}

// Who is winning in a level is invited to the next one.
function suggestLevel() {
    const suggestion = levelTip.suggest(notices.games, game.difficulty);
    if (!suggestion) return;
    const { next, streak } = suggestion;
    const [name, nextName] = [game.difficulty, next].map(getDifficultyName);
    openGuideDialog({
        title: t('Você está mandando bem!'),
        text: t('Já são {streak} vitórias seguidas no {name}. Quer tentar o {nextName}? Lá, cada vitória abre {pages} páginas do Bestiário.', { streak, name, nextName, pages: PAGES_PER_WIN[next] }),
        actions: [
            { label: t('Mudar para o {nextName}', { nextName }), onClick: () => chooseOpponentDifficulty(next) },
            { label: t('Continuar no {name}', { name }), onClick: () => {} }
        ]
    });
}

// Shows the start of a duel, or the middle of it in a saved game.
function mountDuel() {
    cancelPendingGameTimeouts();
    preloadCards(game);
    answering = false;
    hideContinueButton();
    hideWindOptions();
    hideTurnButtons();
    elements.table.dataset.mode = game.mode;
    resetLog();
    clearDuelCards();
    updateLanterns(game);
    markNewPowers(hasNewPowers && !game.basic && !game.duels);
    updateSparks(game);
    updateWind(game);
    updateScene(game, event);
    playSong(event?.id ?? game.place ?? (game.song ? 'band' : 'match'));
    playEffect('dealCards');
    saveGame();
    if (awaitYourChoice()) return;
    guideSteps = isTutorial() ? [...game.steps] : [];
    if (guideSteps.length) showGuideStep();
    else startAttack(...settleOpponentChoices());
}

// What you choose between two duels: the wind and the keepsake, after losing, and the
// gift for the opponent, when the mode has them. Returns whether there is something to choose.
function awaitYourChoice() {
    if (game.windTurner === 'you') awaitWindChoice();
    else if (game.pendingKeepsake?.player === 'you') awaitHeirChoice();
    else if (game.giftTime) awaitGiftChoice();
    else return false;
    return true;
}

// What the opponent does after losing a duel, when the mode lets it choose
// something. Returns the notes about it.
function settleOpponentChoices() {
    const notes = [];
    if (game.windTurner) notes.push(turnOpponentWind());
    if (game.pendingKeepsake) {
        const { stat } = game.pendingKeepsake;
        giveKeepsake(game.pickOpponentHeir());
        notes.push(t('O {opponent} guardou uma lembrança de {stat}.', { opponent: getOpponentName(), stat: statLabels[stat] }));
    }
    if (!notes.length && game.wind) notes.push(t('Vento em {type}: esse elemento ganha +{bonus}.', { type: getTypeName(game.wind), bonus: WIND_BONUS }));
    if (game.duelsInPlace === DUELS_PER_PLACE && game.place) notes.push(t('Agora: {place}.', { place: getPlace(game.place).name }));
    if (game.duelsToCostumes === 0) notes.push(t('Fantasias trocadas: neste duelo, cada criatura usa o elemento da outra.'));
    if (game.song && game.duelsInSong === DUELS_PER_SONG) notes.push(t('A banda toca {stat}: quem vencer com esse poder não perde mais o lampião.', { stat: statLabels[game.song] }));
    return notes;
}

// The loser of the last duel chooses where the wind goes before the next one.
function awaitWindChoice() {
    updateTurnMessage('wind');
    addLog(t('Você perdeu, então escolha o vento. O elemento dele ganha +{bonus}.', { bonus: WIND_BONUS }));
    renderHand(game);
    showWindOptions(game.wind, element => {
        turnWind(element);
        hideWindOptions();
        resetLog();
        if (!awaitYourChoice()) startAttack();
    });
}

// Your creature that lost leaves a keepsake to one of the hand.
function awaitHeirChoice() {
    const { card, stat } = game.pendingKeepsake;
    updateTurnMessage('keepsake');
    addLog(t('Lembrança de {creature}: +{bonus} em {stat}. Quem fica com ela?', { creature: card.label, bonus: KEEPSAKE_BONUS, stat: statLabels[stat] }));
    renderHand(game, {
        picks: getKeepsakeHeirs(game.hands.you, game.keepsakes),
        pickLabel: t('Escolher'),
        onPick: heir => {
            giveKeepsake(heir);
            resetLog();
            startAttack();
        }
    });
}

// Both players give a creature at the same time, so you choose without seeing yours.
function awaitGiftChoice() {
    updateTurnMessage('gift');
    addLog(t('Troca de presentes! Quem você dá ao {opponent}? Lá, essa criatura ganha +{bonus}.', { opponent: getOpponentName(), bonus: GIFT_BONUS }));
    renderHand(game, {
        picks: getGiftOptions(game.hands.you, game.gifts),
        pickLabel: t('Dar'),
        onPick: given => {
            const received = game.pickOpponentGift();
            game.swapGifts({ you: given, opponent: received });
            playEffect('swapGifts');
            saveGame();
            resetLog();
            startAttack(t('Você ganhou {creature}, com +{bonus}.', { creature: received.label, bonus: GIFT_BONUS }));
            showArrival(received);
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
    const names = { opponent: getOpponentName(), type: getTypeName(game.wind) };
    return game.wind === previous ? t('O {opponent} deixou o vento em {type}.', names) : t('O {opponent} girou o vento para {type}.', names);
}

function turnWind(element) {
    game.turnWind(element);
    playEffect('turnWind');
    updateWind(game);
    saveGame();
}

// Your turn to choose a stat and, in the helpers mode, who helps. In the
// sparks mode, also how many to spend.
function openTurn(onChoose, ...notes) {
    turn = { onChoose, notes, state: elements.turnMessage.dataset.state };
    helper = null;
    choosingHelper = false;
    sparks = 0;
    renderTurn();
    if (isTutorial()) showGuide(game.prompt.text, game.prompt.focus);
}

function renderTurn() {
    updateTurnMessage(choosingHelper ? 'helper' : turn.state);
    if (choosingHelper) {
        setNotes(t('A ajudante dá metade do número dela e sai do jogo junto.'));
        renderHand(game, { picks: game.hands.you, pickLabel: t('Chamar'), onPick: chooseHelper });
        showHelperButton(t('Voltar'), () => chooseHelper(null));
        showNeighborButton(null);
        return;
    }
    const neighborNote = getNeighborNote();
    // The phones have no room for everything beside what the neighbour did.
    if (neighborNote) setNotes(game.attack ? getAnswerNote() : turn.notes[0], neighborNote);
    else setNotes(...turn.notes);
    showNeighborButton(game.canAskNeighbor ? game.neighbor : null, askNeighbor);
    renderHand(game, { onChoose: turn.onChoose, helper, sparks, showBest: pointsAtBest() });
    renderSparks();
    if (helper) showHelperButton(t('Dispensar ajudante'), () => chooseHelper(null));
    else if (game.canCallHelper('you')) showHelperButton(t('Chamar ajudante ({calls})', { calls: game.calls.you }), openHelperChoice);
    else showHelperButton(null);
}

// What you have left changes as you choose. An attack already shows what the opponent spent.
function renderSparks() {
    updateSparks(game, { you: sparks, opponent: game.attack?.sparks });
    if (!game.sparks.you) return;
    showSparkPicker(sparks, game.sparks.you, amount => {
        playEffect(amount > sparks ? 'spendSpark' : 'select');
        sparks = amount;
        renderTurn();
    });
}

// In the tutorial, the guide is who points at the numbers.
const pointsAtBest = () => isSimpleTable(game) && !isTutorial();

const getAnswerNote = () => isSimpleTable(game) ? t('Quem responde com {stat}?', { stat: statLabels[getOpponentStat(game.attack.stat)] })
    : t('Escolha quem responde com {stat}.', { stat: statLabels[getOpponentStat(game.attack.stat)] });

// What the neighbour did for this duel, while you still choose.
function getNeighborNote() {
    if (game.isNeighborHelping('snack')) return t('Lanche da Dona Quitute: +{bonus} neste duelo.', { bonus: SNACK_BONUS });
    if (game.isNeighborHelping('mail')) return t('Seu Carimbo entregou cartas novas.');
    if (game.isNeighborHelping('umbrella')) return t('Vovô Toró protege os lampiões neste duelo.');
    if (!game.isNeighborHelping('spyglass')) return null;
    const { card, stat } = game.attack;
    return t('Tia Luneta espiou: {creature}, com {value} de {stat}.', { creature: card.label, value: getStatValue(card, stat), stat: statLabels[stat] });
}

function askNeighbor() {
    // The mail may take the creature that was going to help.
    helper = null;
    game.askNeighbor();
    playEffect('askNeighbor');
    saveGame();
    showWhatWasSpied();
    renderTurn();
}

function showWhatWasSpied() {
    if (!game.isNeighborHelping('spyglass')) return;
    const { card, stat, helper: rivalHelper, sparks: rivalSparks } = game.attack;
    showSpiedCard(card, rivalHelper, rivalSparks);
    showSpiedNumber(stat, getStatValue(card, stat));
}

function hideTurnButtons() {
    showHelperButton(null);
    showNeighborButton(null);
    hideSparkPicker();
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

// notes: what happened between the last duel and this one.
function startAttack(...notes) {
    if (game.attacker === 'you') {
        if (game.attack) return awaitOpponentAnswer();
        updateTurnMessage('attack');
        if (!game.duels && hasNewPowers && !game.basic) notes.push(t('Vida e Agilidade são novas: experimente!'));
        if (!game.duels && game.sparks.you) notes.push(t('Cada faísca que você gastar dá +{bonus}.', { bonus: SPARK_BONUS }));
        openTurn(attack, pointsAtBest() ? t('Toque em um número dourado para acender o lampião dele.') : t('Toque em um número alto para acender o lampião dele.'), ...notes);
    } else {
        if (game.attack) return showOpponentAttack();
        updateTurnMessage('opponent');
        setNotes(...notes);
        renderHand(game);
        scheduleGameTimeout(opponentAttack, OPPONENT_THINKING_DELAY);
    }
}

function attack(card, stat) {
    if (game.attack || isStoppedByGuide(card, stat)) return;
    clearGuideFocus();
    game.declareAttack(card, stat, helper, sparks);
    saveGame();
    playEffect('choose');
    awaitOpponentAnswer();
}

function awaitOpponentAnswer() {
    const { card, stat, helper: yourHelper, sparks: spent } = game.attack;
    resetLog();
    hideTurnButtons();
    updateSparks(game, { you: spent });
    renderHand(game);
    [card, yourHelper].filter(Boolean).forEach(emptyHandPlace);
    showDuelCard('you', card, yourHelper, spent);
    const usedStats = { you: stat, opponent: getOpponentStat(stat) };
    showAnnouncedStats(usedStats);
    showLanternsInPlay(usedStats);
    updateTurnMessage('opponent');
    scheduleGameTimeout(() => {
        const answer = game.pickOpponentAnswer();
        playEffect('opponentChoose');
        showHiddenCard('opponent', answer.card, answer.helper, answer.sparks);
        updateSparks(game, { you: spent, opponent: answer.sparks });
        settleDuel(answer.card, answer.helper, answer.sparks);
    }, OPPONENT_THINKING_DELAY);
}

function opponentAttack() {
    const choice = game.pickOpponentAttack();
    game.declareAttack(choice.card, choice.stat, choice.helper, choice.sparks);
    saveGame();
    playEffect('opponentChoose');
    showOpponentAttack();
}

function showOpponentAttack() {
    const { card, stat, helper: rivalHelper, sparks: rivalSparks } = game.attack;
    const answerStat = getOpponentStat(stat);
    const bonus = game.getShownBonus(card, stat, rivalHelper, rivalSparks);
    const keepsake = getKeepsakeBonus(card, stat, game.keepsakes) ? t('uma lembrança') : null;
    const source = [rivalHelper?.label, keepsake, rivalSparks ? t('faíscas') : null].filter(Boolean).join(` ${t('e')} `);
    resetLog();
    showHiddenCard('opponent', card, rivalHelper, rivalSparks);
    const usedStats = { you: answerStat, opponent: stat };
    showAnnouncedStats(usedStats);
    showLanternsInPlay(usedStats);
    showWhatWasSpied();
    updateTurnMessage('answer');
    // The number beside the card already says what the opponent chose.
    if (isSimpleTable(game) && !bonus) return openTurn(answer, getAnswerNote());
    openTurn(answer, `${t('O {opponent} atacou com {stat}{extra}.', {
        opponent: getOpponentName(), stat: statLabels[stat], extra: bonus ? ` ${t('(+{bonus} de {source})', { bonus, source })}` : ''
    })} ${getAnswerNote()}`);
}

function answer(card) {
    if (answering || isStoppedByGuide(card, getOpponentStat(game.attack.stat))) return;
    clearGuideFocus();
    answering = true;
    playEffect('choose');
    hideTurnButtons();
    [card, helper].filter(Boolean).forEach(emptyHandPlace);
    showDuelCard('you', card, helper, sparks);
    settleDuel(card, helper, sparks);
}

// Turns the opponent's card over and shows who won. The rules are applied only
// then, so a game left in the middle is resumed with the answer still open.
function settleDuel(answerCard, answerHelper, answerSparks) {
    const opponent = game.attacker === 'opponent' ? game.attack : { card: answerCard, helper: answerHelper, sparks: answerSparks };
    revealOpponentCard(opponent.card, opponent.helper, opponent.sparks, scheduleGameTimeout, () => {
        lastDuel = game.answerAttack(answerCard, answerHelper, answerSparks);
        const { winner, lantern, second, fireworks } = lastDuel;
        const lit = [lantern, second?.lantern].filter(Boolean);
        // Before the scene, so leaving in the middle of it loses nothing.
        recordDuel();
        playDuelScene(lastDuel, scheduleGameTimeout, {
            onResult: () => {
                showDuelResult(lastDuel, game);
                markDuelWinner(winner);
                updateWind(game);
                updateTurnMessage(DUEL_MESSAGES[winner] ?? 'tied');
                playEffect(DUEL_EFFECTS[winner] ?? 'roundTied');
                if (winner && fireworks) playEffect('firework');
            },
            onLanterns: () => {
                updateLanterns(game, lit);
                if (lit.length) playEffect(LANTERN_EFFECTS[winner]);
                if (lastDuel.secured) playEffect('keepLantern');
            },
            onEnd: () => {
                if (isTutorial()) showGuide(game.getComment(lastDuel));
                showContinueButton(game.isOver ? t('Ver o final') : t('Continuar'));
            }
        });
    });
}

// Goes to the notices now, so leaving before the end doesn't lose it, but is announced
// only when the game closes.
function keepNews({ pages = [], seals = [], modes = [] }) {
    bookNews = { pages, seals, modes };
    notices.add('pages', pages);
    notices.add('seals', seals.map(({ id }) => id));
    notices.add('modes', modes);
    notices.inviteToComment();
}

// Saves the duel and, after the last one, what the game earned.
function recordDuel() {
    if (game.isOver) openedParts.push(...village.addGame());
    hasNewPowers = false;
    if (game.isOver && isTutorial()) {
        // Only the first win gives pages, so repeating isn't a way to collect them.
        const isFirstWin = game.outcome === 'win' && !isTutorialDone();
        keepNews({ pages: isFirstWin ? collection.openPagesFor(game) : [] });
        if (isFirstWin) saveTutorial(true);
        preloadCutscene(getCast());
    } else if (game.isOver && isDaily()) {
        SavedGameStore.remove(storage, DAILY_GAME_KEY);
        // Finished in another tab before, it gives nothing here.
        if (dailyRecord.finish(game)) {
            notices.addGame(game);
            statistics.addGame(game);
            keepNews({ pages: collection.openPagesFor(game), seals: achievements.award({ game }) });
        }
        preloadCutscene(getCast());
    } else if (game.isOver) {
        clearSavedGame();
        // Saved now, so leaving before the cutscene doesn't lose the prize.
        const pages = collection.openPagesFor(game, stop?.rival, event && getNextVisitor(event, collection));
        const oldPrizes = journey.prizes;
        if (stop && game.outcome === 'win') journey.win(stop.id);
        notices.addGame(game, { stop: stop?.id, event: event?.id });
        statistics.addGame(game);
        keepNews({
            pages, seals: achievements.award({ game, stop, ownCards }),
            modes: journey.prizes.filter(id => !oldPrizes.includes(id))
        });
        preloadCutscene(getCast());
    } else {
        saveGame();
    }
}

// The last win of each chapter of the journey has a cutscene of its own.
function getCast() {
    if (!stop || !isLastStop(stop) || game.outcome !== 'win') return pickCast(game, lastDuel);
    const { stops, scene } = getChapter(stop);
    return getJourneyCast(stops.map(getStopCard), scene);
}

function continueGame() {
    if (elements.turnMessage.dataset.state === 'lesson') showGuideStep();
    else if (game.isOver) handleGameOver();
    else mountDuel();
}

async function handleGameOver() {
    cancelPendingGameTimeouts();
    const cast = getCast();
    if (cast) await playCutscene(cast);
    hideElements('.table');
    showElement('header');
    playSong('menu');
    if (game.outcome === 'draw') playEffect('gameTied');
    openPrizeModes(journey.prizes);
    if (stop) {
        showElement('journey');
        showJourney(stop, game.outcome);
    } else {
        openMenu();
        showGameResult(game.outcome);
        if (isTutorial()) endTutorial(bookNews.pages);
        else if (isDaily()) showDailyResult(dailyRecord.getResult(game.day));
        else if (game.outcome === 'win') suggestLevel();
    }
    addToBook(bookNews);
    announceNews(bookNews);
    bookNews = {};
}

function openMenu() {
    hideElements('.journey');
    showElement('menu');
    showMenuView();
    showGameResult();
    updateVillage(village, openedParts);
    openedParts = [];
    updateJourneyButton();
    updateDailyButton();
    updateClueButton();
    updateEventButton();
}

function openJourney() {
    hideElements('.menu');
    showElement('journey');
    showJourney();
}

// Start-up
['bestiary-pack', 'setup-play'].forEach(id => getElement(id).addEventListener('click', () => prepareGame()));
getElement('next-turn').addEventListener('click', continueGame);
elements.resumeButton.addEventListener('click', resumeSavedGame);

SavedGameStore.remove(storage, OLD_SAVED_GAME_KEY);
setupMenuViews();
setupLanguage();
// Says that the progress lasts only while the page is open.
getElement('storage-notice').hidden = !isStorageBlocked;
setupModePicker(journey.prizes);
setupDifficultyPicker(isFirstVisit);
setupBestiary(collection, achievements, statistics, clueRecord);
// What was done before the achievements existed counts too.
keepNews({ seals: achievements.award() });
addToBook(bookNews);
setupNotices(notices, statistics);
announceNews(bookNews);
bookNews = {};
setupDeck(deck, updateJourneyRules);
setupJourney(journey, deck, { onPlay: prepareGame, onLeave: openMenu });
getElement('open-journey').addEventListener('click', openJourney);
setupDaily(dailyRecord, { hasGame: day => !!readDailyGame(day), onPlay: playDaily });
setupClue(clueRecord, rewardClue);
setupEvent(collection, {
    onPlay: villageEvent => prepareGame(null, villageEvent),
    onShown: villageEvent => { if (village.isOpen('event') && notices.addEvent(villageEvent)) updateBell(); }
});
setupNeighbors();
setupVillage(village);
setupGuide({ onStart: startTutorial, onLeave: leaveTutorial });
updateResumeOption();
setupSound();
setupFullscreen();
playSong('menu');
setupTypeChart();
setupTypeTip();
setupDuelScene();
setupLanternPointer();
setupLayout();
setupHand();
setupInstall(hasSavedData);
setupUpdates(showNewVersion);
setupPreload();
if (isFirstVisit && !welcomeToApp(inviteToTutorial)) inviteToTutorial();
