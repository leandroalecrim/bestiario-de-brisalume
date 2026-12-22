import { typeHintGroups, getHintByType } from './Type.js';
import { stats, calculateBattleValue, getOpponentStat, getHighestStat } from './Stat.js';

// Opponent stat choice. The opponent never looks at the hidden card: it only
// knows its own card, the type hint shown on the table and which cards are in
// the game, the same information the player has.
export const opponentDifficulties = ['easy', 'normal', 'hard'];
export const DEFAULT_OPPONENT_DIFFICULTY = 'normal';

// 1 when the chooser wins, -1 when it loses, 0 on a tie.
export function resolveStatChoice(chooser, stat, other, defenseBonuses = {}) {
    const mine = calculateBattleValue(chooser, stat, other, true, defenseBonuses).value;
    const theirs = calculateBattleValue(other, getOpponentStat(stat), chooser, false, defenseBonuses).value;
    return Math.sign(mine - theirs);
}

// The hint groups a card shows, as a key that ignores type order.
export function getTypeHintKey(types) {
    return [...new Set([].concat(types).map(type => typeHintGroups.indexOf(getHintByType(type))))]
        .sort((a, b) => a - b)
        .join('+');
}

// Cards the hidden one could be: cards in the game, minus the chooser's own
// current card, that show the same type hint. Falls back to every card in the
// game when nothing matches (e.g. a card from outside the list).
export function getPossibleOpponentCards(card, hiddenCardHint, cardsInGame) {
    const others = cardsInGame.filter(other => other.name !== card.name);
    if (hiddenCardHint == null) return others;
    const matching = others.filter(other => getTypeHintKey(other.types) === hiddenCardHint);
    return matching.length ? matching : others;
}

// Chance of winning with each stat against the possible cards. A tie keeps
// both cards where they are, so it counts as half a win.
export function scoreStats(card, possibleCards, defenseBonuses = {}) {
    const scores = {};
    for (const stat of stats) {
        let score = 0;
        for (const other of possibleCards) {
            score += (resolveStatChoice(card, stat, other, defenseBonuses) + 1) / 2;
        }
        scores[stat] = possibleCards.length ? score / possibleCards.length : 0;
    }
    return scores;
}

export function getBestScoredStat(scores) {
    let bestStat = stats[0];
    for (const stat of stats) {
        if (scores[stat] > scores[bestStat]) bestStat = stat;
    }
    return bestStat;
}

// - easy: picks its highest raw stat, ignoring types and pack balance.
// - normal: picks the stat that wins most often against every card in the game.
// - hard: like normal, but only against the cards that match the type hint.
export function chooseOpponentStat(card, { difficulty = DEFAULT_OPPONENT_DIFFICULTY, hiddenCardTypes, cardsInGame = [], defenseBonuses = {} } = {}) {
    if (difficulty === 'easy' || !cardsInGame.length) {
        return getHighestStat(card);
    }

    const hint = difficulty === 'hard' && hiddenCardTypes ? getTypeHintKey(hiddenCardTypes) : null;
    const possibleCards = getPossibleOpponentCards(card, hint, cardsInGame);
    return getBestScoredStat(scoreStats(card, possibleCards, defenseBonuses));
}
