// Picks the creatures of each cutscene from how the game ended.
const MAX_COMPANIONS = 3;

// game: a finished game. lastRound: what its last resolveRound returned.
// Returns null for a draw, which has no cutscene.
export function pickCast(game, lastRound) {
    if (game.outcome === 'win') {
        const hero = lastRound?.yourCard ?? game.yourDeck[0];
        const companions = game.yourDeck.filter(card => card !== hero).slice(0, MAX_COMPANIONS);
        return { outcome: 'win', hero, companions };
    }
    if (game.outcome === 'loss' && lastRound) {
        return { outcome: 'loss', hero: lastRound.yourCard, rival: lastRound.opponentCard, companions: [] };
    }
    return null;
}
