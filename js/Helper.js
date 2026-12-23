// The helpers of the "Mutirão" mode. A second creature from the hand joins a duel
// face up and leaves the game with the first one.
import { getStatValue } from './Stat.js';

// Helpers each player can call in a game.
export const HELPER_CALLS = 2;

// A helper adds half of its own value in the stat of the duel.
export const getHelperBonus = (helper, stat) => helper ? Math.round(getStatValue(helper, stat) / 2) : 0;

export const canCallHelper = (hand, calls) => calls > 0 && hand.length > 1;
