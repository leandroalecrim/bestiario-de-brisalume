// The middle of the table: the score between the two cards and the notes.
import { elements } from './dom.js';
import { formatTypes, formatMultiplier } from '../Type.js';
import { statLabels } from '../Stat.js';
import { players, getRival } from '../GameEngine.js';

const owners = { you: 'Você', opponent: 'Oponente' };

export function addLog(message) {
    const logElement = document.createElement('span');
    logElement.classList.add('round-message');
    logElement.innerText = message;
    elements.gameLog.append(logElement);
}

export function resetLog() {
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
    score.setAttribute('aria-label', `${owners[player]}: ${value ?? 'ainda escondido'}`);
    label.textContent = statLabels[stat];
    (player === 'you' ? elements.yourScore : elements.opponentScore).replaceChildren(score, label);
}

// The stats of an attack that is still waiting for its answer.
export function showAnnouncedStats(usedStats) {
    players.forEach(player => showScore(player, usedStats[player]));
}

// newWind: where the wind went by itself on a tie, in the mode that has wind.
function getLanternMessage({ winner, stats, lantern, stolen }, newWind) {
    if (!winner && newWind) return `Empate: nenhum lampião se acende, e o vento anda para ${newWind}.`;
    if (!winner) return 'Empate: nenhum lampião se acende, e o ataque muda de lado.';
    const name = statLabels[stats[winner]];
    if (!lantern) return `O lampião de ${name} já era ${winner === 'you' ? 'seu' : 'do oponente'}.`;
    const subject = winner === 'you' ? 'Você' : 'O oponente';
    return `${subject} ${stolen ? 'tomou' : 'acendeu'} o lampião de ${name}.`;
}

export function showDuelResult(result, newWind) {
    elements.gameLog.replaceChildren();
    elements.roundScore.dataset.winner = result.winner;
    players.forEach(player => showScore(player, result.stats[player], result.battles[player].value));
    addLog(getLanternMessage(result, newWind));

    // explain every multiplier and gust of wind that changed a value
    const gusts = [];
    players.forEach(player => {
        const { source, multiplier, baseValue, windBonus } = result.battles[player];
        const value = `${statLabels[result.stats[player]]} ${baseValue}`;
        const gust = windBonus ? ` +\u00a0${windBonus}` : '';
        const change = `${value}\u00a0×\u00a0${formatMultiplier(multiplier)}${gust && `${gust} do vento`}`;
        if (source === 'type') {
            addLog(`${formatTypes(result.cards[player].types)} contra ${formatTypes(result.cards[getRival(player)].types)}: ${change}`);
        } else if (source === 'defense') {
            addLog(`Equilíbrio do pacote: ${change}`);
        } else if (gust) {
            gusts.push(value + gust);
        }
    });
    if (gusts.length) addLog(`Vento: ${gusts.join(' e ')}`);
}
