// The result of the round: the score between the cards and the notes about it.
import { elements } from './dom.js';
import { formatTypes, formatMultiplier } from '../Type.js';
import { statLabels } from '../Stat.js';
import { EVOLUTION_XP } from '../GameEngine.js';

export function addLog(message, result = '') {
    const logElement = document.createElement('span');
    logElement.classList.add('round-message');
    if (result) {
        logElement.classList.add('round-result', `round-result-${result}`);
    }
    logElement.innerText = message;
    elements.gameLog.append(logElement);
    return logElement;
}

export function addXpProgressLog(card) {
    const progress = Math.min((card.xp / EVOLUTION_XP) * 100, 100);
    const progressElement = addLog('', 'xp');
    const nameElement = document.createElement('span');
    const valueElement = document.createElement('span');

    progressElement.style.setProperty('--xp-progress', `${progress}%`);
    progressElement.setAttribute('aria-label', `${card.name} ganhou 1 XP. ${card.xp} de ${EVOLUTION_XP}.`);

    nameElement.classList.add('xp-progress-name');
    nameElement.innerText = `XP de ${card.name}`;
    valueElement.classList.add('xp-progress-value');
    valueElement.innerText = `${card.xp}/${EVOLUTION_XP}`;

    progressElement.append(nameElement, valueElement);
}

export function resetLog() {
    elements.gameLog.innerHTML = '';
    elements.yourScore.replaceChildren();
    elements.opponentScore.replaceChildren();
    delete elements.roundScore.dataset.winner;
}

// Fills one side of the score, next to the "VS" that is always on the table.
function showScore(side, owner, stat, value) {
    const score = document.createElement('strong');
    const label = document.createElement('span');
    score.textContent = value;
    score.setAttribute('aria-label', `${owner}: ${value}`);
    label.textContent = statLabels[stat];
    side.replaceChildren(score, label);
}

export function showRoundScore({ winner, yourCard, opponentCard, yourStat, opponentStat, yourBattle, opponentBattle }) {
    elements.roundScore.dataset.winner = winner;
    showScore(elements.yourScore, 'Você', yourStat, yourBattle.value);
    showScore(elements.opponentScore, 'Oponente', opponentStat, opponentBattle.value);

    // explain every multiplier that changed a value
    [
        [yourBattle, yourCard, opponentCard, yourStat],
        [opponentBattle, opponentCard, yourCard, opponentStat]
    ].forEach(([battle, card, otherCard, stat]) => {
        if (battle.source === 'type') {
            addLog(`${formatTypes(card.types)} contra ${formatTypes(otherCard.types)}: ${statLabels[stat]}\u00a0×${formatMultiplier(battle.multiplier)}`);
        } else if (battle.source === 'defense') {
            addLog(`Equilíbrio do pacote: ${statLabels[stat]}\u00a0×${formatMultiplier(battle.multiplier)}`);
        }
    });
}
