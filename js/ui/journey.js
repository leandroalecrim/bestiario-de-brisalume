// The journey: the map of the village in each chapter, with the six stops and what
// changes in the ones already won, and the rival of the chosen stop.
import { t } from '../i18n/language.js';
import { createImage, getElement, getLivingImage } from './dom.js';
import { playEffect } from './sound.js';
import { renderTypeIcons } from './table.js';
import { getMode } from '../Modes.js';
import { getTypeName } from '../Type.js';
import { PLACE_BONUS, getHinderedElement, getPlace } from '../Places.js';
import { getAllies, getChapter, getStopCard, getStopPlace, isLastStop, journeyChapters, journeyStops } from '../Journey.js';

// Where the lantern or the sign of each place stands on the map (tools/mapa.py), in % of its size.
const spots = {
    ponte: [26.5, 75], mata: [21.5, 51], moinho: [43, 40], sotao: [43.5, 70], padaria: [66, 81], chamine: [84.5, 23]
};
export const difficultyNames = { easy: t('Fácil'), normal: t('Normal'), hard: t('Difícil') };
const outcomeNames = { win: t('Vitória'), loss: t('Derrota'), draw: t('Empate') };
// What stands at the stops of each chapter, and how it is described before and after a win.
const markers = {
    lampioes: { icon: '#icon-lantern', won: t('lampião aceso') },
    placas: { icon: '#icon-sign', won: t('placa no lugar') },
    banda: { icon: '#icon-note', won: t('instrumento encontrado') }
};
const SVG = 'http://www.w3.org/2000/svg';
const stopButtons = new Map();
const lights = new Map();
const chapterButtons = new Map();
let journey = null;
let deck = null;
let shownStop = null;

function createStopButton(stop) {
    const button = document.createElement('button');
    const icon = document.createElementNS(SVG, 'svg');
    const shape = document.createElementNS(SVG, 'use');
    const [x, y] = spots[stop.site];
    icon.setAttribute('viewBox', '0 0 16 20');
    icon.setAttribute('aria-hidden', 'true');
    shape.setAttribute('href', markers[getChapter(stop).id].icon);
    icon.append(shape);
    button.type = 'button';
    button.className = 'journey-stop';
    button.style.left = `${x}%`;
    button.style.top = `${y}%`;
    button.append(icon);
    button.addEventListener('click', () => {
        playEffect('select');
        showStop(stop);
    });
    return button;
}

function createChapterButton(chapter, i) {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(`${i + 1}. ${chapter.name}`);
    button.addEventListener('click', () => {
        playEffect('turnPage');
        showStop(getDefaultStop(chapter));
    });
    return button;
}

// The first stop still to win or, in a complete chapter, the last one.
const getDefaultStop = chapter => chapter.stops.find(stop => stop === journey.next) ?? chapter.stops.at(-1);

function updateMap() {
    const chapter = getChapter(shownStop);
    const map = getElement('journey-map');
    map.dataset.chapter = chapter.id;
    map.classList.toggle('complete', journey.isChapterComplete(chapter));
    chapterButtons.forEach((button, other) => {
        button.disabled = !journey.isChapterOpen(other);
        if (other === chapter) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
    });
    journeyStops.forEach(stop => {
        const button = stopButtons.get(stop.id);
        const isWon = journey.has(stop.id);
        const isOpen = journey.isOpen(stop.id);
        const isShown = chapter.stops.includes(stop);
        if (lights.has(stop.id)) lights.get(stop.id).hidden = !isShown || !isWon;
        button.hidden = !isShown;
        button.dataset.state = isWon ? 'won' : isOpen ? 'next' : 'locked';
        button.disabled = !isOpen;
        button.setAttribute('aria-label', `${getStopPlace(stop)}, ${isWon ? markers[chapter.id].won : isOpen ? t('próximo rival') : t('ainda fechado')}`);
        if (stop === shownStop) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
    });
}

function describeRules(stop, card) {
    const mode = getMode(stop.mode);
    const taken = deck.cardsToDeal.filter(other => other.type === card.type).length;
    const type = getTypeName(card.type);
    const rival = !taken ? t('O rival joga com todas as criaturas de {type}.', { type })
        : taken === 1 ? t('O rival joga com todas as criaturas de {type}, inclusive a do seu baralho.', { type })
        : t('O rival joga com todas as criaturas de {type}, inclusive as {taken} do seu baralho.', { type, taken });
    const allies = !getAllies(stop).length ? ''
        : deck.isOn ? t('Os rivais que você venceu neste capítulo entram nos lugares vagos do seu baralho.')
        : t('Os cinco rivais que você venceu neste capítulo entram no seu baralho.');
    return [mode.description, rival, allies].filter(Boolean).join(' ');
}

