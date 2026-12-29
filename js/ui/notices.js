// The bell of the menu and of the journey: what is new, in one tab, and the log of the
// finished games, in the other.
import { language, t } from '../i18n/language.js';
import { createImage, createPair, getElement } from './dom.js';
import { getCardImage, openBook, openSeals, openStatistics } from './bestiary.js';
import { getSceneImage, openEventDialog } from './event.js';
import { difficultyNames } from './journey.js';
import { getSealImage } from './seals.js';
import { playEffect } from './sound.js';
import { achievements } from '../Achievements.js';
import { cardCatalog } from '../CardData.js';
import { describeResult } from '../Daily.js';
import { formatEventEnd, getActiveEvent, getEvent, getEventModeName } from '../Events.js';
import { getStop, getStopCard, getStopPlace } from '../Journey.js';
import { getMode } from '../Modes.js';

const dialog = getElement('notices');
const bell = getElement('open-notices');
const tabs = ['news-tab', 'games-tab'].map(getElement);
let notices = null;
let statistics = null;
// A new version waits in the notices until the player changes to it.
let isVersionUnread = false;

const describePages = ({ length }) => length === 1 ? t('Uma página nova no Bestiário') : t('{amount} páginas novas no Bestiário', { amount: length });
const describeSeals = ({ length }) => length === 1 ? t('Conquista nova') : t('{amount} conquistas novas', { amount: length });
const describeModes = modes => modes.map(id => t('Modo {mode} liberado', { mode: getMode(id).name })).join('. ');

// "Hoje, 09:12", "Ontem, 21:40" or "3 de dez., 18:05"
function formatMoment(at) {
    const date = new Date(at);
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    const isSameDay = other => date.toDateString() === other.toDateString();
    const day = isSameDay(today) ? t('Hoje') : isSameDay(yesterday) ? t('Ontem')
        : date.toLocaleDateString(language, { day: 'numeric', month: 'short', ...(date.getFullYear() !== today.getFullYear() && { year: 'numeric' }) });
    return `${day}, ${date.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })}`;
}

