// The costumes of the "Troca de fantasias" mode, played at Carnival. Every few duels the
// two creatures trade costumes, and each one fights with the element of the other.

// Duels to fight before the one with the costumes traded.
export const DUELS_BEFORE_COSTUMES = 2;

// 2, 1 and, when it is the next duel, 0.
export const getDuelsToCostumes = duels => DUELS_BEFORE_COSTUMES - duels % (DUELS_BEFORE_COSTUMES + 1);
