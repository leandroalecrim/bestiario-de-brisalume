// The book of creatures: its index and the page of each creature. The other parts of the book are in
// seals.js and statistics.js.
import { t } from '../i18n/language.js';
import { createImage, createPair, getElement, getLivingImage } from './dom.js';
import { playEffect } from './sound.js';
import { setupSeals, addNewSeals, showSeal, turnSeal } from './seals.js';
import { setupStatistics, showStatistics } from './statistics.js';
import { renderTypeIcons } from './table.js';
import { getKnownStats } from './village.js';
import { bestiaryPack, visitors } from '../CardData.js';
import { formatEventDates, getEventOf } from '../Events.js';
import { PAGES_PER_WIN } from '../Collection.js';
import { lore } from '../Lore.js';
import { statLabels, getStatValue } from '../Stat.js';
import { elementCircle, formatTypes, getTypeName } from '../Type.js';

const dialog = getElement('bestiary');
const page = getElement('bestiary-page');
const indexButtons = new Map();
// The pages of the book, in order. The visitors of the events have the last ones.
const pageCards = [...bestiaryPack, ...visitors];
// Pages opened by wins on this visit that the player hasn't looked at yet.
const unread = new Set();
let collection = null;
let clues = null;
let shownCard = null;
// The parts of the book, by the id of the tab, and the one being shown.
const parts = { 'creatures-tab': () => openBook(), 'seals-tab': () => openSeals(), 'stats-tab': () => openStatistics() };
let shownPart = 'creatures-tab';

export const getCardImage = card => `img/criaturas/${card.slug}.png`;

function createChapter(cards, ...heading) {
    const chapter = document.createElement('section');
    const title = document.createElement('h3');
    const pages = document.createElement('div');
    chapter.className = 'bestiary-chapter';
    title.append(...heading);
    pages.className = 'bestiary-thumbs';
    pages.append(...cards.map(card => {
        const button = document.createElement('button');
        button.type = 'button';
        button.addEventListener('click', () => turnTo(card));
        indexButtons.set(card.name, button);
        return button;
    }));
    chapter.append(title, pages);
    return chapter;
}

function createIndex() {
    getElement('bestiary-index').replaceChildren(...elementCircle.map(type => {
        const chapter = createChapter(bestiaryPack.filter(card => card.type === type), createImage(`img/elementos/${type.toLowerCase()}.png`), getTypeName(type));
        chapter.dataset.type = type;
        return chapter;
    }), createChapter(visitors, t('Visitas')));
}

function updateIndex() {
    pageCards.forEach(card => {
        const button = indexButtons.get(card.name);
        const isOpen = collection.has(card.name);
        const isNew = unread.has(card.name);
        button.className = isOpen ? '' : 'sealed';
        button.classList.toggle('new', isNew);
        button.classList.toggle('found', isOpen && clues.hasFound(card.name));
        button.setAttribute('aria-label', !isOpen ? t('Página lacrada de {group}', { group: getEventOf(card.name)?.name ?? getTypeName(card.type) })
            : isNew ? t('{creature}, página nova', { creature: card.label }) : card.label);
        if (card === shownCard) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
        if (!button.firstChild || button.dataset.open !== String(isOpen)) {
            button.dataset.open = isOpen;
            button.replaceChildren(createImage(isOpen ? getCardImage(card) : 'img/emblema.png'));
        }
    });
    getElement('bestiary-progress').innerText = collection.isComplete
        ? t('Livro completo! Todas as páginas estão abertas.')
        : t('{open} de {total} páginas abertas', { open: collection.size, total: bestiaryPack.length });
}

function showPage(card) {
    const isOpen = collection.has(card.name);
    const event = getEventOf(card.name);
    shownCard = card;
    unread.delete(card.name);

    page.dataset.type = card.type;
    page.classList.toggle('sealed', !isOpen);
    getElement('bestiary-art').src = isOpen ? getLivingImage(card) : 'img/emblema.png';
    getElement('bestiary-clue').hidden = !isOpen || !clues.hasFound(card.name);
    getElement('bestiary-name').innerText = isOpen ? card.label : t('Página lacrada');
    getElement('bestiary-type').innerText = formatTypes(card.types);
    renderTypeIcons(getElement('bestiary-type-icons'), card);
    getElement('bestiary-lore').innerText = isOpen
        ? lore[card.name]
        : event ? t('Esta visita só vem no evento {event}, de {dates}. Vença uma partida dele para abrir a página.', { event: event.name, dates: formatEventDates(event) })
        : t('O cata-vento guarda esta página. Vença uma partida para abrir as próximas.');
    getElement('bestiary-stats').hidden = !isOpen;
    getElement('bestiary-prizes').hidden = isOpen || !!event;
    if (isOpen) {
        getElement('bestiary-stats').replaceChildren(...getKnownStats().map(stat => createPair(statLabels[stat], getStatValue(card, stat))));
    }

    // Restarts the page-turn animation.
    page.classList.remove('turning');
    void page.offsetWidth;
    page.classList.add('turning');
    page.scrollTop = 0;
    getElement('bestiary-book').scrollTop = 0;

    const hasOtherOpenPage = pageCards.some(other => other !== card && collection.has(other.name));
    getElement('bestiary-previous').disabled = !hasOtherOpenPage;
    getElement('bestiary-next').disabled = !hasOtherOpenPage;
    updateIndex();
}