// The places the game goes through, with what each one does to the elements.
function createRoute(stop) {
    const createEffect = (type, sign) => {
        const effect = document.createElement('span');
        const icon = createImage(`img/elementos/${type.toLowerCase()}.png`);
        icon.alt = getTypeName(type);
        effect.dataset.sign = sign === '+' ? 'more' : 'less';
        effect.append(icon, `${sign}${PLACE_BONUS}`);
        return effect;
    };
    return stop.route.map(id => {
        const place = getPlace(id);
        const item = document.createElement('li');
        const name = document.createElement('strong');
        name.append(place.name);
        item.append(name, createEffect(place.element, '+'), createEffect(getHinderedElement(place), '−'));
        return item;
    });
}

// outcome: how a game that just ended at this stop went.
function showStop(stop, outcome = null) {
    const card = getStopCard(stop);
    const play = getElement('journey-play');
    const following = outcome === 'win' ? journey.next : null;
    const chapter = getChapter(stop);
    const hasEnded = outcome === 'win' && isLastStop(stop);
    const route = getElement('journey-route');
    shownStop = stop;

    const rival = getElement('journey-rival');
    rival.dataset.type = card.type;
    if (outcome) rival.dataset.outcome = outcome;
    else delete rival.dataset.outcome;
    getElement('journey-art').src = getLivingImage(card);
    getElement('journey-place').innerText = outcome ? t('{title}: {text}', { title: outcomeNames[outcome], text: getStopPlace(stop) }) : getStopPlace(stop);
    getElement('journey-name').innerText = card.label;
    const icons = document.createElement('span');
    icons.className = 'type-icons';
    renderTypeIcons(icons, card);
    getElement('journey-tags').replaceChildren(icons, `${getMode(stop.mode).name} · ${difficultyNames[stop.difficulty]}`);
    getElement('journey-speech').innerText = `“${stop[outcome === 'win' ? 'win' : outcome ? 'loss' : journey.has(stop.id) ? 'retry' : 'prologue']}”`;
    getElement('journey-rules').innerText = hasEnded ? `${chapter.won} ${t('O modo {mode} agora está no menu.', { mode: getMode(chapter.prize).name })}`
        : outcome === 'win' ? chapter.stopWon
        : describeRules(stop, card);

    route.hidden = !stop.route || !!outcome;
    route.replaceChildren(...(route.hidden ? [] : createRoute(stop)));

    play.innerText = following ? (hasEnded ? t('Começar o capítulo {number}', { number: journeyChapters.indexOf(getChapter(following)) + 1 }) : t('Seguir a jornada')) : outcome ? (outcome === 'win' ? t('Jogar de novo') : t('Tentar de novo')) : t('Desafiar');
    play.dataset.action = following ? 'follow' : 'play';
    updateMap();
}

// Opens the journey at the next stop or, right after a game, at the one played.
export function showJourney(stop = journey.next ?? journeyStops.at(-1), outcome = null) {
    showStop(stop, outcome);
    getElement('journey-play').focus({ preventScroll: true });
}

// The deck changes what the rules of the next game say, not how the last one went.
export function updateJourneyRules() {
    if (shownStop && !getElement('journey-rival').dataset.outcome) {
        getElement('journey-rules').innerText = describeRules(shownStop, getStopCard(shownStop));
    }
}

export function updateJourneyButton() {
    const { size, next } = journey;
    const chapter = next && getChapter(next);
    const won = next && journey.countWon(chapter);
    getElement('open-journey').dataset.started = size > 0;
    getElement('open-journey').dataset.chapter = (chapter ?? journeyChapters.at(-1)).id;
    getElement('journey-summary').innerText = !next ? t('Os lampiões estão acesos, as placas, no lugar, e a banda, completa.')
        : won ? t('{won} de {total} {items} · próximo: {place}', { won, total: chapter.stops.length, items: chapter.items, place: getStopPlace(next) })
        : size ? t('Capítulo {number}: {intro}', { number: journeyChapters.indexOf(chapter) + 1, intro: chapter.intro })
        : chapter.intro;
}

// onPlay(stop) starts a game there, and onLeave goes back to the menu.
export function setupJourney(playerJourney, playerDeck, { onPlay, onLeave }) {
    journey = playerJourney;
    deck = playerDeck;
    journeyStops.forEach(stop => {
        if (getChapter(stop) === journeyChapters[0]) lights.set(stop.id, createImage(`img/jornada/luz-${stop.site}.png`, 'journey-light'));
        stopButtons.set(stop.id, createStopButton(stop));
    });
    getElement('journey-map').append(
        createImage('img/jornada/mapa.png'), ...lights.values(),
        createImage('img/jornada/mapa-festa.png', 'journey-light journey-festival'),
        createImage('img/jornada/mapa-dia.png', 'journey-day'),
        createImage('img/jornada/mapa-tarde.png', 'journey-dusk'), ...stopButtons.values()
    );
    journeyChapters.forEach((chapter, i) => chapterButtons.set(chapter, createChapterButton(chapter, i)));
    getElement('journey-chapters').append(...chapterButtons.values());
    getElement('journey-play').addEventListener('click', event => {
        if (event.target.dataset.action === 'follow') {
            playEffect('select');
            showStop(journey.next);
        } else {
            onPlay(shownStop);
        }
    });
    getElement('journey-leave').addEventListener('click', () => {
        playEffect('select');
        onLeave();
    });
    updateJourneyButton();
}
