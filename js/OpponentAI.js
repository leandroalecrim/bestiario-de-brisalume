import { getHintByType } from './Type.js';
import { getWindBonus, getWindOptions } from './Wind.js';
import { getPlaceBonus } from './Places.js';
import { getKeepsakeBonus, getKeepsakeHeirs, KEEPSAKE_BONUS } from './Keepsake.js';
import { getPairedStat } from './Countdown.js';
import { GIFT_BONUS, getGiftBonus, getGiftOptions } from './Gifts.js';
import { canCallHelper, getHelperBonus } from './Helper.js';
import { getSparkBonus } from './Sparks.js';
import { stats, calculateBattleValue, getOpponentStat, getStatValue } from './Stat.js';

// Opponent choices. The opponent never looks at your hand or at a face-down
// card: it only knows its own hand, the lanterns, the cards that already fought
// and the type hint, the same information the player has.
//
// - easy: always plays the highest number.
// - hard: plays for the lanterns, reads the type hint and uses what the mode adds.
// - normal: plays like hard half of the time and like easy the other half.
export const opponentDifficulties = ['easy', 'normal', 'hard'];
export const DEFAULT_OPPONENT_DIFFICULTY = 'normal';
// Where who opens the game for the first time starts.
export const FIRST_OPPONENT_DIFFICULTY = 'easy';
const NORMAL_PLANNING_RATE = 0.5;
// How often who doesn't plan spends a spark in a duel.
const CARELESS_SPARK_RATE = 0.5;

// The powers of the game: all of them, unless the view says otherwise.
const getPowers = ({ powers = stats }) => powers;

const average = (list, getValue) => list.reduce((sum, item) => sum + getValue(item), 0) / (list.length || 1);

function pickBest(options, getScore) {
    let best = null;
    let bestScore = -Infinity;
    for (const option of options) {
        const score = getScore(option);
        if (score > bestScore) [best, bestScore] = [option, score];
    }
    return best;
}

// 1 when the attacker wins, 0 when it loses, 0.5 on a tie. bonuses: what the
// mode adds to each side. isSwapped: whether they trade elements.
export function getDuelScore(attacker, stat, defender, defenseBonuses = {}, bonuses = {}, isSwapped = false) {
    const attack = calculateBattleValue(attacker, stat, defender, true, defenseBonuses, bonuses.attack, isSwapped).value;
    const defense = calculateBattleValue(defender, getOpponentStat(stat), attacker, false, defenseBonuses, bonuses.defense, isSwapped).value;
    return (Math.sign(attack - defense) + 1) / 2;
}

// How often each card wins when it attacks with each stat, against the rest of
// the pack and without bonuses. Kept for each pack, since it takes every pair of cards.
const winRatesByPack = new WeakMap();
function getWinRates({ pack, defenseBonuses }) {
    if (!winRatesByPack.has(pack)) {
        winRatesByPack.set(pack, new Map(pack.map(card => [card, Object.fromEntries(stats.map(stat => [
            stat, average(pack.filter(other => other !== card), other => getDuelScore(card, stat, other, defenseBonuses))
        ]))])));
    }
    return winRatesByPack.get(pack);
}

// The best a card can do with the powers of the game.
function getPower(card, view) {
    const rates = getWinRates(view).get(card);
    return Math.max(...getPowers(view).map(stat => rates[stat]));
}

// How much a player wants to win with a stat. A lantern of its own is worth
// little, taking one from the rival is worth more than lighting a new one, and
// the lantern that decides the game is worth the most. isSafe: the music keeps it with
// its owner. isPlaying: it would stay with whoever wins now.
function getLanternWorth(owner, player, ownCount, rivalCount, goal, { isSafe, isPlaying }) {
    if (isSafe) return 0.05;
    const forever = isPlaying ? 0.4 : 0;
    if (owner === player) return 0.12 + forever;
    if (owner !== null) return 1.25 + (rivalCount >= goal - 1 ? 0.8 : 0) + forever;
    return 1 + (ownCount >= goal - 1 ? 1 : 0) + forever;
}

