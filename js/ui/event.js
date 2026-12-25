// The event of the village in the menu: its button, the decoration of the page and the
// dialog that tells about it. Outside of the events nothing of it shows.
import { t } from '../i18n/language.js';
import { createImage, getElement, getLivingImage } from './dom.js';
import { playEffect } from './sound.js';
import { difficultyNames } from './journey.js';
import { getOpponentDifficulty } from './menu.js';
import { cardCatalog } from '../CardData.js';
import { addRegions, formatEventDates, formatEventEnd, getActiveEvents, getEventModeName, getOtherRegions, getRegionEvents } from '../Events.js';
import { getModeDescription } from '../Modes.js';
import { storage } from '../storage.js';

const REFRESH_DELAY = 30 * 1000;
// The regions that the player follows besides their own country, as "espanha,franca".
const REGIONS_KEY = 'bestiario-de-brisalume:eventos';

const dialog = getElement('event-dialog');
const regionsDialog = getElement('regions-dialog');
let collection = null;
let onActive = () => {};
let shownEvent = null;
let followedRegions = [];

// Whether the player still has only four powers (js/Village.js).
const isBasic = () => document.body.hasAttribute('data-basic');

export const getSceneImage = ({ id }) => `img/eventos/${id}.png`;

const getTodayEvents = () => getActiveEvents(new Date(), addRegions(followedRegions));

export function updateEventButton() {
    const events = getTodayEvents();
    const [event] = events;
    const button = getElement('open-event');
    button.hidden = !event;
    if (!event) {
        delete document.body.dataset.event;
        return;
    }
    events.forEach(onActive);
    document.body.dataset.event = event.id;
    button.style.setProperty('--scene', `url("${new URL(getSceneImage(event), document.baseURI)}")`);
    getElement('event-button-title').innerText = events.length > 1 ? t('{count} eventos na vila', { count: events.length }) : event.name;
    getElement('event-summary').innerText = events.length > 1 ? events.map(({ name }) => name).join(' · ') : t('Até {date}', { date: formatEventEnd(event) });
}

function createVisitor(name) {
    const isOpen = collection.has(name);
    const visitor = document.createElement('li');
    const label = document.createElement('span');
    visitor.classList.toggle('sealed', !isOpen);
    label.innerText = isOpen ? cardCatalog.get(name).label : t('Página lacrada');
    visitor.append(createImage(isOpen ? getLivingImage(cardCatalog.get(name)) : 'img/emblema.png'), label);
    return visitor;
}

// With more than one event in the same day, the player chooses which one to see.
function renderChoices() {
    const events = getTodayEvents();
    const choices = getElement('event-choices');
    choices.hidden = events.length < 2;
    choices.replaceChildren(...events.map(event => {
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.innerText = event.name;
        choice.setAttribute('aria-pressed', event === shownEvent);
        choice.addEventListener('click', () => {
            playEffect('select');
            renderEvent(event);
            choices.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
        });
        return choice;
    }));
}

function renderEvent(event) {
    const isComplete = event.visitors.every(name => collection.has(name));
    shownEvent = event;
    renderChoices();
    getElement('event-art').src = getSceneImage(event);
    getElement('event-title').innerText = event.name;
    getElement('event-dates').innerText = t('De {dates}', { dates: formatEventDates(event) });
    getElement('event-story').innerText = event.story;
    getElement('event-mode').innerText = getEventModeName(event);
    getElement('event-rules').innerText = getModeDescription(event.mode, isBasic());
    getElement('event-visitors').replaceChildren(...event.visitors.map(createVisitor));
    getElement('event-prize').innerText = isComplete
        ? t('As duas visitas já estão no seu Bestiário. Uma delas joga com você.')
        : t('Uma visita joga com você e outra com o oponente. Cada vitória abre a página de uma delas.');
    getElement('event-play').innerText = t('Jogar no {level}', { level: difficultyNames[getOpponentDifficulty()] });
}

// The help and the events tell about the powers the player has.
export { renderHelp as updateEventHelp };

export function openEventDialog(event = getTodayEvents()[0]) {
    if (!event) return updateEventButton();
    renderEvent(event);
    playEffect('select');
    dialog.showModal();
    // The dialog opens at the top even where it has to scroll.
    getElement('event-play').focus({ preventScroll: true });
    dialog.scrollTop = 0;
}

// The events that the player gets, in the help.
function renderHelp() {
    document.querySelectorAll('.help-event').forEach(rule => rule.remove());
    getElement('help-events').after(...addRegions(followedRegions).map(event => {
        const rule = document.createElement('div');
        const title = document.createElement('dt');
        const text = document.createElement('dd');
        title.innerText = t('{event}, de {dates}', { event: event.name, dates: formatEventDates(event) });
        text.innerText = getModeDescription(event.mode, isBasic());
        rule.className = 'help-event';
        rule.append(title, text);
        return rule;
    }));
}

function readRegions() {
    try {
        return (storage.getItem(REGIONS_KEY) ?? '').split(',');
    } catch {
        return [];
    }
}

function followRegions(ids) {
    followedRegions = ids;
    try {
        storage.setItem(REGIONS_KEY, ids.join(','));
    } catch {
        // The choice still applies to this visit.
    }
    renderHelp();
    updateEventButton();
    if (dialog.open) renderChoices();
}

function createRegionOption(region) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    const text = document.createElement('span');
    const places = document.createElement('span');
    Object.assign(input, { type: 'checkbox', value: region.id, checked: followedRegions.includes(region.id) });
    places.innerText = region.places;
    getRegionEvents(region).forEach(event => {
        const title = document.createElement('strong');
        title.innerText = t('{event}, de {dates}', { event: event.name, dates: formatEventDates(event) });
        text.append(title);
    });
    text.append(places);
    label.append(input, text);
    input.addEventListener('change', () => {
        playEffect('select');
        followRegions([...getElement('regions-options').querySelectorAll('input:checked')].map(({ value }) => value));
    });
    return label;
}

function openRegions() {
    playEffect('select');
    getElement('regions-options').replaceChildren(...getOtherRegions().map(createRegionOption));
    regionsDialog.showModal();
}

// onPlay(event) starts a game of it. onShown(event) is called whenever the button is
// updated during an event.
export function setupEvent(playerCollection, { onPlay, onShown }) {
    collection = playerCollection;
    onActive = onShown;
    followedRegions = readRegions();
    getElement('open-event').addEventListener('click', () => openEventDialog());
    ['event-regions', 'help-regions'].forEach(id => getElement(id).addEventListener('click', openRegions));
    getElement('regions-close').addEventListener('click', () => regionsDialog.close());
    getElement('event-close').addEventListener('click', () => dialog.close());
    getElement('event-play').addEventListener('click', () => {
        dialog.close();
        onPlay(shownEvent);
    });
    renderHelp();
    updateEventButton();
    // The page can stay open until the event starts or ends.
    setInterval(updateEventButton, REFRESH_DELAY);
}
