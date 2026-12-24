// The event of the village in the menu: its button, the decoration of the page and the
// dialog that tells about it. Outside of the events nothing of it shows.
import { t } from '../i18n/language.js';
import { createImage, getElement, getLivingImage } from './dom.js';
import { playEffect } from './sound.js';
import { difficultyNames } from './journey.js';
import { getOpponentDifficulty } from './menu.js';
import { cardCatalog } from '../CardData.js';
import { formatEventDates, formatEventEnd, getActiveEvent, getEventModeName, villageEvents } from '../Events.js';
import { getMode } from '../Modes.js';

const REFRESH_DELAY = 30 * 1000;

const dialog = getElement('event-dialog');
let collection = null;
let onActive = () => {};
let shownEvent = null;

export const getSceneImage = ({ id }) => `img/eventos/${id}.png`;

export function updateEventButton() {
    const event = getActiveEvent();
    const button = getElement('open-event');
    button.hidden = !event;
    if (!event) {
        delete document.body.dataset.event;
        return;
    }
    onActive(event);
    const open = event.visitors.filter(name => collection.has(name)).length;
    document.body.dataset.event = event.id;
    button.style.setProperty('--scene', `url("${new URL(getSceneImage(event), document.baseURI)}")`);
    getElement('event-button-title').innerText = event.name;
    getElement('event-summary').innerText = t('Até {date} · {mode} · {open} de {total} visitas', {
        date: formatEventEnd(event), mode: getEventModeName(event), open, total: event.visitors.length
    });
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

export function openEventDialog() {
    const event = getActiveEvent();
    if (!event) return updateEventButton();
    const isComplete = event.visitors.every(name => collection.has(name));
    shownEvent = event;
    getElement('event-art').src = getSceneImage(event);
    getElement('event-title').innerText = event.name;
    getElement('event-dates').innerText = t('De {dates}', { dates: formatEventDates(event) });
    getElement('event-story').innerText = event.story;
    getElement('event-mode').innerText = getEventModeName(event);
    getElement('event-rules').innerText = getMode(event.mode).description;
    getElement('event-visitors').replaceChildren(...event.visitors.map(createVisitor));
    getElement('event-prize').innerText = isComplete
        ? t('As duas visitas já estão no seu Bestiário. Uma delas joga com você.')
        : t('Uma visita joga com você e outra com o oponente. Cada vitória abre a página de uma delas.');
    getElement('event-play').innerText = t('Jogar no {level}', { level: difficultyNames[getOpponentDifficulty()] });
    playEffect('select');
    dialog.showModal();
    // The dialog opens at the top even where it has to scroll.
    getElement('event-play').focus({ preventScroll: true });
    dialog.scrollTop = 0;
}

// The events of the player's country, in the help.
function renderHelp() {
    getElement('help-events').after(...villageEvents.map(event => {
        const rule = document.createElement('div');
        const title = document.createElement('dt');
        const text = document.createElement('dd');
        title.innerText = t('{event}, de {dates}', { event: event.name, dates: formatEventDates(event) });
        text.innerText = getMode(event.mode).description;
        rule.append(title, text);
        return rule;
    }));
}

// onPlay(event) starts a game of it. onShown(event) is called whenever the button is
// updated during an event.
export function setupEvent(playerCollection, { onPlay, onShown }) {
    collection = playerCollection;
    onActive = onShown;
    getElement('open-event').addEventListener('click', openEventDialog);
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
