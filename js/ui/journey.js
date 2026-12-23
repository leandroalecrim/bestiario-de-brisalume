// The journey: the map of the village, with the six stops and the light of the
// ones already won, and the rival of the chosen stop.
import { createImage, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { renderTypeIcons } from './table.js';
import { getMode } from '../Modes.js';
import { getAllies, getStopCard, journeyStops } from '../Journey.js';

// Where each lantern stands on the map (tools/mapa.py), in % of its size.
const spots = {
    ponte: [26.5, 75], mata: [21.5, 51], moinho: [43, 40], sotao: [43.5, 70], padaria: [66, 81], chamine: [84.5, 23]
};
const difficultyNames = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil' };
const outcomeNames = { win: 'Vitória', loss: 'Derrota', draw: 'Empate' };
const SVG = 'http://www.w3.org/2000/svg';
const stopButtons = new Map();
const lights = new Map();
let journey = null;
let deck = null;
let shownStop = null;

function createStopButton(stop) {
    const button = document.createElement('button');
    const icon = document.createElementNS(SVG, 'svg');
    const shape = document.createElementNS(SVG, 'use');
    const [x, y] = spots[stop.id];
    icon.setAttribute('viewBox', '0 0 16 20');
    icon.setAttribute('aria-hidden', 'true');
    shape.setAttribute('href', '#icon-lantern');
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

function updateMap() {
    getElement('journey-map').classList.toggle('complete', journey.isComplete);
    journeyStops.forEach(stop => {
        const button = stopButtons.get(stop.id);
        const isWon = journey.has(stop.id);
        const isOpen = journey.isOpen(stop.id);
        lights.get(stop.id).hidden = !isWon;
        button.dataset.state = isWon ? 'won' : isOpen ? 'next' : 'locked';
        button.disabled = !isOpen;
        button.setAttribute('aria-label', `${stop.place}, ${isWon ? 'lampião aceso' : isOpen ? 'próximo rival' : 'ainda fechado'}`);
        if (stop === shownStop) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
    });
}

function describeRules(stop, card) {
    const mode = getMode(stop.mode);
    const taken = deck.cardsToDeal.filter(other => other.type === card.type).length;
    const yours = taken ? `, inclusive ${taken === 1 ? 'a' : `as ${taken}`} do seu baralho` : '';
    const allies = !getAllies(stop).length ? ''
        : deck.isOn ? ' Os rivais que você venceu entram nos lugares vagos do seu baralho.'
        : ' Os cinco rivais que você venceu entram no seu baralho.';
    return `${mode.description} O rival joga com todas as criaturas de ${card.type}${yours}.${allies}`;
}

// outcome: how a game that just ended at this stop went.
function showStop(stop, outcome = null) {
    const card = getStopCard(stop);
    const play = getElement('journey-play');
    const following = outcome === 'win' ? journey.next : null;
    const hasEnded = outcome === 'win' && stop === journeyStops.at(-1);
    shownStop = stop;

    const rival = getElement('journey-rival');
    rival.dataset.type = card.type;
    if (outcome) rival.dataset.outcome = outcome;
    else delete rival.dataset.outcome;
    getElement('journey-art').src = `img/criaturas/${card.slug}.png`;
    getElement('journey-place').innerText = outcome ? `${outcomeNames[outcome]}: ${stop.place}` : stop.place;
    getElement('journey-name').innerText = card.name;
    const icons = document.createElement('span');
    icons.className = 'type-icons';
    renderTypeIcons(icons, card);
    getElement('journey-tags').replaceChildren(icons, `${getMode(stop.mode).name} · ${difficultyNames[stop.difficulty]}`);
    getElement('journey-speech').innerText = `“${stop[outcome === 'win' ? 'win' : outcome ? 'loss' : journey.has(stop.id) ? 'retry' : 'prologue']}”`;
    getElement('journey-rules').innerText = hasEnded ? 'Os seis lampiões estão acesos! O modo Festa agora está no menu.'
        : outcome === 'win' ? 'O lampião deste lugar está aceso.'
        : describeRules(stop, card);

    play.innerText = following ? 'Seguir a jornada' : outcome ? (outcome === 'win' ? 'Jogar de novo' : 'Tentar de novo') : 'Desafiar';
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
    const { size, isComplete, next } = journey;
    getElement('open-journey').dataset.started = size > 0;
    getElement('journey-summary').innerText = isComplete ? 'Os 6 lampiões estão acesos'
        : size ? `${size} de 6 lampiões · próximo: ${next.place}`
        : 'Os lampiões se apagaram. Descubra quem levou o fogo!';
}

// onPlay(stop) starts a game there, and onLeave goes back to the menu.
export function setupJourney(playerJourney, playerDeck, { onPlay, onLeave }) {
    journey = playerJourney;
    deck = playerDeck;
    journeyStops.forEach(stop => {
        lights.set(stop.id, createImage(`img/jornada/luz-${stop.id}.png`, 'journey-light'));
        stopButtons.set(stop.id, createStopButton(stop));
    });
    getElement('journey-map').append(
        createImage('img/jornada/mapa.png'), ...lights.values(),
        createImage('img/jornada/mapa-festa.png', 'journey-light journey-festival'), ...stopButtons.values()
    );
    getElement('journey-play').addEventListener('click', event => {
        if (event.target.dataset.action === 'follow') {
            playEffect('select');
            getElement('bestiary-news').hidden = true;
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
