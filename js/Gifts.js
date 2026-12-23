// The gifts of the "Amigo secreto" mode, played at Christmas. Every few duels each
// player gives a creature of the hand to the other, both at the same time.

// Added to the final value of a creature that was given, for its new owner.
export const GIFT_BONUS = 15;
export const DUELS_PER_SWAP = 2;

// gifts: names of the creatures already given. Both players know them all, since
// each one is either in their hand or came from it.
export const getGiftBonus = (card, gifts = []) => gifts.includes(card.name) ? GIFT_BONUS : 0;

// A gift can't be given again.
export const getGiftOptions = (hand, gifts = []) => hand.filter(card => !gifts.includes(card.name));
