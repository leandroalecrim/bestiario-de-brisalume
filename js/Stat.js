import { t } from './i18n/language.js';
import { calculateTypeMultiplier } from './Type.js';

const statProperties = {
    Health: 'health',
    Agility: 'agility',
    Strength: 'strength',
    Armor: 'armor',
    Magic: 'magic',
    Will: 'will'
};
export const stats = Object.keys(statProperties);
// The powers of the games of who is new. Health and Agility come later (see Village.js).
export const basicStats = ['Strength', 'Armor', 'Magic', 'Will'];

// Names shown on the page.
export const statLabels = {
    Health: t('Vida'),
    Agility: t('Agilidade'),
    Strength: t('Força'),
    Armor: t('Armadura'),
    Magic: t('Magia'),
    Will: t('Vontade')
};

// What each one tells about a creature, in the tip of its lantern.
export const statMeanings = {
    Health: t('Quem aguenta mais.'),
    Agility: t('Quem é mais rápido.'),
    Strength: t('Quem bate mais forte.'),
    Armor: t('Quem se protege melhor dos golpes.'),
    Magic: t('Quem faz o feitiço mais forte.'),
    Will: t('Quem não se deixa levar por feitiços.')
};

export function getStatValue(card, stat) {
    if (Object.hasOwn(statProperties, stat)) return card[statProperties[stat]];

    console.error('Invalid stat or card');
    return null;
}

export const offensiveStats = ['Strength', 'Magic'];
export const defensiveStatCounters = {
    'Armor': 'Strength',
    'Will': 'Magic'
};
export const directStats = ['Health', 'Agility'];

// Armor and Will face the opponent's (element-boosted) Strength and Magic.
// Depending on the pack, picking a defensive stat could almost always lose or
// almost always win. The bonus is the multiplier, in steps of 0.05, that makes
// the defensive stat win about as often as the stat it faces, over every pair
// of cards in play.
export function calculateDefenseBonuses(cards) {
    const bonuses = {};
    for (const [defensiveStat, offensiveStat] of Object.entries(defensiveStatCounters)) {
        const matchups = [];
        for (const attacker of cards) {
            for (const defender of cards) {
                if (attacker === defender) continue;
                const multiplier = calculateTypeMultiplier(attacker.types, defender.types);
                matchups.push([
                    Math.trunc(getStatValue(attacker, offensiveStat) * multiplier),
                    getStatValue(defender, defensiveStat)
                ]);
            }
        }

        let bestBonus = 1;
        let bestGap = Infinity;
        for (let step = 10; step <= 40; step++) {
            const bonus = step / 20;
            let gap = 0;
            for (const [attack, defense] of matchups) {
                gap += Math.sign(applyMultiplier(defense, bonus) - attack);
            }
            // Prefer the bonus closest to 1 when two are equally fair.
            if (Math.abs(gap) < bestGap || (Math.abs(gap) === bestGap && Math.abs(bonus - 1) < Math.abs(bestBonus - 1))) {
                bestGap = Math.abs(gap);
                bestBonus = bonus;
            }
        }
        bonuses[defensiveStat] = bestBonus;
    }
    return bonuses;
}

// Rounding first keeps float noise (60 * 1.15 = 68.999…) from costing a point.
export function applyMultiplier(value, multiplier) {
    return Math.trunc(Math.round(value * multiplier * 100) / 100);
}

// Returns the value a card uses in a duel and the multiplier applied to it.
// - Strength and Magic always get the element multiplier.
// - Health and Agility get it only when the card's owner chose the stat.
// - Armor and Will get the pack's defense bonus.
// - The bonus of the game's mode is added after the multiplier. It can be
//   negative, but no value goes below 0.
// - With isSwapped, each card fights with the element of the other.
export function calculateBattleValue(card, stat, opponentCard, isChooser, defenseBonuses = {}, bonus = 0, isSwapped = false) {
    const baseValue = getStatValue(card, stat);
    let multiplier = 1;
    let source = null;

    if (offensiveStats.includes(stat) || (isChooser && directStats.includes(stat))) {
        const [own, other] = isSwapped ? [opponentCard, card] : [card, opponentCard];
        multiplier = calculateTypeMultiplier(own.types, other.types);
        source = 'type';
    } else if (defensiveStatCounters[stat]) {
        multiplier = defenseBonuses[stat] ?? 1;
        source = 'defense';
    }

    return {
        baseValue,
        multiplier,
        source: multiplier === 1 ? null : source,
        bonus,
        value: Math.max(0, applyMultiplier(baseValue, multiplier) + bonus)
    };
}

// The stat a card answers with when the other card's owner picks one.
const facingStats = {
    Health: 'Health',
    Agility: 'Agility',
    Strength: 'Armor',
    Armor: 'Strength',
    Magic: 'Will',
    Will: 'Magic'
};

export function getOpponentStat(selectedStat) {
    return facingStats[selectedStat] || '';
}
