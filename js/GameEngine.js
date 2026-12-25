// The rules of a game, with no DOM: dealing, duels, lanterns and saved games.
// The page (script.js), the tests and the balance simulator all play through
// this class, so they always follow the same rules.
import { bestiaryPack, cardCatalog } from './CardData.js';
import { basicStats, stats, calculateDefenseBonuses, calculateBattleValue, getOpponentStat } from './Stat.js';
import { opponentDifficulties, DEFAULT_OPPONENT_DIFFICULTY, chooseAttack, chooseAnswer, chooseWind, chooseKeepsakeHeir, chooseGift } from './OpponentAI.js';
import { DEFAULT_GAME_MODE, hasRule, isGameMode } from './Modes.js';
import { getNextWind, getWindBonus, getWindOptions } from './Wind.js';
import { DUELS_PER_PLACE, completeRoute, getPlaceBonus, isValidRoute, places } from './Places.js';
import { DUELS_PER_SONG, areValidSongs } from './Music.js';
import { getKeepsakeBonus, getKeepsakeHeirs } from './Keepsake.js';
import { HELPER_CALLS, canCallHelper, getHelperBonus } from './Helper.js';
import { SPARKS, getSparkBonus } from './Sparks.js';
import { DUELS_PER_SWAP, getGiftBonus, getGiftOptions } from './Gifts.js';
import { getCountdown, getPairedStat } from './Countdown.js';
import { getDuelsToCostumes } from './Costumes.js';
import { SNACK_BONUS, getNeighbor } from './Neighbors.js';
import { elementCircle } from './Type.js';

// Lanterns that win the game, out of one for each stat.
export const LANTERN_GOAL = 4;
// The same in a basic game, which has only four stats.
export const BASIC_LANTERN_GOAL = 3;
// Cards each player gets, and how many of them are in the hand at a time.
export const DECK_SIZE = 12;
export const HAND_SIZE = 3;
export const players = ['you', 'opponent'];

export const getRival = player => player === 'you' ? 'opponent' : 'you';

// The stats a game is played with. Games saved before there were basic ones don't say it.
const getPowers = ({ basic = false }) => basic ? basicStats : stats;
const getGoal = ({ basic = false }) => basic ? BASIC_LANTERN_GOAL : LANTERN_GOAL;

const SAVE_VERSION = 2;
const isCount = value => Number.isInteger(value) && value >= 0;

const noCalls = { you: 0, opponent: 0 };
const noSparks = { you: 0, opponent: 0 };

// What each mode saves. Games saved before a mode existed don't have its fields.
function isValidWind({ mode, wind = null, windTurner = null }) {
    if (!hasRule(mode, 'wind')) return wind === null && windTurner === null;
    return elementCircle.includes(wind) && (windTurner === null || players.includes(windTurner));
}

const isValidPlaces = ({ mode, route = null }) => hasRule(mode, 'places') ? isValidRoute(route) : route === null;

function isValidMusic({ mode, songs = null, lanterns, basic }) {
    const powers = getPowers({ basic });
    const isSafe = stat => lanterns?.[stat]?.safe !== undefined;
    return hasRule(mode, 'music') ? areValidSongs(songs, powers) && powers.every(stat => !isSafe(stat) || lanterns[stat].safe === true)
        : songs === null && !powers.some(isSafe);
}

function areValidKeepsakes({ mode, keepsakes = {}, pendingKeepsake = null, hands, decks, played, neighbor, neighborDuel = null, basic }) {
    const powers = getPowers({ basic });
    const entries = Object.entries(keepsakes ?? {});
    if (!hasRule(mode, 'keepsake')) return !entries.length && pendingKeepsake === null;
    // The mail can take a creature with its keepsake back to your deck.
    const held = [...players.flatMap(player => hands[player]), ...(neighbor === 'mail' && neighborDuel !== null ? decks.you : [])];
    return entries.every(([name, stat]) => held.includes(name) && powers.includes(stat)) &&
        (pendingKeepsake === null || (players.includes(pendingKeepsake.player) && powers.includes(pendingKeepsake.stat) &&
            played.includes(pendingKeepsake.card) && hands[pendingKeepsake.player].some(name => !keepsakes[name])));
}

