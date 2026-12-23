// The book of creatures: its index, the page of each creature, and the notice
// of the pages a win opened.
import { getElement } from './dom.js';
import { playEffect } from './sound.js';
import { renderTypeIcons } from './table.js';
import { bestiaryPack } from '../CardData.js';
import { PAGES_PER_WIN } from '../Collection.js';
import { lore } from '../Lore.js';
import { stats, statLabels, getStatValue } from '../Stat.js';
import { elementCircle, formatTypes } from '../Type.js';

const dialog = getElement('bestiary');
const page = getElement('bestiary-page');
const news = getElement('bestiary-news');
const indexButtons = new Map();
// Pages opened by wins on this visit that the player hasn't looked at yet.
const unread = new Set();
let collection = null;
let shownCard = null;

const getCardImage = card => `img/criaturas/${card.slug}.png`;

function createImage(src, className = '') {
    const image = document.createElement('img');
    image.src = src;
    image.alt = '';
    image.className = className;
    return image;
}

function createIndex() {
    getElement('bestiary-index').replaceChildren(...elementCircle.map(type => {
        const chapter = document.createElement('section');
        const title = document.createElement('h3');
        const pages = document.createElement('div');
        chapter.className = 'bestiary-chapter';
        chapter.dataset.type = type;
        title.append(createImage(`img/elementos/${type.toLowerCase()}.png`), type);
        pages.className = 'bestiary-thumbs';
        bestiaryPack.filter(card => card.type === type).forEach(card => {
            const button = document.createElement('button');
            button.type = 'button';
            button.addEventListener('click', () => turnTo(card));
            indexButtons.set(card.name, button);
            pages.append(button);
        });
        chapter.append(title, pages);
        return chapter;
    }));
}

function updateIndex() {
    bestiaryPack.forEach(card => {
        const button = indexButtons.get(card.name);
        const isOpen = collection.has(card.name);
        const isNew = unread.has(card.name);
        button.className = isOpen ? '' : 'sealed';
        button.classList.toggle('new', isNew);
        button.setAttribute('aria-label', isOpen ? `${card.name}${isNew ? ', página nova' : ''}` : `Página lacrada de ${card.type}`);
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
        : 'O cata-vento guarda esta página. Vença uma partida para abrir as próximas.';
    getElement('bestiary-stats').hidden = !isOpen;
    getElement('bestiary-prizes').hidden = isOpen;
    if (isOpen) {
        getElement('bestiary-stats').replaceChildren(...stats.map(stat => createPair(statLabels[stat], getStatValue(card, stat))));
    }

    // Restarts the page-turn animation.
    page.classList.remove('turning');
    void page.offsetWidth;
    page.classList.add('turning');
    page.scrollTop = 0;
    getElement('bestiary-book').scrollTop = 0;

    const hasOtherOpenPage = bestiaryPack.some(other => other !== card && collection.has(other.name));
    getElement('bestiary-previous').disabled = !hasOtherOpenPage;
    getElement('bestiary-next').disabled = !hasOtherOpenPage;
    updateIndex();
}

function turnTo(card) {
    showPage(card);
    playEffect(collection.has(card.name) ? 'turnPage' : 'sealedPage');
}

function createPair(label, value) {
    const pair = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.innerText = label;
    description.innerText = value;
    pair.append(term, description);
    return pair;
}

// Goes to the closest open page in a direction (1 or -1), around the book.
function turnPage(direction) {
    const count = bestiaryPack.length;
    const start = bestiaryPack.indexOf(shownCard);
    for (let step = 1; step < count; step++) {
        const card = bestiaryPack[(start + direction * step + count * step) % count];
        if (collection.has(card.name)) {
            turnTo(card);
            return;
        }
    }
}

function openBook(card) {
    const findCard = matches => bestiaryPack.find(({ name }) => matches(name));
    dialog.showModal();
    playEffect('openBook');
    showPage(card ?? findCard(name => unread.has(name)) ?? shownCard ??
        findCard(name => collection.has(name)) ?? bestiaryPack[0]);
    getElement('bestiary-close').focus();
}

function updateMenuButton() {
    getElement('bestiary-count').innerText = `${collection.size}/${bestiaryPack.length}`;
}

// Shows the pages opened by the last game, before an element of the menu or of
// the journey; none hides the notice.
export function showOpenedPages(names, place) {
    const cards = names.map(name => bestiaryPack.find(card => card.name === name));
    names.forEach(name => unread.add(name));
    updateMenuButton();

    place.before(news);
    news.hidden = !cards.length;
    if (cards.length) playEffect('newPages');
    getElement('bestiary-news-title').innerText = collection.isComplete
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

export function setupBestiary(playerCollection) {
    collection = playerCollection;
    createIndex();
    updateMenuButton();
    getElement('bestiary-prizes').replaceChildren(
        createPair('Fácil', `${PAGES_PER_WIN.easy} páginas`),
        createPair('Normal', `${PAGES_PER_WIN.normal} páginas`),
        createPair('Difícil', `${PAGES_PER_WIN.hard} páginas`)
    );
    getElement('open-bestiary').addEventListener('click', () => openBook());
    getElement('bestiary-close').addEventListener('click', () => dialog.close());
    getElement('bestiary-previous').addEventListener('click', () => turnPage(-1));
    getElement('bestiary-next').addEventListener('click', () => turnPage(1));
    dialog.addEventListener('close', () => playEffect('closeBook'));
    dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') turnPage(-1);
        if (event.key === 'ArrowRight') turnPage(1);
    });
    // A click outside the book closes it.
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
}
