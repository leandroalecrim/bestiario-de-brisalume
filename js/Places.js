// The places of the "Passeio pela vila" mode. A game stays three duels in each
// one. A place helps the creatures of its element and hinders the ones of the
// element across the circle, so each element is helped once and hindered once in a route.
import { t } from './i18n/language.js';
import { elementCircle } from './Type.js';

// Added to the final value of one element and taken from the other's.
export const PLACE_BONUS = 10;
export const DUELS_PER_PLACE = 3;

// The rivals of the journey live in them. Each id also names the picture, in
// img/lugares, and the song.
export const places = [
    { id: 'ponte', name: t('Ponte do Rio'), element: 'Pedra' },
    { id: 'mata', name: t('Clareira da Mata'), element: 'Mata' },
    { id: 'moinho', name: t('Moinho de Vento'), element: 'Raio' },
    { id: 'sotao', name: t('Sótão da Casa Velha'), element: 'Sombra' },
    { id: 'padaria', name: t('Padaria da Serra'), element: 'Gelo' },
    { id: 'chamine', name: t('Alto da Chaminé'), element: 'Fogo' }
];

export const getPlace = id => places.find(place => place.id === id);

export const getHinderedElement = ({ element }) =>
    elementCircle[(elementCircle.indexOf(element) + elementCircle.length / 2) % elementCircle.length];

// A route goes through every place once.
export const isValidRoute = route => Array.isArray(route) && route.length === places.length &&
    new Set(route).size === places.length && route.every(getPlace);

// A route that starts with the given places and goes on through the others.
export const completeRoute = start => [...new Set([...start, ...places.map(({ id }) => id)])];

// id is null in the other modes.
export function getPlaceBonus(card, id) {
    const place = getPlace(id);
    if (!place) return 0;
    return card.types.includes(place.element) ? PLACE_BONUS : card.types.includes(getHinderedElement(place)) ? -PLACE_BONUS : 0;
}
