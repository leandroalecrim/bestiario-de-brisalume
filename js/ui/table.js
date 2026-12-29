// The table: the lanterns, the two cards of the duel and your hand.
import { t } from '../i18n/language.js';
import { createIcon, createStatIcon, createUse, elements, getElement, getLivingArt, getLivingImage, prefersReducedMotion } from './dom.js';
import { playEffect } from './sound.js';
import { getOpponentName } from './opponent.js';
import { arrangeHand, bringForwardAny, leaveFan } from './hand.js';
import { addTip, addTypeTip, createElement as createNode } from './typeTip.js';
import { getHintByType, getHintMatchup, getMatchup, getTypeHint, getTypeName, formatTypes } from '../Type.js';
import { statLabels, statMeanings, getStatValue, getOpponentStat } from '../Stat.js';
import { getSparkBonus } from '../Sparks.js';
import { hasRule } from '../Modes.js';
import { getWindOptions } from '../Wind.js';
import { PLACE_BONUS, getHinderedElement, getPlace } from '../Places.js';
import { getRival, players } from '../GameEngine.js';

const LANTERN_BOX = '0 0 16 20';
const NOTE_BOX = '0 0 12 14';
const LOCK_BOX = '0 0 10 12';
const SPARK_BOX = '0 0 9 9';
const matchupLabels = { strong: t('Forte'), weak: t('Fraco') };
const lanternOwners = { you: t('Seu'), opponent: t('Rival') };
const getElementImage = type => `img/elementos/${type.toLowerCase()}.png`;
const getCardElement = player => player === 'you' ? elements.yourCard : elements.opponentCard;