function areValidHelpers({ mode, calls = noCalls, attack, attacker, hands }) {
    if (!players.every(player => isCount(calls?.[player]) && calls[player] <= (hasRule(mode, 'helpers') ? HELPER_CALLS : 0))) return false;
    const helper = attack?.helper ?? null;
    return helper === null || (calls[attacker] > 0 && helper !== attack.card && hands[attacker].includes(helper));
}

function areValidSparks({ mode, sparks = noSparks, attack, attacker }) {
    if (!players.every(player => isCount(sparks?.[player]) && sparks[player] <= (hasRule(mode, 'sparks') ? SPARKS : 0))) return false;
    const spent = attack?.sparks ?? 0;
    return isCount(spent) && spent <= sparks[attacker];
}

function areValidGifts({ mode, gifts = [], giftTime = false, attack, hands }) {
    if (!Array.isArray(gifts) || typeof giftTime !== 'boolean') return false;
    if (!hasRule(mode, 'gifts')) return !gifts.length && !giftTime;
    return gifts.every(name => cardCatalog.has(name)) && new Set(gifts).size === gifts.length &&
        (!giftTime || (!attack && players.every(player => hands[player].some(name => !gifts.includes(name)))));
}

// neighborDuel: how many duels came before the one with the help, or null before it.
function isValidNeighbor({ neighbor = null, neighborDuel = null, duels }) {
    if (neighbor === null) return neighborDuel === null;
    return !!getNeighbor(neighbor) && (neighborDuel === null || (isCount(neighborDuel) && neighborDuel <= duels));
}

// Helpers each player already called.
const countHelpers = ({ mode, calls }, player) => hasRule(mode, 'helpers') ? HELPER_CALLS - calls[player] : 0;

// What can add to a creature's value in a duel.
const boosts = ['wind', 'place', 'gift', 'keepsake', 'helper', 'sparks', 'snack'];

// Games saved before the history existed don't have it and can still be played.
function isValidHistory({ history = null, duels, basic }) {
    const powers = getPowers({ basic });
    return history === null || (Array.isArray(history) && history.length === duels && history.every(duel =>
        (duel?.winner === null || players.includes(duel?.winner)) && (duel.lantern === null || powers.includes(duel.lantern)) &&
        (!duel.second || (duel.winner !== null && powers.includes(duel.second.lantern) && typeof duel.second.stolen === 'boolean')) &&
        typeof duel.stolen === 'boolean' && Array.isArray(duel.boosts) && duel.boosts.every(boost => boosts.includes(boost)) &&
        // Older saves don't say which creatures fought.
        (duel.creatures === undefined || (Array.isArray(duel.creatures) && duel.creatures.every(name => cardCatalog.has(name))))));
}

