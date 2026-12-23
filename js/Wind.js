// The wind of the "Vento na vila" mode. It blows for one element at a time, and
// moves one step at most in the circle of elements after each duel.
import { elementCircle } from './Type.js';

// Added to the final value of the creatures of the wind's element.
export const WIND_BONUS = 20;

const step = (wind, steps) =>
    elementCircle[(elementCircle.indexOf(wind) + steps + elementCircle.length) % elementCircle.length];

export const getNextWind = wind => step(wind, 1);

// Where the loser of a duel can leave the wind: back, still or forward.
export const getWindOptions = wind => [step(wind, -1), wind, getNextWind(wind)];

// wind is null in the other modes.
export const getWindBonus = (card, wind) => wind && card.types.includes(wind) ? WIND_BONUS : 0;
