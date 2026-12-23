import { getHintByType } from './Type.js';
import { getWindOptions } from './Wind.js';
import { stats, calculateBattleValue, getOpponentStat, getStatValue } from './Stat.js';

// Opponent choices. The opponent never looks at your hand or at a face-down
// card: it only knows its own hand, the lanterns, the cards that already fought
// and the type hint, the same information the player has.
//
// - easy: always plays the highest number.
// - hard: plays for the lanterns, reads the type hint and uses the wind.
// - normal: plays like hard half of the time and like easy the other half.
export const opponentDifficulties = ['easy', 'normal', 'hard'];
export const DEFAULT_OPPONENT_DIFFICULTY = 'normal';
const NORMAL_PLANNING_RATE = 0.5;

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

// 1 when the attacker wins, 0 when it loses, 0.5 on a tie.
export function getDuelScore(attacker, stat, defender, defenseBonuses = {}, wind = null) {
    const attack = calculateBattleValue(attacker, stat, defender, true, defenseBonuses, wind).value;
    const defense = calculateBattleValue(defender, getOpponentStat(stat), attacker, false, defenseBonuses, wind).value;
    return (Math.sign(attack - defense) + 1) / 2;
}

// How often each card wins when it attacks with each stat, against the rest of
// the pack and without wind. Kept for each pack, since it takes every pair of cards.
const winRatesByPack = new WeakMap();
function getWinRates({ pack, defenseBonuses }) {
    if (!winRatesByPack.has(pack)) {
        winRatesByPack.set(pack, new Map(pack.map(card => [card, Object.fromEntries(stats.map(stat => [
            stat, average(pack.filter(other => other !== card), other => getDuelScore(card, stat, other, defenseBonuses))
        ]))])));
    }
    return winRatesByPack.get(pack);
}

const getPower = (card, view) => Math.max(...Object.values(getWinRates(view).get(card)));

// How much a player wants to win with a stat. A lantern of its own is worth
// little, taking one from the rival is worth more than lighting a new one, and
// the lantern that decides the game is worth the most.
function getLanternWorth(owner, player, ownCount, rivalCount, goal) {
    if (owner === player) return 0.12;
    if (owner !== null) return 1.25 + (rivalCount >= goal - 1 ? 0.8 : 0);
    return 1 + (ownCount >= goal - 1 ? 1 : 0);
}

// Functions that value a win for the player choosing and for its rival.
function getWorths({ lanterns, player, goal }) {
    const rival = player === 'you' ? 'opponent' : 'you';
    const count = owner => Object.values(lanterns).filter(other => other === owner).length;
    const [own, others] = [count(player), count(rival)];
    return {
        own: stat => getLanternWorth(lanterns[stat], player, own, others, goal),
        rival: stat => getLanternWorth(lanterns[stat], rival, others, own, goal)
    };
}

const plansAhead = ({ difficulty, random = Math.random }) =>
    difficulty === 'hard' || (difficulty === 'normal' && random() < NORMAL_PLANNING_RATE);

// view: what the opponent knows, see Game. Returns { card, stat }.
export function chooseAttack(view) {
    const { hand, hiddenCards, defenseBonuses, wind } = view;
    const options = hand.flatMap(card => stats.map(stat => ({ card, stat })));
    if (!plansAhead(view)) return pickBest(options, ({ card, stat }) => getStatValue(card, stat));

    const worth = getWorths(view);
    return pickBest(options, ({ card, stat }) => {
        // The exponent lowers the chance, because the rival answers with the best of
        // its hand, not with a random card.
        const chance = average(hiddenCards, other => getDuelScore(card, stat, other, defenseBonuses, wind)) ** 1.6;
        return chance * worth.own(stat) - (1 - chance) * worth.rival(getOpponentStat(stat)) * 0.8 - getPower(card, view) * 0.1;
    });
}

// Cards the face-down one could be: the ones not seen yet with the same hint.
export function getPossibleCards(hiddenCards, hiddenCardTypes) {
    const hintedTypes = hiddenCardTypes.flatMap(getHintByType);
    return hiddenCards.filter(card => card.types.some(type => hintedTypes.includes(type)));
}

// view also has the announced stat and the types behind the hint.
export function chooseAnswer(view) {
    const { hand, stat, hiddenCards, hiddenCardTypes, defenseBonuses, wind } = view;
    const answerStat = getOpponentStat(stat);
    if (!plansAhead(view)) return pickBest(hand, card => getStatValue(card, answerStat));

    const worth = getWorths(view);
    const rates = getWinRates(view);
    // Cards that are good at the announced stat are more likely to be the one.
    const likelihoods = getPossibleCards(hiddenCards, hiddenCardTypes)
        .map(card => ({ card, likelihood: rates.get(card)[stat] ** 2 }));
    const total = likelihoods.reduce((sum, { likelihood }) => sum + likelihood, 0) || 1;
    return pickBest(hand, card => {
        const chance = likelihoods.reduce((sum, { card: other, likelihood }) =>
            sum + likelihood * (1 - getDuelScore(other, stat, card, defenseBonuses, wind)), 0) / total;
        // A strong card is worth saving for later.
        return chance * worth.own(answerStat) - (1 - chance) * worth.rival(stat) - getPower(card, view) * 0.25;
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