// Functions that value a win for the player choosing and for its rival.
// With fireworks, a win also gives the paired lantern.
function getWorths({ lanterns, player, goal, fireworks = false, song = null, safe = [] }) {
    const rival = player === 'you' ? 'opponent' : 'you';
    const count = owner => Object.values(lanterns).filter(other => other === owner).length;
    const [own, others] = [count(player), count(rival)];
    const getWorth = (stat, side, sideCount, otherCount) => {
        const won = fireworks ? [stat, getPairedStat(stat)] : [stat];
        const isLastPair = won.length === 2 && sideCount === goal - 2 && won.every(other => lanterns[other] !== side);
        return won.reduce((sum, other) => sum + getLanternWorth(lanterns[other], side, sideCount, otherCount, goal,
            { isSafe: safe.includes(other), isPlaying: other === song }), isLastPair ? 1 : 0);
    };
    return {
        own: stat => getWorth(stat, player, own, others),
        rival: stat => getWorth(stat, rival, others, own)
    };
}

const plansAhead = ({ difficulty, random = Math.random }) =>
    difficulty === 'hard' || (difficulty === 'normal' && random() < NORMAL_PLANNING_RATE);

// The number a creature shows in the hand, with its keepsake.
const getShownValue = (card, stat, { keepsakes }) => getStatValue(card, stat) + getKeepsakeBonus(card, stat, keepsakes);

// What the wind and the place do to a card's element, and what a gift got.
const getElementBonus = (card, { wind, place, gifts }) => getWindBonus(card, wind) + getPlaceBonus(card, place) + getGiftBonus(card, gifts);

const getBonus = (card, stat, helper, sparks, view) =>
    getElementBonus(card, view) + getKeepsakeBonus(card, stat, view.keepsakes) + getHelperBonus(helper, stat) + getSparkBonus(sparks);

// Who can help a card: nobody (null) or, with calls left, another of the hand.
const getHelpers = (card, { hand, calls = 0 }) =>
    [null, ...(canCallHelper(hand, calls) ? hand.filter(other => other !== card) : [])];

// Calling a helper spends a call and a creature that could fight later.
const getHelperCost = (helper, view, powerWeight) => helper ? 0.1 + getPower(helper, view) * powerWeight : 0;

// Every number of sparks a player can spend in this duel.
const getSparkOptions = ({ sparks = 0 }) => Array.from({ length: sparks + 1 }, (_, i) => i);

// Who doesn't plan spends one now and then, whatever the duel is worth.
const getCarelessSparks = ({ sparks = 0, random = Math.random }) => sparks && random() < CARELESS_SPARK_RATE ? 1 : 0;

// A spark spent now is one less for a later duel and for the final tie.
// Measured: spending more easily or hardly ever wins fewer games.
const SPARK_COST = 0.35;
const getSparkCost = sparks => sparks * SPARK_COST;

// view: what the opponent knows, see Game. Returns { card, stat, helper, sparks }.
export function chooseAttack(view) {
    const { hand, hiddenCards, defenseBonuses, costumes } = view;
    const options = hand.flatMap(card => getPowers(view).map(stat => ({ card, stat, helper: null })));
    if (!plansAhead(view)) return { ...pickBest(options, ({ card, stat }) => getShownValue(card, stat, view)), sparks: getCarelessSparks(view) };

    const worth = getWorths(view);
    const plans = options.flatMap(option => getHelpers(option.card, view).flatMap(helper =>
        getSparkOptions(view).map(sparks => ({ ...option, helper, sparks }))));
    return pickBest(plans, ({ card, stat, helper, sparks }) => {
        const attack = getBonus(card, stat, helper, sparks, view);
        // The exponent lowers the chance, because the rival answers with the best of
        // its hand, not with a random card.
        const chance = average(hiddenCards, other => getDuelScore(card, stat, other, defenseBonuses,
            { attack, defense: getElementBonus(other, view) }, costumes)) ** 1.6;
        return chance * worth.own(stat) - (1 - chance) * worth.rival(getOpponentStat(stat)) * 0.8 - getPower(card, view) * 0.1
            - getHelperCost(helper, view, 0.1) - getSparkCost(sparks);
    });
}