export function isValidSavedGame(saved) {
    if (saved?.version !== SAVE_VERSION || !players.includes(saved.attacker) ||
        !opponentDifficulties.includes(saved.difficulty) || !isCount(saved.duels) ) return false;
    if (saved.mode !== undefined && !isGameMode(saved.mode)) return false;
    if (saved.basic !== undefined && typeof saved.basic !== 'boolean') return false;
    const powers = getPowers(saved);

    const lists = [saved.played, ...players.flatMap(player => [saved.decks?.[player], saved.hands?.[player]])];
    if (!lists.every(Array.isArray)) return false;
    const names = lists.flat();
    if (!names.every(name => cardCatalog.has(name)) || new Set(names).size !== names.length) return false;
    if (!isValidWind(saved) || !isValidPlaces(saved) || !isValidMusic(saved) || !areValidKeepsakes(saved) || !areValidHelpers(saved) ||
        !areValidSparks(saved) || !areValidGifts(saved) || !isValidNeighbor(saved) || !isValidHistory(saved)) return false;
    const [yourHelpers, opponentHelpers] = players.map(player => countHelpers(saved, player));
    if (saved.played.length !== saved.duels * 2 + yourHelpers + opponentHelpers) return false;

    const { you, opponent } = saved.hands;
    if (![you, opponent].every(hand => hand.length && hand.length <= HAND_SIZE)) return false;
    if (you.length + saved.decks.you.length + yourHelpers !== opponent.length + saved.decks.opponent.length + opponentHelpers) return false;

    const isValidLantern = lantern => lantern === null || (players.includes(lantern?.owner) &&
        saved.played.includes(lantern.card) && isCount(lantern.duel) && lantern.duel <= saved.duels);
    if (!saved.lanterns || !powers.every(stat => isValidLantern(saved.lanterns[stat]))) return false;
    if (players.some(player => powers.filter(stat => saved.lanterns[stat]?.owner === player).length >= getGoal(saved))) return false;

    // The loser's choice comes before the next attack.
    if ((saved.windTurner || saved.pendingKeepsake) && saved.attack) return false;
    return saved.attack === null ||
        (powers.includes(saved.attack?.stat) && saved.hands[saved.attacker].includes(saved.attack.card));
}

export class Game {
    // pack: the cards to deal from. mode: one of the ids in Modes.js. route: in a mode
    // with places, the ids of the first ones, or null to draw them all. neighbor: the id
    // of who helps you once (Neighbors.js), or null. basic: only four stats, and one lantern
    // less to win.
    constructor({ pack = bestiaryPack, mode = DEFAULT_GAME_MODE, route = null, neighbor = null, basic = false, difficulty = DEFAULT_OPPONENT_DIFFICULTY, random = Math.random } = {}) {
        this.pack = pack;
        this.mode = mode;
        this.basic = basic;
        this.difficulty = difficulty;
        this.random = random;
        this.decks = { you: [], opponent: [] };
        this.hands = { you: [], opponent: [] };
        // For each stat, null or { owner, card, duel }: who lit it, with which
        // creature and in which duel. safe: true once the music keeps it with its owner.
        this.lanterns = Object.fromEntries(this.powers.map(stat => [stat, null]));
        // Cards that already fought. Both players saw them.
        this.played = [];
        this.duels = 0;
        // Each duel's { winner, lantern, stolen, second, boosts, creatures }, as answerAttack returns
        // them, for the achievements and the statistics. null in a game saved before there was a history.
        this.history = [];
        this.attacker = 'you';
        // The face-down card, the announced stat, the helper or null and the sparks
        // spent, while the answer is awaited.
        this.attack = null;
        // In the wind mode, the element it blows for and, after a duel, the player
        // who still has to choose where it goes.
        this.wind = null;
        this.windTurner = null;
        // In the places mode, the ids of the places in the order the game visits them.
        this.route = null;
        this.firstPlaces = route;
        // In the modes with music, the stats in the order the band plays for them.
        this.songs = null;
        // In the keepsake mode, the stat of each creature's keepsake by name and,
        // after a duel, the { player, stat, card } of the one still to be given.
        this.keepsakes = {};
        this.pendingKeepsake = null;
        // In the gifts mode, the names of the creatures already given and whether both
        // players still have to give one before the next duel.
        this.gifts = [];
        this.giftTime = false;
        // In the helpers mode, how many each player can still call.
        const calls = hasRule(mode, 'helpers') ? HELPER_CALLS : 0;
        this.calls = { you: calls, opponent: calls };
        // In the sparks mode, how many each player still has.
        const sparks = hasRule(mode, 'sparks') ? SPARKS : 0;
        this.sparks = { you: sparks, opponent: sparks };
        this.neighbor = neighbor;
        // How many duels came before the one the neighbour helped in, or null before that.
        this.neighborDuel = null;
        this.defenseBonuses = calculateDefenseBonuses(this.pack);
    }

