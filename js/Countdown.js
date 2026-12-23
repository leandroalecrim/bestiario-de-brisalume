// The countdown of the "Contagem regressiva" mode, played at New Year. At the end of
// each one comes a duel with fireworks, worth a pair of lanterns.
export const COUNTDOWN_START = 3;

const pairs = [['Health', 'Agility'], ['Strength', 'Armor'], ['Magic', 'Will']];

// The lantern that is lit together with another by the fireworks.
export const getPairedStat = stat => pairs.find(pair => pair.includes(stat)).find(other => other !== stat);

// Duels to fight before the one with fireworks: 3, 2, 1 and, when it is the next, 0.
export const getCountdown = duels => COUNTDOWN_START - duels % (COUNTDOWN_START + 1);
