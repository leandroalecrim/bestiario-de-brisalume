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


