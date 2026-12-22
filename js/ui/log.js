// The round log under the cards.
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
}

export function updateCompareStatsLog({ winner, yourCard, opponentCard, yourStat, opponentStat, yourBattle, opponentBattle }) {
    if (winner === 'you') {
        addLog('Você venceu a rodada', 'win');
    } else if (winner === 'opponent') {
        addLog('O oponente venceu a rodada', 'loss');
    } else {
        addLog('Rodada empatada', 'draw');
    }

    const comparison = addLog('', 'comparison');
    function addScore(owner, stat, value) {
        const side = document.createElement('span');
        const label = document.createElement('span');
        const score = document.createElement('strong');
        label.textContent = owner;
        score.textContent = value;
        side.append(label, score, statLabels[stat]);
        comparison.append(side);
    }
    addScore('Você', yourStat, yourBattle.value);
    addScore('Oponente', opponentStat, opponentBattle.value);

    // explain every multiplier that changed a value
    [
        [yourBattle, yourCard, opponentCard, yourStat],
        [opponentBattle, opponentCard, yourCard, opponentStat]
    ].forEach(([battle, card, otherCard, stat]) => {
        if (battle.source === 'type') {
            addLog(`${formatTypes(card.types)} contra ${formatTypes(otherCard.types)} · ${statLabels[stat]} ×${formatMultiplier(battle.multiplier)}`);
        } else if (battle.source === 'defense') {
            addLog(`Equilíbrio do pacote · ${statLabels[stat]} ×${formatMultiplier(battle.multiplier)}`);
        }
    });
}