// From the statistics to the page of a creature.
function turnToCreature(card) {
    showPart('creatures-tab');
    turnTo(card);
    getElement('creatures-tab').focus({ preventScroll: true });
}

function turnTo(card) {
    showPage(card);
    playEffect(collection.has(card.name) ? 'turnPage' : 'sealedPage');
}

// Goes to the closest open page in a direction (1 or -1), around the book.
function turnPage(direction) {
    const count = pageCards.length;
    const start = pageCards.indexOf(shownCard);
    for (let step = 1; step < count; step++) {
        const card = pageCards[(start + direction * step + count * step) % count];
        if (collection.has(card.name)) {
            turnTo(card);
            return;
        }
    }
}

// Opens the book, if it's closed, in one of its parts.
function showPart(shown) {
    if (!dialog.open) {
        dialog.showModal();
        playEffect('openBook');
        getElement('bestiary-close').focus();
    }
    shownPart = shown;
    Object.keys(parts).map(getElement).forEach(tab => {
        const isShown = tab.id === shown;
        tab.setAttribute('aria-selected', isShown);
        tab.tabIndex = isShown ? 0 : -1;
        getElement(tab.getAttribute('aria-controls')).hidden = !isShown;
    });
}

export function openSeals(achievement) {
    showPart('seals-tab');
    showSeal(achievement);
    // The creatures' pages can disable them; every seal can be seen.
    getElement('bestiary-previous').disabled = false;
    getElement('bestiary-next').disabled = false;
}

export function openStatistics() {
    showPart('stats-tab');
    showStatistics();
    // There are no other pages to go to.
    getElement('bestiary-previous').disabled = true;
    getElement('bestiary-next').disabled = true;
}

export function openBook(card) {
    const findCard = matches => pageCards.find(({ name }) => matches(name));
    showPart('creatures-tab');
    showPage(card ?? findCard(name => unread.has(name)) ?? shownCard ??
        findCard(name => collection.has(name)) ?? bestiaryPack[0]);
}

function updateMenuButton() {
    ['bestiary-count', 'creatures-count'].forEach(id => {
        getElement(id).innerText = `${collection.size}/${bestiaryPack.length}`;
    });
}

// Marks what the last game earned, pages and seals, until the player looks at it.
export function addToBook({ pages = [], seals = [] }) {
    pages.forEach(name => unread.add(name));
    updateMenuButton();
    addNewSeals(seals);
}

// Goes to the previous or the next page (-1 or 1) of the part being shown.
function turn(direction) {
    if (shownPart === 'seals-tab') turnSeal(direction);
    if (shownPart === 'creatures-tab') turnPage(direction);
}

function setupTabs() {
    const tabs = Object.keys(parts).map(getElement);
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => {
            playEffect('turnPage');
            parts[tab.id]();
        });
        tab.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            // Here the arrows change tabs, not pages.
            event.stopPropagation();
            const next = tabs[(i + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
            next.focus();
            next.click();
        });
    });
}

export function setupBestiary(playerCollection, playerAchievements, playerStatistics, playerClues) {
    collection = playerCollection;
    clues = playerClues;
    setupSeals(playerAchievements);
    setupStatistics(playerStatistics, turnToCreature);
    setupTabs();
    createIndex();
    updateMenuButton();
    getElement('bestiary-prizes').replaceChildren(
        createPair(t('Fácil'), t('{amount} páginas', { amount: PAGES_PER_WIN.easy })),
        createPair(t('Normal'), t('{amount} páginas', { amount: PAGES_PER_WIN.normal })),
        createPair(t('Difícil'), t('{amount} páginas', { amount: PAGES_PER_WIN.hard }))
    );
    getElement('open-bestiary').addEventListener('click', () => openBook());
    getElement('bestiary-close').addEventListener('click', () => dialog.close());
    getElement('bestiary-previous').addEventListener('click', () => turn(-1));
    getElement('bestiary-next').addEventListener('click', () => turn(1));
    dialog.addEventListener('close', () => playEffect('closeBook'));
    dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') turn(-1);
        if (event.key === 'ArrowRight') turn(1);
    });
    // A click outside the book closes it.
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
}