function createElement(tag, className = '', text = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function createImage(src) {
    const image = document.createElement('img');
    image.src = src;
    image.alt = '';
    return image;
}

export function renderTypeIcons(container, card) {
    container.replaceChildren(...card.types.map(type => createImage(getElementImage(type))));
}

// The element of a card, as a button that opens its tip.
function createTypeButton(className, types, label) {
    const button = createElement('button', `type-button ${className}`);
    button.type = 'button';
    button.setAttribute('aria-label', t('{label}: vantagens e desvantagens', { label }));
    addTypeTip(button, types);
    return button;
}

// Against the easy opponent the table shows less at a time.
export const isSimpleTable = game => game.difficulty === 'easy';

export function hideContinueButton() {
    elements.continueButton.hidden = true;
}

export function showContinueButton(label) {
    elements.continueButton.hidden = false;
    elements.continueButton.innerText = label;
    elements.continueButton.focus({ preventScroll: true });
}

// The states of the table where nobody chooses: the ground keeps the colour of who chose last.
const resultStates = ['resolving', 'won', 'lost', 'tied'];

// The colour of the ground while the opponent chooses: the one of the element of the rival, in
// the journey, or the same for all the opponents of the menu.
export function setRivalColor(type = '') {
    document.body.dataset.rival = type;
}

export function updateTurnMessage(state) {
    if (!resultStates.includes(state)) document.body.dataset.chooser = state === 'opponent' ? 'opponent' : 'you';
    const messages = {
        lesson: t('Partida guiada'),
        attack: t('Sua vez de atacar'),
        answer: t('Sua vez de responder'),
        wind: t('Escolha o vento'),
        keepsake: t('Deixe a lembrança'),
        gift: t('Escolha o presente'),
        helper: t('Escolha a ajudante'),
        opponent: t('O {opponent} está escolhendo...', { opponent: getOpponentName() }),
        resolving: t('Revelando a carta...'),
        won: t('Duelo vencido'),
        lost: t('Duelo perdido'),
        tied: t('Duelo empatado')
    };

    elements.turnMessage.dataset.state = state;
    elements.turnMessage.innerText = messages[state] || '';
}

// Lanterns
const lanternHints = {
    you: () => t('Este é seu! Defenda: o {opponent} pode tomar.', { opponent: getOpponentName() }),
    opponent: stat => t('Este é do {opponent}. Vença com {stat} para tomar!', { opponent: getOpponentName(), stat: statLabels[stat] }),
    none: stat => t('Está apagado. Vença com {stat} para acender!', { stat: statLabels[stat] })
};

// With music, what matters about a lantern is who keeps it until the end.
const safeHints = {
    you: () => t('Este é seu até o fim da partida!'),
    opponent: () => t('Este é do {opponent} até o fim da partida.', { opponent: getOpponentName() })
};
const getSongHint = stat => t('A banda toca {stat}. Quem vencer com esse poder fica com este lampião até o fim.', { stat: statLabels[stat] });

function getLanternHint(stat, { owner, safe, song }) {
    if (safe !== undefined) return safeHints[owner]();
    return song !== undefined ? getSongHint(stat) : lanternHints[owner](stat);
}

const createStatName = stat => createNode('span', 'tip-stat', createStatIcon(stat), statLabels[stat]);

function createLanternTip(stat, state) {
    return createNode('div', 'lantern-tip',
        createNode('p', 'type-tip-title', createStatName(stat)),
        createNode('p', '', statMeanings[stat]),
        createNode('p', 'lantern-tip-facing', createStatName(stat), ` ${t('contra')} `, createStatName(getOpponentStat(stat))),
        createNode('p', 'lantern-tip-hint', getLanternHint(stat, state)));
}

// The drawing of the power is inside the glass.
function drawLantern(stat) {
    const icon = createIcon('big-lantern', 'lantern-art', LANTERN_BOX);
    const power = createUse(stat, 'translate(4 7)');
    power.setAttribute('class', 'lantern-power');
    icon.append(power);
    return icon;
}

// The lantern opens its tip.
function createLantern(stat) {
    const lantern = createElement('li', 'lantern');
    lantern.dataset.stat = stat;
    const button = createElement('button', 'lantern-button');
    button.type = 'button';
    button.append(drawLantern(stat), createElement('span', 'lantern-name', statLabels[stat]), createElement('span', 'lantern-owner'),
        createIcon('note', 'lantern-song', NOTE_BOX), createIcon('lock', 'lantern-lock', LOCK_BOX));
    addTip(button, () => createLanternTip(stat, lantern.dataset));
    lantern.append(button);
    return lantern;
}

const getLanterns = () => [...elements.lanterns.children];
export const getLantern = stat => getLanterns().find(lantern => lantern.dataset.stat === stat);

// Health and Agility call attention to themselves while they are new.
export function markNewPowers(isNew) {
    elements.table.toggleAttribute('data-new-powers', isNew);
}

// The two lanterns that the village just got, for the dialog that presents them.
export function createNewLanterns() {
    const picture = createElement('span', 'new-lanterns');
    ['Health', 'Agility'].forEach(stat => {
        const lantern = createElement('span', 'lantern');
        lantern.dataset.owner = 'you';
        lantern.append(drawLantern(stat), createElement('span', 'lantern-name', statLabels[stat]));
        picture.append(lantern);
    });
    return picture;
}

// The small lanterns beside the name of a player: one for each it needs to win.
function showGoal(element, player, lit, goal) {
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', t('{lit} de {goal} lampiões', { lit, goal }));
    element.replaceChildren(...Array.from({ length: goal }, (_, i) => {
        const icon = createIcon('lantern', 'goal-lantern', LANTERN_BOX);
        if (i < lit) icon.dataset.owner = player;
        // Only one to go
        else if (lit === goal - 1) icon.classList.add('last');
        return icon;
    }));
}

// The lanterns that each player lights by winning the duel. usedStats: { you, opponent }
export function showLanternsInPlay(usedStats) {
    getLanterns().forEach(lantern => {
        const candidates = players.filter(player => usedStats[player] === lantern.dataset.stat);
        if (candidates.length) lantern.dataset.play = candidates.length > 1 ? 'both' : candidates[0];
        else delete lantern.dataset.play;
    });
}

// Shows where the lantern of a stat is while the mouse or the keyboard is over it.
function pointLantern(stat) {
    getLanterns().forEach(lantern => lantern.classList.toggle('pointed', lantern.dataset.stat === stat));
}

export function setupLanternPointer() {
    ['pointerover', 'focusin'].forEach(type => elements.hand.addEventListener(type, event => {
        if (event.pointerType !== 'touch') pointLantern(event.target.closest('.stat:enabled')?.dataset.stat);
    }));
    ['pointerleave', 'focusout', 'click'].forEach(type => elements.hand.addEventListener(type, () => pointLantern(null)));
}

// changedStats: the lanterns that were just lit or taken, to call attention to them.
export function updateLanterns(game, changedStats = []) {
    if (elements.lanterns.children.length !== game.powers.length) elements.lanterns.replaceChildren(...game.powers.map(createLantern));
    elements.table.toggleAttribute('data-basic-game', game.basic);
    getLanterns().forEach(lantern => {
        const { stat } = lantern.dataset;
        const owner = game.lanterns[stat]?.owner;
        lantern.dataset.owner = owner ?? 'none';
        // Set only while it's true, so the styles and the tip can just look for them.
        lantern.toggleAttribute('data-safe', !!game.lanterns[stat]?.safe);
        lantern.classList.toggle('changed', changedStats.includes(stat));
        lantern.classList.remove('already');
        delete lantern.dataset.play;
        lantern.querySelector('.lantern-owner').innerText = lanternOwners[owner] ?? t('Apagado');
    });
    // The fireworks can light one more than needed.
    const countShown = player => Math.min(game.countLanterns(player), game.goal);
    showGoal(elements.yourLanterns, 'you', countShown('you'), game.goal);
    showGoal(elements.opponentLanterns, 'opponent', countShown('opponent'), game.goal);
}

// Sparks
// What each player still has, without the ones it spends in this duel. spent: { you, opponent }
export function updateSparks(game, spent = {}) {
    [['you', elements.yourSparks], ['opponent', elements.opponentSparks]].forEach(([player, element]) => {
        const left = game.sparks[player] - (spent[player] ?? 0);
        element.hidden = !hasRule(game.mode, 'sparks');
        element.setAttribute('aria-label', t('{title}: {text}', { title: t('Faíscas'), text: left }));
        element.dataset.left = left;
        element.replaceChildren(createIcon('spark', 'spark', SPARK_BOX), `${left}`);
    });
}

export function hideSparkPicker() {
    elements.sparkPicker.hidden = true;
}

// How many sparks go to this duel, with a button to spend one more and another to take
// it back. left: how many you have, the chosen ones included.
export function showSparkPicker(spent, left, onChange) {
    const [returnButton, spendButton] = elements.sparkPicker.querySelectorAll('button');
    const values = { count: spent, bonus: getSparkBonus(spent) };
    elements.sparkPicker.hidden = false;
    elements.sparkPicker.dataset.spent = spent;
    const text = !spent ? t('Gastar faíscas?') : spent === 1 ? t('1 faísca: +{bonus}', values) : t('{count} faíscas: +{bonus}', values);
    const choice = getElement('spark-choice');
    choice.setAttribute('aria-label', text);
    // On a phone, only the number fits beside the button of the neighbour.
    choice.replaceChildren(createIcon('spark', 'spark', SPARK_BOX), createElement('span', 'spark-text', text),
        createElement('span', 'spark-number', `+${values.bonus}`));
    returnButton.disabled = !spent;
    spendButton.disabled = spent === left;
    returnButton.onclick = () => onChange(spent - 1);
    spendButton.onclick = () => onChange(spent + 1);
}

// The sparks spent on a card of the duel. Both players see them.
function createSparkMark(spent) {
    const mark = createElement('span', 'duel-sparks');
    mark.append(createIcon('spark', 'spark', SPARK_BOX), `+${getSparkBonus(spent)}`);
    return mark;
}

// Wind
export function updateWind(game) {
    const { wind } = game;
    const vane = elements.wind.querySelector('.wind-vane');
    elements.wind.hidden = !wind;
    if (!wind || elements.wind.dataset.type === wind) return;
    elements.wind.dataset.type = wind;
    const label = t('Vento em {type}', { type: getTypeName(wind) });
    elements.wind.setAttribute('aria-label', label);
    elements.wind.querySelector('.wind-name').innerText = label;
    // A new icon starts the turning animation again.
    vane.replaceWith(createElement('span', 'wind-vane'));
    elements.wind.querySelector('.wind-vane').append(createImage(getElementImage(wind)));
}

// Place and event
// The strip above the duel, and the picture that is its ground. isHot calls attention to it.
function showScene(image, name, effects, next, isHot = false) {
    elements.table.dataset.scene = isHot ? 'hot' : 'calm';
    elements.table.style.setProperty('--place', `url("${new URL(image, document.baseURI)}")`);
    elements.place.hidden = false;
    getElement('place-name').innerText = name;
    getElement('place-effects').replaceChildren(...effects);
    getElement('next-place').innerText = next;
}

// The band plays in the square, and the strip says for which lantern.
function showSong(game) {
    const name = t('Música: {stat}', { stat: statLabels[game.song] });
    const next = game.nextSong ? `${formatWait(game.duelsInSong)}: ${statLabels[game.nextSong]}` : '';
    showScene('img/lugares/coreto.png', name, [createIcon('note', 'place-note', NOTE_BOX)], next);
}

const formatWait = duels => duels === 1 ? t('Em 1 duelo') : t('Em {duels} duelos', { duels });

function showEvent(event, { countdown, duelsToSwap, duelsToCostumes }) {
    const image = `img/eventos/${event.id}.png`;
    if (countdown === 0) showScene(image, t('Fogos!'), [], t('Quem vencer acende 2 lampiões'), true);
    else if (countdown) showScene(image, `${countdown}...`, [], t('{wait}: fogos', { wait: formatWait(countdown) }));
    else if (duelsToCostumes === 0) showScene(image, t('Fantasias trocadas!'), [], t('O fraco fica forte'), true);
    else if (duelsToCostumes) showScene(image, event.name, [], t('{wait}: troca de fantasias', { wait: formatWait(duelsToCostumes) }));
    else if (duelsToSwap) showScene(image, event.name, [], t('{wait}: troca de presentes', { wait: formatWait(duelsToSwap) }));
    else showScene(image, event.name, [], '');
}

// Called before a duel, so the place only changes after the result was seen. event: the
// one the game belongs to, or null.
export function updateScene(game, event) {
    getLanterns().forEach(lantern => lantern.toggleAttribute('data-song', game.song === lantern.dataset.stat));
    elements.table.toggleAttribute('data-costumes', game.duelsToCostumes === 0);
    const place = getPlace(game.place);
    if (event) return showEvent(event, game);
    if (game.song) return showSong(game);
    if (!place) {
        elements.place.hidden = true;
        delete elements.table.dataset.scene;
        elements.table.style.removeProperty('--place');
        return;
    }
    const createEffect = (type, sign, label) => {
        const effect = createElement('span', 'place-effect');
        const icon = createImage(getElementImage(type));
        icon.alt = getTypeName(type);
        effect.dataset.sign = label;
        effect.append(icon, `${sign}${PLACE_BONUS}`);
        return effect;
    };
    const next = getPlace(game.nextPlace);
    const effects = [createEffect(place.element, '+', 'more'), createEffect(getHinderedElement(place), '−', 'less')];
    showScene(`img/lugares/${place.id}.png`, place.name, effects, next ? t('{title}: {text}', { title: formatWait(game.duelsInPlace), text: next.name }) : '');
}

export function hideWindOptions() {
    elements.windOptions.hidden = true;
}

// One button for each place the wind can go, in the order of the circle.
export function showWindOptions(wind, onChoose) {
    const labels = [t('Volta para'), t('Fica em'), t('Avança para')];
    elements.windOptions.hidden = false;
    elements.windOptions.replaceChildren(...getWindOptions(wind).map((type, i) => {
        const button = createElement('button', 'primary-action');
        button.type = 'button';
        button.append(createElement('small', '', labels[i]), createImage(getElementImage(type)), ` ${getTypeName(type)}`);
        button.addEventListener('click', () => onChoose(type));
        return button;
    }));
    elements.windOptions.children[1].focus({ preventScroll: true });
}

// Duel
// The helper of a duel is a small picture over the card it helps.
function createHelperMark(helper) {
    const mark = createElement('span', 'duel-helper');
    const image = createImage(getLivingImage(helper));
    image.alt = t('Ajudante: {creature}', { creature: helper.label });
    mark.append(image);
    return mark;
}

function createDuelType(types) {
    const type = createTypeButton('duel-type', types, formatTypes(types));
    const icons = createElement('span', 'type-icons');
    renderTypeIcons(icons, { types });
    type.append(icons, formatTypes(types));
    return type;
}

function fillDuelCard(element, card, helper, sparks) {
    const type = createDuelType(card.types);
    element.dataset.type = card.type;
    element.dataset.face = 'up';
    element.replaceChildren(createElement('strong', 'duel-name', card.label), createImage(getLivingImage(card)), type);
    if (helper) element.append(createHelperMark(helper));
    if (sparks) element.append(createSparkMark(sparks));
}

// Shows the element a creature got with the costume of the other. From here on the
// elements work as usual, so the tips don't warn about the trade anymore.
export function dressDuelCard(player, type) {
    const element = getCardElement(player);
    element.dataset.type = type;
    element.querySelector('.duel-type').replaceWith(createDuelType([type]));
    delete elements.table.dataset.costumes;
}

export function showDuelCard(player, card, helper = null, sparks = 0) {
    const element = getCardElement(player);
    fillDuelCard(element, card, helper, sparks);
    element.classList.add('arriving');
}

// The back of a card shows only the hint of its element.
export function showHiddenCard(player, card, helper = null, sparks = 0) {
    const element = getCardElement(player);
    const hint = getTypeHint(card.types);
    const options = [...new Set(card.types.flatMap(getHintByType))];
    const type = createTypeButton('duel-type', options, hint);
    const pictures = createElement('span', 'duel-hint');
    pictures.append(...options.map(option => createImage(getLivingArt('elementos', option.toLowerCase()))));
    type.append(hint);
    delete element.dataset.type;
    element.dataset.face = 'down';
    element.classList.add('arriving');
    element.replaceChildren(createElement('strong', 'duel-name', '???'), pictures, type);
    if (helper) element.append(createHelperMark(helper));
    if (sparks) element.append(createSparkMark(sparks));
}

// The spyglass shows the opponent's card before you answer.
export function showSpiedCard(card, helper, sparks = 0) {
    fillDuelCard(elements.opponentCard, card, helper, sparks);
}

export function clearDuelCards() {
    [elements.yourCard, elements.opponentCard].forEach(element => {
        element.className = 'duel-card';
        element.dataset.face = 'empty';
        delete element.dataset.type;
        element.replaceChildren();
    });
}

// Turns the opponent's card over. schedule runs a callback later and is
// cancelled with the game's other timers.
export function revealOpponentCard(card, helper, sparks, schedule, onRevealed) {
    const element = elements.opponentCard;
    // You already saw it with the spyglass.
    if (element.dataset.face === 'up') return onRevealed();
    const halfFlipDuration = prefersReducedMotion() ? 0 : 300;

    updateTurnMessage('resolving');
    element.classList.remove('arriving');
    element.classList.add('card-flipping');
    playEffect('flipCard');
    schedule(() => fillDuelCard(element, card, helper, sparks), halfFlipDuration);
    schedule(() => {
        element.classList.remove('card-flipping');
        onRevealed();
    }, halfFlipDuration * 2);
}

export function markDuelWinner(winner) {
    elements.yourCard.classList.add(winner === 'you' ? 'winner' : 'loser');
    elements.opponentCard.classList.add(winner === 'opponent' ? 'winner' : 'loser');
}

// Hand
// bonus: what a keepsake, the chosen helper or the sparks add to the stat.
function createStatButton(card, stat, { owner, bonus, isBest, isAsked, onChoose }) {
    const button = createElement('button', 'stat');
    const mark = createElement('span', 'stat-lantern');
    const value = createElement('span', 'stat-value', getStatValue(card, stat));
    if (bonus) value.append(createElement('small', 'stat-bonus', `+${bonus}`));
    if (owner) {
        mark.dataset.owner = owner;
        mark.append(createIcon('lantern', '', LANTERN_BOX));
    }
    button.type = 'button';
    button.dataset.stat = stat;
    button.classList.toggle('best', isBest);
    button.classList.toggle('asked', isAsked);
    button.disabled = !onChoose;
    const parts = [card.label, `${statLabels[stat]} ${getStatValue(card, stat)}${bonus ? ` ${t('mais {amount}', { amount: bonus })}` : ''}`];
    if (owner) parts.push(owner === 'you' ? t('lampião seu') : t('lampião do {opponent}', { opponent: getOpponentName() }));
    button.setAttribute('aria-label', parts.join(', '));
    button.append(createStatIcon(stat), createElement('span', 'stat-name', statLabels[stat]), mark, value);
    if (onChoose) button.addEventListener('click', () => onChoose(card, stat));
    return button;
}

// Whether the element of a card is strong or weak against the face-down one, by its hint.
function createMatchupMark(matchup) {
    const mark = createElement('span', 'matchup-mark', matchupLabels[matchup]);
    mark.dataset.kind = matchup;
    return mark;
}

// Shown on a card at the side of the fan (hand.js): brings it to the front. When
// you answer, it says the value that counts, so you can compare the cards.
function createTurnButton(card, answerStat, matchup) {
    const button = createElement('button', 'hand-turn');
    const tag = createElement('span', 'hand-turn-tag');
    button.type = 'button';
    button.setAttribute('aria-label', `${t('Ver {creature}', { creature: card.label })}${answerStat ? `, ${statLabels[answerStat]} ${getStatValue(card, answerStat)}` : ''}${matchup ? `, ${matchupLabels[matchup]}` : ''}`);
    renderTypeIcons(tag, card);
    if (answerStat) tag.append(createElement('strong', '', getStatValue(card, answerStat)));
    if (matchup) tag.append(createMatchupMark(matchup));
    button.append(tag);
    return button;
}

// The highest number of a card among the lanterns that can still become yours.
function getBestStat(game, card, getShown) {
    const open = game.powers.filter(stat => game.lanterns[stat]?.owner !== 'you' && !game.lanterns[stat]?.safe);
    return open.reduce((best, stat) => best && getShown(best) >= getShown(stat) ? best : stat, null);
}

// Stamps the cards of the duel, as in the hand, when the element changes a number.
export function markDuelElements(strong) {
    [['strong', getCardElement(strong)], ['weak', getCardElement(getRival(strong))]].forEach(([matchup, element]) => {
        if (!element.querySelector('.matchup-mark')) element.append(createMatchupMark(matchup));
    });
}

// The cards already seen in the hand; the others come in with an animation.
let shownCards = [];

// While you attack every stat can be chosen; while you answer, only the one
// that faces the announced stat. With onPick you choose a whole creature, among
// the ones in picks. Without either the hand just waits. With showBest, each card points at
// its best number while you attack.
export function renderHand(game, { onChoose = null, helper = null, sparks = 0, picks = [], pickLabel = '', onPick, showBest = false } = {}) {
    const answerStat = game.attack && game.attacker === 'opponent' ? getOpponentStat(game.attack.stat) : null;
    // The spyglass sees the card, not only its hint.
    const getRivalMatchup = game.isNeighborHelping('spyglass') ? getMatchup : getHintMatchup;
    elements.hand.dataset.mode = onPick ? 'pick' : !onChoose ? 'wait' : answerStat ? 'answer' : 'attack';
    elements.hand.replaceChildren(...game.hands.you.map(card => {
        const element = createElement('article', 'hand-card');
        const label = createElement('h3', 'creature-label');
        const icons = createElement('span', 'type-icons');
        const options = createElement('div', 'stat-options');
        const type = createTypeButton('', card.types, formatTypes(card.types));
        renderTypeIcons(type, card);
        icons.append(type);
        const elementBonus = game.getElementBonus(card);
        if (elementBonus) {
            const amount = Math.abs(elementBonus);
            const change = elementBonus > 0 ? t('mais {amount}', { amount }) : t('menos {amount}', { amount });
            const source = game.wind ? t('do vento') : game.place ? t('do lugar') : t('do presente');
            const badge = createElement('span', 'element-bonus', `${elementBonus > 0 ? '+' : '−'}${amount}`);
            badge.dataset.sign = elementBonus > 0 ? 'more' : 'less';
            badge.setAttribute('aria-label', `${change} ${source}`);
            icons.prepend(badge);
        }
        label.append(createElement('span', '', card.label), icons);
        const getBonus = stat => card === helper ? 0 : game.getShownBonus(card, stat, ...(answerStat && stat !== answerStat ? [] : [helper, sparks]));
        const best = showBest && onChoose && !answerStat && card !== helper ? getBestStat(game, card, stat => getStatValue(card, stat) + getBonus(stat)) : null;
        options.classList.toggle('single', isSimpleTable(game) && !!answerStat);
        options.append(...game.powers.map(stat => createStatButton(card, stat, {
            owner: game.lanterns[stat]?.owner,
            bonus: getBonus(stat),
            isBest: stat === best,
            isAsked: stat === answerStat,
            onChoose: card !== helper && (!answerStat || stat === answerStat) ? onChoose : null
        })));
        element.dataset.type = card.type;
        element.dataset.card = card.name;
        element.classList.toggle('dealt', !shownCards.includes(card));
        element.append(label, createImage(getLivingImage(card)), options);
        const matchup = answerStat && !onPick && card !== helper ? getRivalMatchup(card.types, game.attack.card.types, game.duelsToCostumes === 0) : null;
        if (matchup) element.append(createMatchupMark(matchup));
        if (card === helper) {
            element.classList.add('helping');
            element.append(createElement('span', 'hand-note', t('Ajudante')));
        }
        if (picks.includes(card)) {
            const pick = createElement('button', 'hand-pick');
            pick.type = 'button';
            pick.setAttribute('aria-label', `${pickLabel} ${card.label}`);
            pick.append(createElement('span', 'hand-note', pickLabel));
            pick.addEventListener('click', () => onPick(card));
            element.append(pick);
        }
        element.append(createTurnButton(card, answerStat, matchup));
        return element;
    }));
    shownCards = [...game.hands.you];
    arrangeHand();
    // The card in front may be one that can't be chosen now.
    if (onPick || onChoose) bringForwardAny(onPick ? picks : game.hands.you.filter(card => card !== helper));
    // The control that had the focus is gone; the keyboard goes on from the hand.
    if (document.activeElement === document.body) elements.hand.focus({ preventScroll: true });
    const [left, rivalLeft] = [game.countCards('you'), game.countCards('opponent')];
    // How many are left matters only near the end.
    elements.cardsLeft.classList.toggle('quiet', isSimpleTable(game) && Math.min(left, rivalLeft) > 3);
    // Helpers can leave one player with fewer cards.
    elements.cardsLeft.innerText = left !== rivalLeft ? t('Cartas: você {left}, {opponent} {rivalLeft}', { left, opponent: getOpponentName(), rivalLeft }) : left === 1 ? t('Última carta de cada um') : t('{left} cartas para cada um', { left });
}

// The button that calls a helper: label is null when nobody can be called.
export function showHelperButton(label, onClick) {
    elements.helperButton.hidden = !label;
    elements.helperButton.innerText = label ?? '';
    elements.helperButton.onclick = onClick;
}

// Calls attention to a creature that was just given to you.
export function showArrival(card) {
    bringForwardAny([card]);
    [...elements.hand.children].find(element => element.dataset.card === card.name)?.classList.add('arrived');
}

// Leaves the place of a played card empty until the next duel, so the others
// don't move. In the fan there is no place to leave.
export function emptyHandPlace(card) {
    elements.hand.dataset.mode = 'wait';
    elements.hand.querySelectorAll('.stat').forEach(button => { button.disabled = true; });
    const element = [...elements.hand.children].find(({ dataset }) => dataset.card === card.name);
    if (element) leaveFan(element);
}
