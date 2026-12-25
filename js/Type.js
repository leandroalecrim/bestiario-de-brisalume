// The six elements form a circle. Each one beats the next two, loses to the
// previous two and is even with itself and with the one across the circle.
import { t } from './i18n/language.js';

export const elementCircle = ['Fogo', 'Gelo', 'Mata', 'Pedra', 'Raio', 'Sombra'];
export const STRONG_MULTIPLIER = 1.5;
export const WEAK_MULTIPLIER = 0.5;

function getElementMultiplier(attacker, defender) {
    const count = elementCircle.length;
    const steps = (elementCircle.indexOf(defender) - elementCircle.indexOf(attacker) + count) % count;
    if (steps === 1 || steps === 2) return STRONG_MULTIPLIER;
    if (steps === count - 1 || steps === count - 2) return WEAK_MULTIPLIER;
    return 1;
}

export const typeChart = Object.fromEntries(elementCircle.map(attacker =>
    [attacker, Object.fromEntries(elementCircle.map(defender =>
        [defender, getElementMultiplier(attacker, defender)]))]));

// The elements that a type beats and the ones that beat it, following the circle.
export function getTypeMatchups(type) {
    const start = elementCircle.indexOf(type);
    const others = elementCircle.map((_, i) => elementCircle[(start + i) % elementCircle.length]);
    return {
        strong: others.filter(other => typeChart[type][other] > 1),
        weak: others.filter(other => typeChart[type][other] < 1)
    };
}

// Each side can be one type or an array of two. Against two defending types the
// multipliers stack (1.5 × 1.5 = 2.25). An attacker with two types uses the
// better of them, like picking its strongest move.
export function calculateTypeMultiplier(offensiveTypes, defensiveTypes) {
    const attackers = [].concat(offensiveTypes ?? []).filter(Boolean);
    const defenders = [].concat(defensiveTypes ?? []).filter(Boolean);
    if (!attackers.length || !defenders.length) {
        const missingType = !attackers.length ? 'offensiveType' : 'defensiveType';
        console.error(`Missing ${missingType}`);
        return 1;
    }

    return Math.max(...attackers.map(attacker =>
        defenders.reduce((product, defender) => product * (typeChart[attacker]?.[defender] ?? 1), 1)
    ));
}


// What an element does to each one it beats: the whole sentence, because some languages
// need articles in it, the verb alone, for the tip, and the reason, for the help.
export const typeActions = {
    Fogo: {
        Gelo: { text: t('Fogo derrete Gelo'), verb: t('derrete'), reason: t('O calor transforma o gelo em água.') },
        Mata: { text: t('Fogo queima Mata'), verb: t('queima'), reason: t('As folhas pegam fogo bem rápido.') }
    },
    Gelo: {
        Mata: { text: t('Gelo congela Mata'), verb: t('congela'), reason: t('As plantas não aguentam tanto frio.') },
        Pedra: { text: t('Gelo racha Pedra'), verb: t('racha'), reason: t('A água congela nas frestas e abre a pedra.') }
    },
    Mata: {
        Pedra: { text: t('Mata cobre Pedra'), verb: t('cobre'), reason: t('As raízes e o musgo tomam conta da pedra.') },
        Raio: { text: t('Mata segura Raio'), verb: t('segura'), reason: t('A árvore alta leva o raio para o chão.') }
    },
    Pedra: {
        Raio: { text: t('Pedra bloqueia Raio'), verb: t('bloqueia'), reason: t('O raio bate na pedra e não passa.') },
        Sombra: { text: t('Pedra prende Sombra'), verb: t('prende'), reason: t('A sombra fica presa dentro da caverna.') }
    },
    Raio: {
        Sombra: { text: t('Raio ilumina Sombra'), verb: t('ilumina'), reason: t('O clarão acaba com a escuridão.') },
        Fogo: { text: t('Raio apaga Fogo'), verb: t('apaga'), reason: t('O raio traz a chuva, e a chuva apaga o fogo.') }
    },
    Sombra: {
        Fogo: { text: t('Sombra engole Fogo'), verb: t('engole'), reason: t('A noite escura some com a chama.') },
        Gelo: { text: t('Sombra esconde Gelo'), verb: t('esconde'), reason: t('No escuro, ninguém acha o gelo.') }
    }
};

// The name to show. The elements themselves keep their names in Portuguese in the code
// and in the saved games.
export const getTypeName = type => t(type);

// "Fogo derrete Gelo", for an element that beats the other.
export const describeAction = (winner, loser) => typeActions[winner][loser].text;

// Neighbours in the circle. No element beats one of a pair and loses to the
// other, so the hint always helps to choose.
export const typeHintGroups = [
    ['Fogo', 'Gelo'],
    ['Mata', 'Pedra'],
    ['Raio', 'Sombra']
];

export function getHintByType(type) {
    return typeHintGroups.find(group => group.includes(type)) || [];
}

// Hint for a hidden card, e.g. "Fogo ou Gelo".
export function getTypeHint(types) {
    const groups = [...new Set([].concat(types).map(type => getHintByType(type)))];
    return groups.map(group => group.map(getTypeName).join(` ${t('ou')} `)).join(' + ');
}

// How a creature does against a hidden card, by what its hint tells: 'strong',
// 'weak' or null when the hint doesn't say. isSwapped: each one fights with the element of
// the other, which turns it around.
export const getHintMatchup = (types, hiddenTypes, isSwapped = false) => getMatchup(types, hiddenTypes.flatMap(getHintByType), isSwapped);

// The same against a card that can be of any of these types.
export function getMatchup(types, possibleTypes, isSwapped = false) {
    const values = possibleTypes.map(hidden => calculateTypeMultiplier(types, hidden));
    const canWin = values.some(value => value > 1);
    const canLose = values.some(value => value < 1);
    return canWin === canLose ? null : canWin !== isSwapped ? 'strong' : 'weak';
}

export function formatTypes(types) {
    return [].concat(types).map(getTypeName).join(' / ');
}


