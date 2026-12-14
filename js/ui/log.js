// The round log under the cards.
import { elements } from './dom.js';
import { formatTypes } from '../Type.js';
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
    progressElement.setAttribute('aria-label', `${card.name} gained 1 XP. ${card.xp} of ${EVOLUTION_XP}.`);

    nameElement.classList.add('xp-progress-name');
    nameElement.innerText = `${card.name} XP`;
    valueElement.classList.add('xp-progress-value');
    valueElement.innerText = `${card.xp}/${EVOLUTION_XP}`;

    progressElement.append(nameElement, valueElement);
}

export function resetLog() {
    elements.gameLog.innerHTML = '';
}

export function updateCompareStatsLog({ winner, yourCard, opponentCard, yourStat, opponentStat, yourBattle, opponentBattle }) {
    if (winner === 'you') {
        addLog('You won the round', 'win');
    } else if (winner === 'opponent') {
        addLog('Opponent won the round', 'loss');
    } else {
        addLog('Round tied', 'draw');
    }

    const comparison = addLog('', 'comparison');
    function addScore(owner, stat, value) {
        const side = document.createElement('span');
        const label = document.createElement('span');
        const score = document.createElement('strong');
        label.textContent = owner;
        score.textContent = value;
        side.append(label, score, formatStatLabel(stat));
        comparison.append(side);
    }
    addScore('You', yourStat, yourBattle.value);
    addScore('Opponent', opponentStat, opponentBattle.value);

    // explain every multiplier that changed a value
    [
        [yourBattle, yourCard, opponentCard, yourStat],
        [opponentBattle, opponentCard, yourCard, opponentStat]
    ].forEach(([battle, card, otherCard, stat]) => {
        if (battle.source === 'type') {
            addLog(`${formatTypes(card.types)} vs. ${formatTypes(otherCard.types)} · ${formatStatLabel(stat)} ×${battle.multiplier}`);
        } else if (battle.source === 'defense') {
            addLog(`Pack balance · ${formatStatLabel(stat)} ×${battle.multiplier}`);
        }
    });
}

export function formatStatLabel(stat) {
    return stat.replace(/([a-z])([A-Z])/g, '$1 $2');
}