// Cards the face-down one could be: the ones not seen yet with the same hint.
export function getPossibleCards(hiddenCards, hiddenCardTypes) {
    const hintedTypes = hiddenCardTypes.flatMap(getHintByType);
    return hiddenCards.filter(card => card.types.some(type => hintedTypes.includes(type)));
}

// view also has the announced stat, the types behind the hint and the bonus the
// attack shows, from a keepsake, a helper or sparks. Returns { card, helper, sparks }.
export function chooseAnswer(view) {
    const { hand, stat, hiddenCards, hiddenCardTypes, defenseBonuses, attackBonus = 0, costumes } = view;
    const answerStat = getOpponentStat(stat);
    const options = hand.map(card => ({ card, helper: null }));
    if (!plansAhead(view)) return { ...pickBest(options, ({ card }) => getShownValue(card, answerStat, view)), sparks: getCarelessSparks(view) };

    const worth = getWorths(view);
    const rates = getWinRates(view);
    // Cards that are good at the announced stat are more likely to be the one.
    const likelihoods = getPossibleCards(hiddenCards, hiddenCardTypes)
        .map(card => ({ card, likelihood: rates.get(card)[stat] ** 2 }));
    const total = likelihoods.reduce((sum, { likelihood }) => sum + likelihood, 0) || 1;
    const plans = options.flatMap(({ card }) => getHelpers(card, view).flatMap(helper =>
        getSparkOptions(view).map(sparks => ({ card, helper, sparks }))));
    return pickBest(plans, ({ card, helper, sparks }) => {
        const defense = getBonus(card, answerStat, helper, sparks, view);
        const chance = likelihoods.reduce((sum, { card: other, likelihood }) =>
            sum + likelihood * (1 - getDuelScore(other, stat, card, defenseBonuses,
                { attack: getElementBonus(other, view) + attackBonus, defense }, costumes)), 0) / total;
        // A strong card is worth saving for later.
        return chance * worth.own(answerStat) - (1 - chance) * worth.rival(stat) - getPower(card, view) * 0.25
            - getHelperCost(helper, view, 0.15) - getSparkCost(sparks);
    });
}

// Where to leave the wind after losing a duel. A planner wants it on the
// element that is common in its hand and rare among the cards it hasn't seen.
export function chooseWind(view) {
    const { hand, hiddenCards, wind, random = Math.random } = view;
    const options = getWindOptions(wind);
    if (!plansAhead(view)) return options[Math.floor(random() * options.length)];

    const getShare = (cards, element) => average(cards, card => card.types.includes(element) ? 1 : 0);
    return pickBest(options, element => getShare(hand, element) - getShare(hiddenCards, element));
}

// Who gets the keepsake of a creature that lost with a stat. A planner looks for
// the one that starts to win the most with it, and that had no better stat.
export function chooseKeepsakeHeir(view, stat) {
    const { hand, keepsakes, hiddenCards, defenseBonuses, random = Math.random } = view;
    const heirs = getKeepsakeHeirs(hand, keepsakes);
    if (!plansAhead(view)) return heirs[Math.floor(random() * heirs.length)];

    return pickBest(heirs, card => average(hiddenCards, other =>
        getDuelScore(card, stat, other, defenseBonuses, { attack: KEEPSAKE_BONUS })) - getPower(card, view) * 0.3);
}

// The creature to give to the rival. A planner parts with the one it will miss the
// least and that does the least for the rival, already with the bonus of a gift.
export function chooseGift(view) {
    const { hand, gifts, hiddenCards, defenseBonuses, random = Math.random } = view;
    const options = getGiftOptions(hand, gifts);
    if (!plansAhead(view)) return options[Math.floor(random() * options.length)];

    const getPowerAsGift = card => Math.max(...getPowers(view).map(stat => average(hiddenCards, other =>
        getDuelScore(card, stat, other, defenseBonuses, { attack: GIFT_BONUS }))));
    return pickBest(options, card => -getPower(card, view) - getPowerAsGift(card));
}
