// The six elements form a circle. Each one beats the next two, loses to the
// previous two and is even with itself and with the one across the circle.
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


// What an element does to each one it beats: the verb of "Fogo derrete Gelo" and
// the reason, for the help.
export const typeActions = {
    Fogo: {
        Gelo: { verb: 'derrete', reason: 'O calor transforma o gelo em água.' },
        Mata: { verb: 'queima', reason: 'As folhas pegam fogo bem rápido.' }
    },
    Gelo: {
        Mata: { verb: 'congela', reason: 'As plantas não aguentam tanto frio.' },
        Pedra: { verb: 'racha', reason: 'A água congela nas frestas e abre a pedra.' }
    },
    Mata: {
        Pedra: { verb: 'cobre', reason: 'As raízes e o musgo tomam conta da pedra.' },
        Raio: { verb: 'segura', reason: 'A árvore alta leva o raio para o chão.' }
    },
    Pedra: {
        Raio: { verb: 'bloqueia', reason: 'O raio bate na pedra e não passa.' },
        Sombra: { verb: 'prende', reason: 'A sombra fica presa dentro da caverna.' }
    },
    Raio: {
        Sombra: { verb: 'ilumina', reason: 'O clarão acaba com a escuridão.' },
        Fogo: { verb: 'apaga', reason: 'O raio traz a chuva, e a chuva apaga o fogo.' }
    },
    Sombra: {
        Fogo: { verb: 'engole', reason: 'A noite escura some com a chama.' },
        Gelo: { verb: 'esconde', reason: 'No escuro, ninguém acha o gelo.' }
    }
};

// "Fogo derrete Gelo", for an element that beats the other.
export const describeAction = (winner, loser) => `${winner} ${typeActions[winner][loser].verb} ${loser}`;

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
    return groups.map(group => group.join(' ou ')).join(' + ');
}

// How a creature does against a hidden card, by what its hint tells: 'strong',
// 'weak' or null when the hint doesn't say.
export function getHintMatchup(types, hiddenTypes) {
    const values = hiddenTypes.flatMap(getHintByType).map(hidden => calculateTypeMultiplier(types, hidden));
    const canWin = values.some(value => value > 1);
    const canLose = values.some(value => value < 1);
    return canWin === canLose ? null : canWin ? 'strong' : 'weak';
}

export function formatTypes(types) {
    return [].concat(types).join(' / ');
}


