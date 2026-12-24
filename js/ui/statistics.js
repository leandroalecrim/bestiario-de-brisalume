// The statistics in the Bestiary: the results and the modes on one page, and the
// creatures the player uses the most on the other.
import { createImage, createPair, getElement, getLivingImage } from './dom.js';
import { getMode } from '../Modes.js';

// Creatures listed below the most used one.
const RUNNERS_UP = 5;

const page = getElement('stats-page');
let statistics = null;
let openCreature = null;

const getCardImage = card => `img/criaturas/${card.slug}.png`;
const count = (amount, one, many) => `${amount} ${amount === 1 ? one : many}`;
const formatShare = (part, total) => `${Math.round(100 * part / total)}%`;
const describeUse = ({ duels, wins }) => `${count(duels, 'duelo', 'duelos')}, ${count(wins, 'vencido', 'vencidos')}`;

function createText(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
}

function createModeRow({ id, games, wins }) {
    const row = document.createElement('li');
    row.append(
        createText('strong', getMode(id).name),
        createText('span', `${count(wins, 'vitória', 'vitórias')} em ${count(games, 'partida', 'partidas')}`),
        createText('b', formatShare(wins, games))
    );
    return row;
}

function createCreatureRow(use) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.append(createImage(getCardImage(use.card)), createText('strong', use.card.name), createText('span', describeUse(use)));
    button.addEventListener('click', () => openCreature(use.card));
    row.append(button);
    return row;
}

function fillResults() {
    const { totals, games, streak, best } = statistics;
    getElement('stats-progress').innerText = games ? count(games, 'partida terminada', 'partidas terminadas')
        : 'Termine uma partida para começar a contar. As que você jogou antes de esta página existir não entram.';
    getElement('stats-totals').replaceChildren(
        createPair('Vitórias', totals.win), createPair('Derrotas', totals.loss), createPair('Empates', totals.draw),
        createPair('Aproveitamento', games ? formatShare(totals.win, games) : '–'),
        createPair('Sequência atual', streak), createPair('Maior sequência', best)
    );
    getElement('stats-modes-title').hidden = !games;
    getElement('stats-modes').replaceChildren(...statistics.modes.map(createModeRow));
}

function fillCreatures() {
    const [favorite, ...others] = statistics.creatures;
    const art = getElement('stats-art');
    page.classList.toggle('empty', !favorite);
    art.src = favorite ? getLivingImage(favorite.card) : 'img/emblema.png';
    page.dataset.type = favorite?.card.type ?? '';
    getElement('stats-name').innerText = favorite?.card.name ?? 'Ninguém ainda';
    getElement('stats-use').innerText = favorite ? describeUse(favorite) : 'As criaturas que lutam por você aparecem aqui.';
    getElement('stats-creatures').replaceChildren(...others.slice(0, RUNNERS_UP).map(createCreatureRow));
    getElement('stats-open').hidden = !favorite;
}

export function showStatistics() {
    fillResults();
    fillCreatures();
    // Restarts the page-turn animation.
    page.classList.remove('turning');
    void page.offsetWidth;
    page.classList.add('turning');
    page.scrollTop = 0;
    getElement('stats-book').scrollTop = 0;
}

// onOpenCreature: shows the page of a creature.
export function setupStatistics(playerStatistics, onOpenCreature) {
    statistics = playerStatistics;
    openCreature = onOpenCreature;
    getElement('stats-open').addEventListener('click', () => openCreature(statistics.creatures[0].card));
}
