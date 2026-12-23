// The book of creatures: its index, the page of each creature, and the notice
// of the pages a win opened. The other part of the book is in seals.js.
import { createImage, createPair, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { setupSeals, showEarnedSeals, showSeal, turnSeal } from './seals.js';
import { renderTypeIcons } from './table.js';
import { bestiaryPack, cardCatalog, visitors } from '../CardData.js';
import { formatEventDates, getEventOf } from '../Events.js';
import { PAGES_PER_WIN } from '../Collection.js';
import { lore } from '../Lore.js';
import { stats, statLabels, getStatValue } from '../Stat.js';
import { elementCircle, formatTypes } from '../Type.js';

const dialog = getElement('bestiary');
const page = getElement('bestiary-page');
const news = getElement('bestiary-news');
const indexButtons = new Map();
// The pages of the book, in order. The visitors of the events have the last ones.
const pageCards = [...bestiaryPack, ...visitors];
// Pages opened by wins on this visit that the player hasn't looked at yet.
const unread = new Set();
let collection = null;
let shownCard = null;
let isShowingSeals = false;

const getCardImage = card => `img/criaturas/${card.slug}.png`;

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
        const chapter = createChapter(bestiaryPack.filter(card => card.type === type), createImage(`img/elementos/${type.toLowerCase()}.png`), type);
        chapter.dataset.type = type;
        return chapter;
    }), createChapter(visitors, 'Visitas'));
}

function updateIndex() {
    pageCards.forEach(card => {
        const button = indexButtons.get(card.name);
        const isOpen = collection.has(card.name);
        const isNew = unread.has(card.name);
        button.className = isOpen ? '' : 'sealed';
        button.classList.toggle('new', isNew);
        button.setAttribute('aria-label', isOpen ? `${card.name}${isNew ? ', página nova' : ''}` : `Página lacrada de ${getEventOf(card.name)?.name ?? card.type}`);
        if (card === shownCard) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
        if (!button.firstChild || button.dataset.open !== String(isOpen)) {
            button.dataset.open = isOpen;
            button.replaceChildren(createImage(isOpen ? getCardImage(card) : 'img/emblema.png'));
        }
    });
    getElement('bestiary-progress').innerText = collection.isComplete
        ? 'Livro completo! Todas as páginas estão abertas.'
        : `${collection.size} de ${bestiaryPack.length} páginas abertas`;
}

function showPage(card) {
    const isOpen = collection.has(card.name);
    const event = getEventOf(card.name);
    shownCard = card;
    unread.delete(card.name);

    page.dataset.type = card.type;
    page.classList.toggle('sealed', !isOpen);
    getElement('bestiary-art').src = isOpen ? getCardImage(card) : 'img/emblema.png';
    getElement('bestiary-name').innerText = isOpen ? card.name : 'Página lacrada';
    getElement('bestiary-type').innerText = formatTypes(card.types);
    renderTypeIcons(getElement('bestiary-type-icons'), card);
    getElement('bestiary-lore').innerText = isOpen
        ? lore[card.name]
        : event ? `Esta visita só vem no evento ${event.name}, de ${formatEventDates(event)}. Vença uma partida dele para abrir a página.`
        : 'O cata-vento guarda esta página. Vença uma partida para abrir as próximas.';
    getElement('bestiary-stats').hidden = !isOpen;
    getElement('bestiary-prizes').hidden = isOpen || !!event;
    if (isOpen) {
        getElement('bestiary-stats').replaceChildren(...stats.map(stat => createPair(statLabels[stat], getStatValue(card, stat))));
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

// Shows one of the two parts of the book: the creatures or the achievements.
function showPart(seals) {
    isShowingSeals = seals;
    getElement('bestiary-book').hidden = seals;
    getElement('seal-book').hidden = !seals;
    [['creatures-tab', !seals], ['seals-tab', seals]].forEach(([id, isSelected]) => {
        getElement(id).setAttribute('aria-selected', isSelected);
        getElement(id).tabIndex = isSelected ? 0 : -1;
    });
}

function openSeals(achievement) {
    if (!dialog.open) {
        dialog.showModal();
        playEffect('openBook');
        getElement('bestiary-close').focus();
    }
    showPart(true);
    showSeal(achievement);
    // The creatures' pages can disable them; every seal can be seen.
    getElement('bestiary-previous').disabled = false;
    getElement('bestiary-next').disabled = false;
}

function openBook(card) {
    const findCard = matches => pageCards.find(({ name }) => matches(name));
    if (!dialog.open) {
        dialog.showModal();
        playEffect('openBook');
        getElement('bestiary-close').focus();
    }
    showPart(false);
    showPage(card ?? findCard(name => unread.has(name)) ?? shownCard ??
        findCard(name => collection.has(name)) ?? bestiaryPack[0]);
}

function updateMenuButton() {
    ['bestiary-count', 'creatures-count'].forEach(id => {
        getElement(id).innerText = `${collection.size}/${bestiaryPack.length}`;
    });
}

// Shows what the last game earned, pages and seals, before an element of the menu or of
// the journey; none hides the notice.
export function showBookNews({ pages: names = [], seals = [] }, place) {
    const cards = names.map(name => cardCatalog.get(name));
    names.forEach(name => unread.add(name));
    updateMenuButton();

    showEarnedSeals(seals, place, openSeals);
    getElement('seal-news').before(news);
    news.hidden = !cards.length;
    // The seals have a sound of their own.
    if (cards.length && !seals.length) playEffect('newPages');
    getElement('bestiary-news-title').innerText = collection.isComplete && cards.some(card => bestiaryPack.includes(card))
        ? 'Você completou o Bestiário!'
        : cards.length === 1 ? 'Uma página nova no Bestiário' : `${cards.length} páginas novas no Bestiário`;
    getElement('bestiary-news-pages').replaceChildren(...cards.map(card => {
        const button = document.createElement('button');
        const name = document.createElement('span');
        button.type = 'button';
        name.innerText = card.name;
        button.append(createImage(getCardImage(card)), name);
        button.addEventListener('click', () => openBook(card));
        return button;
    }));
}

// Goes to the previous or the next page (-1 or 1) of the part being shown.
function turn(direction) {
    if (isShowingSeals) turnSeal(direction);
    else turnPage(direction);
}

function setupTabs() {
    const parts = { 'creatures-tab': () => openBook(), 'seals-tab': () => openSeals() };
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
            tabs[1 - i].focus();
            tabs[1 - i].click();
        });
    });
}

export function setupBestiary(playerCollection, playerAchievements) {
    collection = playerCollection;
    setupSeals(playerAchievements);
    setupTabs();
    createIndex();
    updateMenuButton();
    getElement('bestiary-prizes').replaceChildren(
        createPair('Fácil', `${PAGES_PER_WIN.easy} páginas`),
        createPair('Normal', `${PAGES_PER_WIN.normal} páginas`),
        createPair('Difícil', `${PAGES_PER_WIN.hard} páginas`)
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
