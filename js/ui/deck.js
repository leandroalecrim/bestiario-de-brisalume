// The player's own deck: the creatures to choose from, the places of the deck
// and the buttons that open it, in the menu and in the journey.
import { t } from '../i18n/language.js';
import { createImage, createPair, getElement, getLivingImage } from './dom.js';
import { playEffect } from './sound.js';
import { renderTypeIcons } from './table.js';
import { getKnownStats } from './village.js';
import { bestiaryPack } from '../CardData.js';
import { DECK_SIZE } from '../GameEngine.js';
import { statLabels, getStatValue } from '../Stat.js';
import { elementCircle, formatTypes, getTypeName } from '../Type.js';

const SEAL = 'img/emblema.png';
const dialog = getElement('deck');
const openButtons = document.querySelectorAll('.open-deck');
const indexButtons = new Map();
let deck = null;

const getCardImage = card => `img/criaturas/${card.slug}.png`;

function addPreview(button, getCard) {
    const preview = () => { if (getCard()) showCreature(getCard()); };
    button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') preview(); });
    button.addEventListener('focus', preview);
}

function createIndex() {
    getElement('deck-index').replaceChildren(...elementCircle.map(type => {
        const chapter = document.createElement('section');
        const title = document.createElement('h3');
        const thumbs = document.createElement('div');
        chapter.className = 'bestiary-chapter';
        chapter.dataset.type = type;
        title.append(createImage(`img/elementos/${type.toLowerCase()}.png`), getTypeName(type));
        thumbs.className = 'bestiary-thumbs';
        bestiaryPack.filter(card => card.type === type).forEach(card => {
            const button = document.createElement('button');
            button.type = 'button';
            button.append(createImage(SEAL));
            button.addEventListener('click', () => toggle(card));
            addPreview(button, () => deck.canChoose(card.name) ? card : null);
            indexButtons.set(card, button);
            thumbs.append(button);
        });
        chapter.append(title, thumbs);
        return chapter;
    }));
}

function createPlaces() {
    getElement('deck-places').replaceChildren(...Array.from({ length: DECK_SIZE }, (_, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.addEventListener('click', () => toggle(deck.cards[i]));
        addPreview(button, () => deck.cards[i]);
        return button;
    }));
}

function showCreature(card) {
    const page = getElement('deck-page');
    page.dataset.type = card?.type ?? '';
    page.classList.toggle('empty', !card);
    getElement('deck-art').src = card ? getLivingImage(card) : SEAL;
    getElement('deck-name').innerText = card?.label ?? t('Nenhuma página aberta');
    getElement('deck-type').innerText = card ? formatTypes(card.types) : t('Vença uma partida para abrir as primeiras.');
    getElement('deck-stats').hidden = !card;
    if (!card) {
        getElement('deck-type-icons').replaceChildren();
        return;
    }
    renderTypeIcons(getElement('deck-type-icons'), card);
    getElement('deck-stats').replaceChildren(...getKnownStats().map(stat => createPair(statLabels[stat], getStatValue(card, stat))));
}

function describeDeck() {
    if (!deck.size) return t('Escolha até {size} criaturas do seu Bestiário. Sem escolher, o baralho vem do sorteio.', { size: DECK_SIZE });
    if (deck.isFull) return t('{size} de {size} criaturas. O baralho está completo.', { size: DECK_SIZE });
    return t('{chosen} de {size} criaturas. O sorteio completa o resto.', { chosen: deck.size, size: DECK_SIZE });
}

function update() {
    indexButtons.forEach((button, card) => {
        const isOpen = deck.canChoose(card.name);
        const isChosen = deck.has(card.name);
        button.className = isOpen ? '' : 'sealed';
        button.classList.toggle('chosen', isChosen);
        button.disabled = !isOpen;
        button.setAttribute('aria-label', isOpen ? card.label : t('Página lacrada de {group}', { group: getTypeName(card.type) }));
        button.setAttribute('aria-pressed', isChosen);
        button.firstChild.src = isOpen ? getCardImage(card) : SEAL;
    });
    [...getElement('deck-places').children].forEach((button, i) => {
        const card = deck.cards[i];
        button.disabled = !card;
        button.setAttribute('aria-label', card ? t('Tirar {creature}', { creature: card.label }) : t('Lugar vago'));
        button.replaceChildren(...card ? [createImage(getCardImage(card))] : []);
    });
    getElement('deck-progress').innerText = describeDeck();
    getElement('deck-on').checked = deck.isOn;
    getElement('deck-on').disabled = !deck.size;
    getElement('deck-clear').disabled = !deck.size;
    updateDeckButtons();
}

function updateDeckButtons() {
    openButtons.forEach(button => {
        button.querySelector('.bestiary-count').innerText = deck.isOn ? `${deck.size}/${DECK_SIZE}` : t('Sorteio');
    });
}

function toggle(card) {
    const wasChosen = deck.has(card.name);
    const hasChanged = deck.toggle(card.name);
    showCreature(card);
    update();
    if (!hasChanged) getElement('deck-progress').innerText = t('O baralho está cheio. Tire uma criatura para pôr outra.');
    playEffect(!hasChanged ? 'sealedPage' : wasChosen ? 'select' : 'choose');
}

function openDeck() {
    update();
    showCreature(deck.cards[0] ?? bestiaryPack.find(card => deck.canChoose(card.name)) ?? null);
    dialog.showModal();
    playEffect('openBook');
    getElement('deck-close').focus();
}

// onClose: called when the player closes the deck, which may have changed.
export function setupDeck(playerDeck, onClose) {
    deck = playerDeck;
    createIndex();
    createPlaces();
    updateDeckButtons();
    openButtons.forEach(button => button.addEventListener('click', openDeck));
    getElement('deck-on').addEventListener('change', event => {
        deck.setOn(event.target.checked);
        playEffect('select');
        update();
    });
    getElement('deck-clear').addEventListener('click', () => {
        deck.clear();
        playEffect('select');
        update();
        getElement('deck-close').focus();
    });
    getElement('deck-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        playEffect('closeBook');
        onClose();
    });
    // A click outside the book closes it.
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
}