    // A game from a saved game, or null when the save is not valid.
    static fromSavedGame(saved, options = {}) {
        if (!isValidSavedGame(saved)) return null;
        const getCard = name => cardCatalog.get(name);
        const getCards = names => names.map(getCard);
        const game = new this({ ...options, mode: saved.mode, difficulty: saved.difficulty, neighbor: saved.neighbor ?? null, basic: saved.basic ?? false });
        players.forEach(player => {
            game.decks[player] = getCards(saved.decks[player]);
            game.hands[player] = getCards(saved.hands[player]);
        });
        game.powers.forEach(stat => {
            const lantern = saved.lanterns[stat];
            game.lanterns[stat] = lantern && { ...lantern, card: getCard(lantern.card) };
        });
        game.played = getCards(saved.played);
        game.duels = saved.duels;
        game.history = saved.history?.map(duel => ({ ...duel, boosts: [...duel.boosts] })) ?? null;
        game.attacker = saved.attacker;
        game.wind = saved.wind ?? null;
        game.windTurner = saved.windTurner ?? null;
        game.route = saved.route ? [...saved.route] : null;
        game.songs = saved.songs ? [...saved.songs] : null;
        game.keepsakes = { ...saved.keepsakes };
        game.pendingKeepsake = saved.pendingKeepsake ? { ...saved.pendingKeepsake, card: getCard(saved.pendingKeepsake.card) } : null;
        game.gifts = [...(saved.gifts ?? [])];
        game.giftTime = saved.giftTime ?? false;
        game.calls = { ...(saved.calls ?? noCalls) };
        game.sparks = { ...(saved.sparks ?? noSparks) };
        game.neighborDuel = saved.neighborDuel ?? null;
        game.attack = saved.attack && {
            card: getCard(saved.attack.card), stat: saved.attack.stat, helper: getCard(saved.attack.helper) ?? null,
            sparks: saved.attack.sparks ?? 0
        };
        return game;
    }

    toSavedGame() {
        const getNames = cards => cards.map(card => card.name);
        return {
            version: SAVE_VERSION,
            mode: this.mode,
            basic: this.basic,
            wind: this.wind,
            windTurner: this.windTurner,
            route: this.route && [...this.route],
            songs: this.songs && [...this.songs],
            keepsakes: { ...this.keepsakes },
            pendingKeepsake: this.pendingKeepsake && { ...this.pendingKeepsake, card: this.pendingKeepsake.card.name },
            gifts: [...this.gifts],
            giftTime: this.giftTime,
            calls: { ...this.calls },
            sparks: { ...this.sparks },
            neighbor: this.neighbor,
            neighborDuel: this.neighborDuel,
            difficulty: this.difficulty,
            decks: { you: getNames(this.decks.you), opponent: getNames(this.decks.opponent) },
            hands: { you: getNames(this.hands.you), opponent: getNames(this.hands.opponent) },
            lanterns: Object.fromEntries(this.powers.map(stat => {
                const lantern = this.lanterns[stat];
                return [stat, lantern && { ...lantern, card: lantern.card.name }];
            })),
            played: getNames(this.played),
            duels: this.duels,
            history: this.history?.map(duel => ({ ...duel, boosts: [...duel.boosts] })) ?? null,
            attacker: this.attacker,
            attack: this.attack && {
                card: this.attack.card.name, stat: this.attack.stat, helper: this.attack.helper?.name ?? null,
                sparks: this.attack.sparks
            }
        };
    }

