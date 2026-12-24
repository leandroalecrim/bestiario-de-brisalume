// The statistics in the Bestiary: the results and the modes on one page, and the
// creatures the player uses the most on the other.
import { t } from '../i18n/language.js';
import { createImage, createPair, getElement, getLivingImage } from './dom.js';
import { getMode } from '../Modes.js';

// Creatures listed below the most used one.
const RUNNERS_UP = 5;

const page = getElement('stats-page');
let statistics = null;
let openCreature = null;

const getCardImage = card => `img/criaturas/${card.slug}.png`;
const countDuels = amount => amount === 1 ? t('1 duelo') : t('{amount} duelos', { amount });
const countWonDuels = amount => amount === 1 ? t('1 vencido') : t('{amount} vencidos', { amount });
const countWins = amount => amount === 1 ? t('1 vitória') : t('{amount} vitórias', { amount });
const countGames = amount => amount === 1 ? t('1 partida') : t('{amount} partidas', { amount });
const countEndedGames = amount => amount === 1 ? t('1 partida terminada') : t('{amount} partidas terminadas', { amount });
const formatShare = (part, total) => `${Math.round(100 * part / total)}%`;
const describeUse = ({ duels, wins }) => `${countDuels(duels)}, ${countWonDuels(wins)}`;

function createText(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
}

function createModeRow({ id, games, wins }) {
    const row = document.createElement('li');
    row.append(
        createText('strong', getMode(id).name),
        createText('span', t('{wins} em {games}', { wins: countWins(wins), games: countGames(games) })),
        createText('b', formatShare(wins, games))
    );
    return row;
}

function createCreatureRow(use) {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.append(createImage(getCardImage(use.card)), createText('strong', use.card.label), createText('span', describeUse(use)));
    button.addEventListener('click', () => openCreature(use.card));
    row.append(button);
    return row;
}

function fillResults() {
    const { totals, games, streak, best } = statistics;
    getElement('stats-progress').innerText = games ? countEndedGames(games)
        : t('Termine uma partida para começar a contar. As que você jogou antes de esta página existir não entram.');
    getElement('stats-totals').replaceChildren(
        createPair(t('Vitórias'), totals.win), createPair(t('Derrotas'), totals.loss), createPair(t('Empates'), totals.draw),
        createPair(t('Aproveitamento'), games ? formatShare(totals.win, games) : '–'),
        createPair(t('Sequência atual'), streak), createPair(t('Maior sequência'), best)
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
    getElement('stats-name').innerText = favorite?.card.label ?? t('Ninguém ainda');
    getElement('stats-use').innerText = favorite ? describeUse(favorite) : t('As criaturas que lutam por você aparecem aqui.');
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