function createText(tag, text, className = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function createThumb(image, label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(createImage(image), createText('span', label));
    button.addEventListener('click', onClick);
    return button;
}

// The title, the text and the buttons of each kind of news.
const newsKinds = {
    pages: names => ({
        title: describePages(names),
        thumbs: names.map(name => cardCatalog.get(name)).map(card => createThumb(getCardImage(card), card.label, () => openBook(card)))
    }),
    seals: ids => ({
        title: describeSeals(ids),
        thumbs: ids.map(id => achievements.find(achievement => achievement.id === id))
            .map(seal => createThumb(getSealImage(seal), seal.name, () => openSeals(seal)))
    }),
    modes: ids => ({
        title: describeModes(ids),
        text: t('Agora dá para escolher em Mudar modo e oponente, no menu.')
    }),
    event: ([id]) => {
        const event = getEvent(id);
        const isActive = !!getActiveEvent(new Date(), [event]);
        return {
            title: isActive ? t('{event} começou', { event: event.name }) : t('{event} já passou', { event: event.name }),
            text: isActive ? t('Vai até {date}, com um modo especial e duas visitas.', { date: formatEventEnd(event) }) : t('As visitas voltam na próxima vez.'),
            thumbs: isActive ? [createThumb(getSceneImage(event), t('Ver o evento'), () => openEventDialog(event))] : []
        };
    },
    comment: () => ({
        title: t('Conte o que achou do jogo'),
        text: getElement('comment-text').textContent,
        // The same link of the help.
        thumbs: [getElement('comment-link').cloneNode(true)].map(link => {
            link.removeAttribute('id');
            link.className = '';
            link.prepend(createImage('img/emblema.png'));
            return link;
        })
    })
};

function createNews({ at, kind, items, isRead }) {
    const { title, text = '', thumbs = [] } = newsKinds[kind](items);
    const item = document.createElement('li');
    const heading = createText('h3', title);
    item.dataset.kind = kind;
    if (!isRead) {
        const mark = createText('span', '', 'notice-new');
        mark.setAttribute('role', 'img');
        mark.setAttribute('aria-label', t('Não vista'));
        // Keeps the mark on the line of the last word.
        heading.append('\u00a0', mark);
    }
    item.append(heading, createText('time', formatMoment(at)));
    if (text) item.append(createText('p', text));
    if (thumbs.length) {
        const list = createText('div', '', 'notice-thumbs');
        list.append(...thumbs);
        item.append(list);
    }
    return item;
}

function describePlace({ mode, difficulty, stop, event, day }) {
    const rival = getStop(stop);
    const played = getEvent(event);
    const place = rival ? t('Jornada: {rival}, {place}', { rival: getStopCard(rival).label, place: getStopPlace(rival) })
        : day ? t('Desafio do dia nº {day}', { day })
        : played?.name;
    return [place, played ? getEventModeName(played) : getMode(mode).name, difficultyNames[difficulty]].filter(Boolean).join(' · ');
}

function createGame(game) {
    const item = document.createElement('li');
    item.dataset.outcome = game.outcome;
    item.append(createText('h3', describeResult(game)), createText('time', formatMoment(game.at)), createText('p', describePlace(game)));
    return item;
}

function fillPanels() {
    const { news, games } = notices;
    const { totals } = statistics;
    getElement('news-list').replaceChildren(...news.map(createNews));
    getElement('news-empty').hidden = news.length > 0 || !getElement('update-game').hidden;
    getElement('games-list').replaceChildren(...games.map(createGame));
    getElement('games-empty').hidden = games.length > 0;
    getElement('games-totals').hidden = !games.length;
    getElement('open-stats').hidden = !games.length;
    getElement('games-totals').replaceChildren(
        createPair(t('Vitórias'), totals.win), createPair(t('Derrotas'), totals.loss), createPair(t('Empates'), totals.draw)
    );
}

function showTab(shown) {
    tabs.forEach(tab => {
        const isShown = tab === shown;
        const panel = getElement(tab.getAttribute('aria-controls'));
        tab.setAttribute('aria-selected', isShown);
        tab.tabIndex = isShown ? 0 : -1;
        panel.hidden = !isShown;
        panel.scrollTop = 0;
    });
}

export function updateBell() {
    const unread = notices.unreadCount + (isVersionUnread ? 1 : 0);
    const badge = getElement('notice-count');
    badge.hidden = !unread;
    badge.innerText = unread > 9 ? '9+' : unread;
    bell.setAttribute('aria-label', unread === 1 ? t('Notificações, 1 nova') : unread ? t('Notificações, {unread} novas', { unread }) : t('Notificações'));
    bell.title = t('Notificações');
}

// The new version is offered by a button of its own (update.js).
export function showNewVersion() {
    isVersionUnread = !dialog.open;
    getElement('news-empty').hidden = true;
    updateBell();
}

// Calls attention to the bell when a game ends with something new.
export function announceNews({ pages = [], seals = [], modes = [] }) {
    updateBell();
    const texts = [pages.length && describePages(pages), seals.length && describeSeals(seals), modes.length && describeModes(modes)].filter(Boolean);
    getElement('notice-status').innerText = texts.length ? `${texts.join('. ')}.` : '';
    if (!texts.length) return;
    playEffect(seals.length ? 'newSeal' : 'newPages');
    // Restarts the animation.
    bell.classList.remove('ringing');
    void bell.offsetWidth;
    bell.classList.add('ringing');
}

function openNotices() {
    playEffect('select');
    fillPanels();
    showTab(tabs[0]);
    dialog.showModal();
    getElement('notices-close').focus({ preventScroll: true });
    // The list still shows which ones are new until it's opened again.
    notices.markAllRead();
    isVersionUnread = false;
    bell.classList.remove('ringing');
    updateBell();
}

export function setupNotices(playerNotices, playerStatistics) {
    notices = playerNotices;
    statistics = playerStatistics;
    bell.addEventListener('click', openNotices);
    getElement('notices-close').addEventListener('click', () => dialog.close());
    getElement('open-stats').addEventListener('click', openStatistics);
    // A click outside closes it.
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => {
            playEffect('select');
            showTab(tab);
        });
        tab.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            tabs[1 - i].focus();
            tabs[1 - i].click();
        });
    });
    // A game of the event can start from here, and the list would stay over the table.
    getElement('event-play').addEventListener('click', () => dialog.close());
    updateBell();
}
