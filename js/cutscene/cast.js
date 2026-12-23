// Picks the creatures of each cutscene from how the game ended.
const MAX_COMPANIONS = 3;

// The end of the journey: the last rival, then the others in the order they were beaten.
export const getJourneyCast = ([...rivals]) => {
    const rival = rivals.pop();
    return { outcome: 'journey', hero: rival, rival, companions: rivals };
};

// game: a finished game. lastDuel: what its last answerAttack returned.
// Returns null for a draw, which has no cutscene.
export function pickCast(game, lastDuel) {
    if (game.outcome === 'win') {
        const [hero, ...others] = game.getLighters('you');
        return { outcome: 'win', hero, companions: others.slice(0, MAX_COMPANIONS) };
    }
    if (game.outcome === 'loss') {
        return { outcome: 'loss', hero: lastDuel.cards.you, rival: game.getLighters('opponent')[0], companions: [] };
    }
    return null;
}
