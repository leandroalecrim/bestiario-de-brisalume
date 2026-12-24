// The middle of the table: the score between the two cards and the notes.
import { elements } from './dom.js';
import { getOpponentName } from './opponent.js';
import { describeAction } from '../Type.js';
import { statLabels, applyMultiplier } from '../Stat.js';
import { players, getRival } from '../GameEngine.js';

// Each count of the scores has a number, so a new one or the result stops it.
let counting = 0;

const getOwner = player => player === 'you' ? 'Você' : `O ${getOpponentName()}`;

export function addLog(message) {
    const logElement = document.createElement('span');
    logElement.classList.add('round-message');
    logElement.innerText = message;
    elements.gameLog.append(logElement);
}

// Replaces the notes and keeps the score.
export function setNotes(...messages) {
    elements.gameLog.replaceChildren();
    messages.filter(Boolean).forEach(addLog);
}

export function resetLog() {
    counting += 1;
    elements.gameLog.replaceChildren();
    elements.yourScore.replaceChildren();
    elements.opponentScore.replaceChildren();
    delete elements.roundScore.dataset.winner;
}

// Fills one side of the score, next to the "VS" that is always on the table.
function showScore(player, stat, value) {
    const score = document.createElement('strong');
    const label = document.createElement('span');
    score.textContent = value ?? '?';
    score.setAttribute('aria-label', `${getOwner(player)}: ${value ?? 'ainda escondido'}`);
    label.textContent = statLabels[stat];
    (player === 'you' ? elements.yourScore : elements.opponentScore).replaceChildren(score, label);
}

// The stats of an attack that is still waiting for its answer.
export function showAnnouncedStats(usedStats) {
    players.forEach(player => showScore(player, usedStats[player]));
}

// The numbers printed on the cards, before anything changes them.
export function showCardNumbers({ stats, battles }) {
    elements.gameLog.replaceChildren();
    players.forEach(player => showScore(player, stats[player], battles[player].baseValue));
}

function setScore(player, { value, baseValue }) {
    const score = (player === 'you' ? elements.yourScore : elements.opponentScore).firstElementChild;
    score.textContent = value;
    score.setAttribute('aria-label', `${getOwner(player)}: ${value}`);
    if (value !== baseValue) score.dataset.change = value > baseValue ? 'up' : 'down';
}

// Takes the scores from the numbers on the cards to the ones that count.
export function countScores({ battles }, duration) {
    const id = ++counting;
    const start = performance.now();
    const step = now => {
        if (id !== counting) return;
        const progress = Math.min(1, Math.max(0, (now - start) / duration));
        players.forEach(player => {
            const { baseValue, value } = battles[player];
            setScore(player, { baseValue, value: Math.round(baseValue + (value - baseValue) * progress) });
        });
        if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

export function showTypeAction(winner, loser) {
    setNotes(`${describeAction(winner, loser)}!`);
}

// "Fogos! Você acendeu os lampiões de Força e Armadura." or, when one was the other
// player's, "Fogos! Você acendeu o lampião de Força e tomou o de Armadura."
function getFireworksMessage(winner, lit) {
    if (!lit.length) return `Fogos! Mas os dois lampiões já eram ${winner === 'you' ? 'seus' : `do ${getOpponentName()}`}.`;
    const getVerb = ({ stolen }) => stolen ? 'tomou' : 'acendeu';
    if (lit.length === 2 && lit[0].stolen === lit[1].stolen) {
        return `Fogos! ${getOwner(winner)} ${getVerb(lit[0])} os lampiões de ${lit.map(({ lantern }) => statLabels[lantern]).join(' e ')}.`;
    }
    const verbs = lit.map(({ lantern, stolen }, i) => `${getVerb({ stolen })} o ${i ? '' : 'lampião '}de ${statLabels[lantern]}`);
    return `Fogos! ${getOwner(winner)} ${verbs.join(' e ')}.`;
}

// newWind: where the wind went by itself on a tie, in the mode that has wind.
function getLanternMessage({ winner, stats, lantern, stolen, second, fireworks }, newWind) {
    if (!winner && newWind) return `Empate: nenhum lampião se acende, e o vento anda para ${newWind}.`;
    if (!winner) return 'Empate: nenhum lampião se acende, e o ataque muda de lado.';
    if (fireworks) return getFireworksMessage(winner, [{ lantern, stolen }, second].filter(lit => lit?.lantern));
    const name = statLabels[stats[winner]];
    if (!lantern) return `O lampião de ${name} já era ${winner === 'you' ? 'seu' : `do ${getOpponentName()}`}.`;
    return `${getOwner(winner)} ${stolen ? 'tomou' : 'acendeu'} o lampião de ${name}.`;
}

// How the notes call what each mode adds.
const bonusNames = {
    wind: ['Vento', 'do vento'],
    keepsake: ['Lembrança', 'da lembrança'],
    helpers: ['Ajuda', 'da ajudante'],
    stroll: ['Lugar', 'do lugar'],
    gifts: ['Presente', 'do presente']
};
// In a mode that adds more than one thing.
const mixedBonusNames = ['Bônus', 'de bônus'];

// After showCardNumbers.
export function showDuelResult(result, { mode, wind: newWind }) {
    counting += 1;
    elements.gameLog.replaceChildren();
    elements.roundScore.dataset.winner = result.winner;
    players.forEach(player => setScore(player, result.battles[player]));
    addLog(getLanternMessage(result, newWind));

    // Explains everything that changed a value, without the multipliers: the number
    // on the card and what it became.
    const bonuses = [];
    const [bonusTitle, bonusName] = bonusNames[mode] ?? mixedBonusNames;
    players.forEach(player => {
        const { source, multiplier, baseValue, bonus } = result.battles[player];
        const value = `${statLabels[result.stats[player]]} ${baseValue}`;
        const sum = bonus ? ` ${bonus > 0 ? '+' : '−'}\u00a0${Math.abs(bonus)}` : '';
        const change = `${baseValue} ${multiplier > 1 ? 'subiu' : 'caiu'} para\u00a0${applyMultiplier(baseValue, multiplier)}${sum && `,${sum} ${bonusName}`}`;
        if (source === 'type') {
            const [own, other] = [player, getRival(player)].map(side => result.cards[side].type);
            addLog(`${multiplier > 1 ? describeAction(own, other) : describeAction(other, own)}: ${change}`);
        } else if (source === 'defense') {
            addLog(`Ajuste da defesa: ${change}`);
        } else if (sum) {
            bonuses.push(value + sum);
        }
    });
    if (bonuses.length) addLog(`${bonusTitle}: ${bonuses.join(' e ')}`);
}
