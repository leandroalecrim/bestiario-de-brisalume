// The middle of the table: the score between the two cards and the notes.
import { t } from '../i18n/language.js';
import { createImage, elements, getLivingArt } from './dom.js';
import { getOpponentName } from './opponent.js';
import { describeAction, getTypeName } from '../Type.js';
import { statLabels, applyMultiplier } from '../Stat.js';
import { isSimpleTable } from './table.js';
import { players, getRival } from '../GameEngine.js';

// Each count of the scores has a number, so a new one or the result stops it.
let counting = 0;

const getOwner = player => player === 'you' ? t('Você') : t('O {opponent}', { opponent: getOpponentName() });

export function addLog(message) {
    const logElement = document.createElement('span');
    logElement.classList.add('round-message');
    logElement.innerText = message;
    elements.gameLog.append(logElement);
}

// On the phones the notes have a fixed space, so the table doesn't move: the long ones get
// smaller letters until they fit.
const SHRINK_STEP = 0.04;
const SMALLEST_NOTES = 0.7;

function fitNotes() {
    const notes = [...elements.gameLog.children];
    notes.forEach(note => note.style.removeProperty('font-size'));
    if (!notes.length) return;
    const sizes = notes.map(note => parseFloat(getComputedStyle(note).fontSize));
    const isTooTall = () => {
        const { top, bottom } = elements.gameLog.getBoundingClientRect();
        return notes[0].getBoundingClientRect().top < top - 1 || notes.at(-1).getBoundingClientRect().bottom > bottom + 1;
    };
    for (let scale = 1 - SHRINK_STEP; scale >= SMALLEST_NOTES && isTooTall(); scale -= SHRINK_STEP) {
        notes.forEach((note, i) => note.style.fontSize = `${sizes[i] * scale}px`);
    }
}

// Runs before the page is drawn, whoever changed the notes.
new MutationObserver(fitNotes).observe(elements.gameLog, { childList: true });
window.addEventListener('resize', fitNotes);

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

// The bar under each number, to compare the two at a glance. Numbers go up to 99, or half as
// much again with the element; the few that a bonus takes further fill the bar.
const FULL_BAR = 150;
const getBarSize = value => `${Math.min(100, value / FULL_BAR * 100)}%`;

function createBar(value) {
    const bar = document.createElement('span');
    bar.className = 'score-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.setProperty('--base', getBarSize(value));
    bar.style.setProperty('--value', getBarSize(value));
    return bar;
}

const getScoreSide = player => player === 'you' ? elements.yourScore : elements.opponentScore;

// Fills one side of the score, next to the "VS" that is always on the table.
function showScore(player, stat, value) {
    const score = document.createElement('strong');
    const label = document.createElement('span');
    score.textContent = value ?? '?';
    score.setAttribute('aria-label', `${getOwner(player)}: ${value ?? t('ainda escondido')}`);
    label.textContent = statLabels[stat];
    getScoreSide(player).replaceChildren(score, label);
    if (typeof value === 'number') getScoreSide(player).append(createBar(value));
}

// The stats of an attack that is still waiting for its answer.
export function showAnnouncedStats(usedStats) {
    players.forEach(player => showScore(player, usedStats[player]));
}

// The number of a card that was seen before the duel.
export function showSpiedNumber(stat, value) {
    showScore('opponent', stat, value);
}

// The numbers printed on the cards, before anything changes them.
export function showCardNumbers({ stats, battles }) {
    elements.gameLog.replaceChildren();
    players.forEach(player => showScore(player, stats[player], battles[player].baseValue));
}

function setScore(player, { value, baseValue }) {
    const side = getScoreSide(player);
    const score = side.firstElementChild;
    // The element that changed the number may be beside it.
    score.firstChild.data = value;
    side.querySelector('.score-bar').style.setProperty('--value', getBarSize(value));
    score.setAttribute('aria-label', `${getOwner(player)}: ${value}`);
    if (value !== baseValue) score.dataset.change = value > baseValue ? 'up' : 'down';
}