    #shuffle(list) {
        const cards = [...list];
        for (let i = cards.length - 1; i > 0; i--) {
            const j = Math.floor(this.random() * (i + 1));
            [cards[i], cards[j]] = [cards[j], cards[i]];
        }
        return cards;
    }

    // Shuffles the pack and deals the same number of cards to each player.
    // chosen: cards that are sure to be in a player's deck; the pack completes it.
    deal(chosen = {}) {
        const size = Math.min(DECK_SIZE, Math.floor(this.pack.length / 2));
        const isChosen = card => players.some(player => chosen[player]?.includes(card));
        const others = this.#shuffle(this.pack.filter(card => !isChosen(card)));
        players.forEach(player => {
            const own = (chosen[player] ?? []).slice(0, size);
            this.decks[player] = this.#shuffle([...own, ...others.splice(0, size - own.length)]);
            this.hands[player] = this.decks[player].splice(-HAND_SIZE);
        });
        if (hasRule(this.mode, 'wind')) this.wind = elementCircle[Math.floor(this.random() * elementCircle.length)];
        if (hasRule(this.mode, 'places')) {
            this.route = this.firstPlaces ? completeRoute(this.firstPlaces) : this.#shuffle(places.map(({ id }) => id));
        }
        if (hasRule(this.mode, 'music')) this.songs = this.#shuffle(this.powers);
    }

    // The stats of this game, each one with its lantern.
    get powers() {
        return getPowers(this);
    }

    // Lanterns that win this game.
    get goal() {
        return getGoal(this);
    }

    // Where the next duel is, and the place after that one. null in the other modes.
    get place() {
        return this.#getStop(0);
    }

    get nextPlace() {
        return this.#getStop(1);
    }

    #getStop(steps) {
        return this.route?.[Math.floor(this.duels / DUELS_PER_PLACE) + steps] ?? null;
    }

    // Duels still to fight in this place, unless the game ends before.
    get duelsInPlace() {
        return DUELS_PER_PLACE - this.duels % DUELS_PER_PLACE;
    }

    // The stat the band plays for in the next duel, and the one after it. null in the
    // other modes.
    get song() {
        return this.#getSong(0);
    }

    get nextSong() {
        return this.#getSong(1);
    }

    #getSong(steps) {
        return this.songs?.[Math.floor(this.duels / DUELS_PER_SONG) + steps] ?? null;
    }

    // Duels still to fight during this song, unless the game ends before.
    get duelsInSong() {
        return DUELS_PER_SONG - this.duels % DUELS_PER_SONG;
    }

    // Duels to fight before the one with fireworks, which is the next at 0. null in the
    // other modes.
    get countdown() {
        return hasRule(this.mode, 'countdown') ? getCountdown(this.duels) : null;
    }

    // Duels to fight before the one with the costumes traded, which is the next at 0. null in
    // the other modes.
    get duelsToCostumes() {
        return hasRule(this.mode, 'costumes') ? getDuelsToCostumes(this.duels) : null;
    }

    // Duels until the next exchange of gifts. null in the other modes.
    get duelsToSwap() {
        return hasRule(this.mode, 'gifts') ? DUELS_PER_SWAP - this.duels % DUELS_PER_SWAP : null;
    }

    // Creatures holding a player's lanterns, starting with the last one lit.
    getLighters(player) {
        return Object.values(this.lanterns)
            .filter(lantern => lantern?.owner === player)
            .sort((a, b) => b.duel - a.duel)
            .map(lantern => lantern.card);
    }

    countLanterns(player) {
        return this.getLighters(player).length;
    }

    countCards(player) {
        return this.decks[player].length + this.hands[player].length;
    }

    get isOver() {
        return players.some(player => this.countLanterns(player) >= this.goal || !this.hands[player].length);
    }

    // 'win' or 'loss' once the game is over: whoever has more lanterns or, with
    // the same number, whoever saved more sparks or, without a difference there, whoever
    // lit the last one. 'draw' when none was ever lit.
    get outcome() {
        if (!this.isOver) return null;
        const difference = this.countLanterns('you') - this.countLanterns('opponent');
        if (difference) return difference > 0 ? 'win' : 'loss';
        const lit = Object.values(this.lanterns).filter(Boolean);
        if (!lit.length) return 'draw';
        if (this.isDecidedBySparks) return this.sparks.you > this.sparks.opponent ? 'win' : 'loss';
        return lit.reduce((last, lantern) => lantern.duel > last.duel ? lantern : last).owner === 'you' ? 'win' : 'loss';
    }

    // Whether the game ended with the same number of lanterns, and the sparks chose the winner.
    get isDecidedBySparks() {
        const [you, opponent] = players.map(player => this.countLanterns(player));
        return this.isOver && you > 0 && you === opponent && this.sparks.you !== this.sparks.opponent;
    }

    // What the mode adds to a creature that fights with a stat.
    getBonus(card, stat, helper = null, sparks = 0) {
        return this.getElementBonus(card) + this.getShownBonus(card, stat, helper, sparks);
    }

    // The part that comes with the card itself: the wind and the place, by its element, and
    // having been a gift.
    getElementBonus(card) {
        return getWindBonus(card, this.wind) + getPlaceBonus(card, this.place) + getGiftBonus(card, this.gifts);
    }

    // The part of it that both players see on an attack: keepsake, helper and sparks. The
    // rest stays out, or it would tell the element of the face-down card or which one it is.
    getShownBonus(card, stat, helper = null, sparks = 0) {
        return getKeepsakeBonus(card, stat, this.keepsakes) + getHelperBonus(helper, stat) + getSparkBonus(sparks) + this.#getSnackBonus(card);
    }

    // Only you have a neighbour, so only the creatures of your hand get the snack.
    #getSnackBonus(card) {
        return this.isNeighborHelping('snack') && this.hands.you.includes(card) ? SNACK_BONUS : 0;
    }

    // Whether this neighbour helps in the duel being played.
    isNeighborHelping(id) {
        return this.neighbor === id && this.neighborDuel === this.duels;
    }

    // Whether you can ask for help now, in your turn. The mail needs cards to bring, and the
    // spyglass a card to look at.
    get canAskNeighbor() {
        if (!this.neighbor || this.neighborDuel !== null || this.isOver) return false;
        if (this.neighbor === 'mail') return this.decks.you.length > 0;
        return this.neighbor !== 'spyglass' || (!!this.attack && this.attacker === 'opponent');
    }

    // The neighbour helps in this duel. What the snack and the umbrella do comes with the
    // answer, the page shows what the spyglass sees, and the mail changes your hand now.
    askNeighbor() {
        if (!this.canAskNeighbor) return;
        this.neighborDuel = this.duels;
        if (this.neighbor !== 'mail') return;
        // The hand goes under the deck, so it only comes back when there is nothing else.
        const cards = [...this.hands.you, ...this.decks.you];
        this.hands.you = cards.splice(-this.hands.you.length);
        this.decks.you = cards;
    }

    #getBoosts(card, stat, helper, sparks) {
        const bonuses = {
            wind: getWindBonus(card, this.wind), place: getPlaceBonus(card, this.place), gift: getGiftBonus(card, this.gifts),
            keepsake: getKeepsakeBonus(card, stat, this.keepsakes), helper: getHelperBonus(helper, stat),
            sparks: getSparkBonus(sparks), snack: this.#getSnackBonus(card)
        };
        return boosts.filter(boost => bonuses[boost] > 0);
    }

    canCallHelper(player) {
        return canCallHelper(this.hands[player], this.calls[player]);
    }

    // The attacker puts a card face down and announces the stat it attacks with.
    // helper: another card of its hand, played face up, in the helpers mode.
    // sparks: how many it spends, in the sparks mode. They are gone only when the duel is settled.
    declareAttack(card, stat, helper = null, sparks = 0) {
        this.attack = { card, stat, helper, sparks };
    }

    // What the opponent is allowed to know when it chooses: never your hand,
    // the decks or the face-down card.
    #getOpponentView() {
        const lanterns = Object.fromEntries(this.powers.map(stat => [stat, this.lanterns[stat]?.owner ?? null]));
        return {
            hand: this.hands.opponent,
            player: 'opponent',
            lanterns,
            goal: this.goal,
            powers: this.powers,
            hiddenCards: this.pack.filter(card => card !== this.attack?.helper && !this.played.includes(card) && !this.hands.opponent.includes(card)),
            pack: this.pack,
            defenseBonuses: this.defenseBonuses,
            wind: this.wind,
            place: this.place,
            song: this.song,
            safe: this.powers.filter(stat => this.lanterns[stat]?.safe),
            gifts: this.gifts,
            fireworks: this.countdown === 0,
            costumes: this.duelsToCostumes === 0,
            keepsakes: Object.fromEntries(this.hands.opponent.map(({ name }) => [name, this.keepsakes[name]])),
            calls: this.calls.opponent,
            sparks: this.sparks.opponent,
            difficulty: this.difficulty,
            random: this.random
        };
    }

    // { card, stat, helper, sparks } the opponent attacks with.
    pickOpponentAttack() {
        return chooseAttack(this.#getOpponentView());
    }

    // { card, helper, sparks } the opponent answers your attack with. Of the face-down card
    // it only gets the stat, the bonus and the types, to read the same hint you see.
    pickOpponentAnswer() {
        const { card, stat, helper, sparks } = this.attack;
        const attackBonus = this.getShownBonus(card, stat, helper, sparks);
        return chooseAnswer({ ...this.#getOpponentView(), stat, attackBonus, hiddenCardTypes: card.types });
    }

    // Where the opponent leaves the wind after losing a duel.
    pickOpponentWind() {
        return chooseWind(this.#getOpponentView());
    }

    // The loser of the last duel leaves the wind on one of getWindOptions.
    turnWind(element) {
        if (!this.windTurner || !getWindOptions(this.wind).includes(element)) return;
        this.wind = element;
        this.windTurner = null;
    }

    // Who the opponent leaves a keepsake to after losing a duel.
    pickOpponentHeir() {
        return chooseKeepsakeHeir(this.#getOpponentView(), this.pendingKeepsake.stat);
    }

    // The loser of the last duel leaves the keepsake to a creature of its hand.
    giveKeepsake(card) {
        if (!this.pendingKeepsake) return;
        const { player, stat } = this.pendingKeepsake;
        if (!getKeepsakeHeirs(this.hands[player], this.keepsakes).includes(card)) return;
        this.keepsakes[card.name] = stat;
        this.pendingKeepsake = null;
    }

    // What the opponent gives you.
    pickOpponentGift() {
        return chooseGift(this.#getOpponentView());
    }

    // Both gifts change hands at once, each to the place the other left.
    swapGifts(gifts) {
        if (!this.giftTime || !players.every(player => getGiftOptions(this.hands[player], this.gifts).includes(gifts[player]))) return;
        players.forEach(player => {
            this.hands[player] = this.hands[player].map(card => card === gifts[player] ? gifts[getRival(player)] : card);
        });
        this.gifts.push(...players.map(player => gifts[player].name));
        this.giftTime = false;
    }

    // Lights a lantern for a player, or takes it from the other. Returns null when it
    // already was the player's, and stays with the creature that lit it, or when the
    // music keeps it with the other.
    #light(stat, owner, card) {
        const previous = this.lanterns[stat]?.owner ?? null;
        if (previous === owner || this.lanterns[stat]?.safe) return null;
        this.lanterns[stat] = { owner, card, duel: this.duels };
        return { lantern: stat, stolen: previous !== null };
    }

    // With music, the lantern of the song stays with who wins with its stat. Returns
    // whether this duel is the one that made it safe.
    #keepSafe(stat, owner) {
        const lantern = this.lanterns[stat];
        if (lantern.owner !== owner || lantern.safe) return false;
        lantern.safe = true;
        return true;
    }

    // Answers the attack and settles the duel. The winner lights the lantern of
    // the stat it used, even if it was the other player's, and attacks next. On
    // a tie no lantern is lit and the attack changes sides. Both cards leave the
    // game, with their helpers, and the sparks spent are gone. With wind, the loser chooses next where it goes; on a
    // tie it moves by itself. With keepsakes, the loser chooses who gets one. With
    // fireworks, the winner also lights the paired lantern. With the costumes traded, each
    // creature fights with the element of the other. With music, the lantern of the
    // song doesn't change hands anymore. Under the umbrella, the opponent lights none. Returns what happened, for the page to show.
    answerAttack(answer, helper = null, sparks = 0) {
        const { attacker } = this;
        const defender = getRival(attacker);
        const cards = { [attacker]: this.attack.card, [defender]: answer };
        const helpers = { [attacker]: this.attack.helper, [defender]: helper };
        const spent = { [attacker]: this.attack.sparks, [defender]: sparks };
        const usedStats = { [attacker]: this.attack.stat, [defender]: getOpponentStat(this.attack.stat) };
        const costumes = this.duelsToCostumes === 0;
        const battles = Object.fromEntries(players.map(player => [player, calculateBattleValue(
            cards[player], usedStats[player], cards[getRival(player)], player === attacker, this.defenseBonuses,
            this.getBonus(cards[player], usedStats[player], helpers[player], spent[player]), costumes
        )]));
        const difference = battles.you.value - battles.opponent.value;
        const winner = difference > 0 ? 'you' : difference < 0 ? 'opponent' : null;
        const winnerBoosts = winner ? this.#getBoosts(cards[winner], usedStats[winner], helpers[winner], spent[winner]) : [];

        const fireworks = this.countdown === 0;
        const snacked = this.isNeighborHelping('snack');
        const { song } = this;
        // Under the umbrella, the opponent wins the duel but not the lanterns.
        const covered = winner === 'opponent' && this.isNeighborHelping('umbrella');
        const lighter = covered ? null : winner;

        this.duels += 1;
        const first = lighter && this.#light(usedStats[winner], winner, cards[winner]);
        const secured = !!lighter && usedStats[winner] === song && this.#keepSafe(song, winner);
        const second = lighter && fireworks ? this.#light(getPairedStat(usedStats[winner]), winner, cards[winner]) : null;

        players.forEach(player => {
            [cards[player], helpers[player]].filter(Boolean).forEach(card => {
                this.#replaceCard(player, card);
                this.played.push(card);
                delete this.keepsakes[card.name];
            });
            if (helpers[player]) this.calls[player] -= 1;
            this.sparks[player] -= spent[player];
        });
        this.attacker = winner ?? defender;
        this.attack = null;
        const { wind } = this;
        if (wind && !this.isOver) {
            if (winner) this.windTurner = getRival(winner);
            else this.wind = getNextWind(wind);
        }
        if (hasRule(this.mode, 'keepsake') && winner && !this.isOver) {
            const loser = getRival(winner);
            if (getKeepsakeHeirs(this.hands[loser], this.keepsakes).length) {
                this.pendingKeepsake = { player: loser, stat: usedStats[loser], card: cards[loser] };
            }
        }

        if (hasRule(this.mode, 'gifts') && !this.isOver && this.duelsToSwap === DUELS_PER_SWAP) {
            this.giftTime = players.every(player => getGiftOptions(this.hands[player], this.gifts).length);
        }

        const record = {
            winner,
            // The stat of the lantern that was lit or changed hands, if any.
            lantern: first?.lantern ?? null,
            stolen: first?.stolen ?? false,
            // The same about the paired lantern, or null when the fireworks lit none.
            second,
            // Whether the music made this lantern stay with the winner until the end.
            secured,
            // What added to the winner's value.
            boosts: winnerBoosts,
            // The names of your creatures in the duel, the helper included.
            creatures: [cards.you, helpers.you].filter(Boolean).map(card => card.name)
        };
        this.history?.push(record);
        return {
            ...record, attacker, cards, helpers, spent, stats: usedStats, battles,
            // The element the wind blew for in this duel, or null.
            wind,
            fireworks,
            // Whether the umbrella kept the lanterns as they were.
            covered,
            // Whether your creature had a snack.
            snacked,
            costumes,
            // The element each creature fought with, which isn't its own with the costumes traded.
            elements: { you: cards[costumes ? 'opponent' : 'you'].type, opponent: cards[costumes ? 'you' : 'opponent'].type }
        };
    }

    // The next card of the deck takes the place of the played one in the hand.
    #replaceCard(player, card) {
        const next = this.decks[player].pop();
        this.hands[player] = this.hands[player].flatMap(held => held !== card ? [held] : next ? [next] : []);
    }
}
