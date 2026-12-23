// What the page calls the opponent: in the journey, the rival's nickname. Always a
// masculine noun, so it fits every "o", "do" and "ao" of the messages.
import { getElement } from './dom.js';

const DEFAULT_NAME = 'oponente';
let name = DEFAULT_NAME;

export const getOpponentName = () => name;

export function setOpponentName(nickname = DEFAULT_NAME) {
    name = nickname;
    getElement('opponent-name').innerText = nickname === DEFAULT_NAME ? 'Oponente' : nickname;
}