// Leaves the element that changes a number beside it. type: the strong one.
export function markScoreElement(player, type) {
    const score = getScoreSide(player).firstElementChild;
    if (!score.querySelector('img')) score.append(createImage(getLivingArt('elementos', type.toLowerCase()), 'score-element'));
}

// The number after the element and before the bonuses, which come later.
export const getElementValue = ({ source, multiplier, baseValue }) => source === 'type' ? applyMultiplier(baseValue, multiplier) : baseValue;

// Takes the scores from one number to another. getFrom and getTo: of a battle.
export function countScores({ battles }, duration, getFrom, getTo) {
    const id = ++counting;
    const start = performance.now();
    const step = now => {
        if (id !== counting) return;
        const progress = Math.min(1, Math.max(0, (now - start) / duration));
        players.forEach(player => {
            const { baseValue } = battles[player];
            const [from, to] = [getFrom, getTo].map(get => get(battles[player]));
            setScore(player, { baseValue, value: Math.round(from + (to - from) * progress) });
        });
        if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

// Two creatures of the same element have nothing to trade.
export const hasTradedCostumes = ({ costumes, elements }) => costumes && elements.you !== elements.opponent;

export function showCostumes() {
    setNotes(t('As criaturas trocaram de fantasia!'));
}

// stat: the one whose number the element changes. isRise: whether it goes up.
export function showTypeAction(winner, loser, stat, isRise) {
    const values = { stat: statLabels[stat] };
    setNotes(t('{action}!', { action: describeAction(winner, loser) }), isRise ? t('{stat} sobe!', values) : t('{stat} cai!', values));
}

// "Fogos! Você acendeu os lampiões de Força e Armadura." or, when one was the other
// player's, "Fogos! Você acendeu o lampião de Força e tomou o de Armadura."
function getFireworksMessage(winner, lit) {
    if (!lit.length) return winner === 'you' ? t('Fogos! Mas os dois lampiões já eram seus.')
        : t('Fogos! Mas os dois lampiões já eram do {opponent}.', { opponent: getOpponentName() });
    const [first, second] = lit.map(({ lantern }) => statLabels[lantern]);
    const values = { opponent: getOpponentName(), first, second };
    // Both ways of each sentence, because in some languages the verb changes with who did it.
    const [yours, theirs] = {
        'false': [t('Fogos! Você acendeu o lampião de {first}.', values), t('Fogos! O {opponent} acendeu o lampião de {first}.', values)],
        'true': [t('Fogos! Você tomou o lampião de {first}.', values), t('Fogos! O {opponent} tomou o lampião de {first}.', values)],
        'false,false': [t('Fogos! Você acendeu os lampiões de {first} e {second}.', values), t('Fogos! O {opponent} acendeu os lampiões de {first} e {second}.', values)],
        'true,true': [t('Fogos! Você tomou os lampiões de {first} e {second}.', values), t('Fogos! O {opponent} tomou os lampiões de {first} e {second}.', values)],
        'false,true': [t('Fogos! Você acendeu o lampião de {first} e tomou o de {second}.', values), t('Fogos! O {opponent} acendeu o lampião de {first} e tomou o de {second}.', values)],
        'true,false': [t('Fogos! Você tomou o lampião de {first} e acendeu o de {second}.', values), t('Fogos! O {opponent} tomou o lampião de {first} e acendeu o de {second}.', values)]
    }[lit.map(({ stolen }) => Boolean(stolen))];
    return winner === 'you' ? yours : theirs;
}

// game.wind: where the wind went by itself on a tie, in the mode that has wind.
function getLanternMessage({ winner, stats, lantern, stolen, second, fireworks, covered }, { wind: newWind, lanterns }) {
    if (!winner && newWind) return t('Empate! O vento anda para {type}.', { type: getTypeName(newWind) });
    if (!winner) return t('Empate! O ataque muda de lado.');
    if (covered) return t('O guarda-chuva do Vovô Toró protegeu os lampiões!');
    if (fireworks) return getFireworksMessage(winner, [{ lantern, stolen }, second].filter(lit => lit?.lantern));
    const name = statLabels[stats[winner]];
    if (!lantern && lanterns[stats[winner]].owner !== winner) return t('O lampião de {name} não muda mais de dono.', { name });
    if (!lantern) return winner === 'you' ? t('O lampião de {name} já era seu.', { name })
        : t('O lampião de {name} já era do {opponent}.', { name, opponent: getOpponentName() });
    const values = { name, opponent: getOpponentName() };
    if (winner === 'you') return stolen ? t('Você tomou o lampião de {name}.', values) : t('Você acendeu o lampião de {name}.', values);
    return stolen ? t('O {opponent} tomou o lampião de {name}.', values) : t('O {opponent} acendeu o lampião de {name}.', values);
}

// How the notes call what each mode adds.
const bonusNames = {
    wind: [t('Vento'), t('do vento')],
    keepsake: [t('Lembrança'), t('da lembrança')],
    helpers: [t('Ajuda'), t('da ajudante')],
    stroll: [t('Lugar'), t('do lugar')],
    gifts: [t('Presente'), t('do presente')],
    sparks: [t('Faíscas'), t('das faíscas')]
};
// In a mode that adds more than one thing, or with a snack from the neighbour.
const mixedBonusNames = [t('Bônus'), t('de bônus')];

// After showCardNumbers.
// game: already with the duel settled.
export function showDuelResult(result, game) {
    counting += 1;
    elements.gameLog.replaceChildren();
    elements.roundScore.dataset.winner = result.winner;
    players.forEach(player => setScore(player, result.battles[player]));
    addLog(getLanternMessage(result, game));
    if (hasTradedCostumes(result)) addLog(t('As criaturas trocaram de fantasia.'));
    if (result.secured) addLog(t('Com a música, ele fica com o dono até o fim.'));
    if (game.isDecidedBySparks) {
        addLog(game.outcome === 'win' ? t('Lampiões iguais! Você guardou mais faíscas e venceu.')
            : t('Lampiões iguais! O {opponent} guardou mais faíscas e venceu.', { opponent: getOpponentName() }));
        // How the game ended matters more than the numbers, and both don't fit on a phone.
        return;
    }

    // Explains everything that changed a value, without the multipliers: the number
    // on the card and what it became.
    const bonuses = [];
    const [bonusTitle, bonusName] = (!result.snacked && bonusNames[game.mode]) || mixedBonusNames;
    players.forEach(player => {
        const { source, multiplier, baseValue, bonus } = result.battles[player];
        const value = `${statLabels[result.stats[player]]} ${baseValue}`;
        const sum = bonus ? ` ${bonus > 0 ? '+' : '−'}\u00a0${Math.abs(bonus)}` : '';
        const numbers = { before: baseValue, after: applyMultiplier(baseValue, multiplier) };
        const change = `${multiplier > 1 ? t('{before} subiu para\u00a0{after}', numbers) : t('{before} caiu para\u00a0{after}', numbers)}${sum && `,${sum} ${bonusName}`}`;
        if (source === 'type') {
            const [own, other] = [player, getRival(player)].map(side => result.elements[side]);
            // The numbers were just seen changing.
            if (isSimpleTable(game) && !sum) addLog(t('{action}!', { action: multiplier > 1 ? describeAction(own, other) : describeAction(other, own) }));
            else addLog(t('{title}: {text}', { title: multiplier > 1 ? describeAction(own, other) : describeAction(other, own), text: change }));
        } else if (source === 'defense') {
            addLog(t('Ajuste da defesa: {change}', { change }));
        } else if (sum) {
            bonuses.push(value + sum);
        }
    });
    if (bonuses.length) addLog(t('{title}: {text}', { title: bonusTitle, text: bonuses.join(` ${t('e')} `) }));
}
