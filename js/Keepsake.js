// The keepsakes of the "Lembrança" mode. A creature that loses a duel leaves one
// to a creature in its owner's hand, for the stat the loser used.

// Added to the final value when the creature fights with the stat of its keepsake.
export const KEEPSAKE_BONUS = 30;

// keepsakes: the stat of each creature's keepsake, by the creature's name.
export const getKeepsakeBonus = (card, stat, keepsakes = {}) => keepsakes[card.name] === stat ? KEEPSAKE_BONUS : 0;

// Each creature carries one keepsake at most.
export const getKeepsakeHeirs = (hand, keepsakes = {}) => hand.filter(card => !keepsakes[card.name]);
