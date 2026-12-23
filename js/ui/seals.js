// The achievements in the Bestiary: the index of the seals, the page of each one,
// and the notice of the ones a game earned.
import { createImage, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { achievementChapters, achievements } from '../Achievements.js';

const page = getElement('seal-page');
const news = getElement('seal-news');
const indexButtons = new Map();
// Seals earned on this visit that the player hasn't looked at yet.
const unread = new Set();
let earned = null;
let shownSeal = null;

const getSealImage = ({ id }) => `img/selos/${id}.png`;

function createIndex() {
    getElement('seal-index').replaceChildren(...achievementChapters.map(({ id, name }) => {
        const chapter = document.createElement('section');
        const title = document.createElement('h3');
        const seals = document.createElement('div');
        chapter.className = 'bestiary-chapter';
        chapter.dataset.chapter = id;
        title.append(name);
        seals.className = 'seal-thumbs';
        achievements.filter(achievement => achievement.chapter === id).forEach(achievement => {
            const button = document.createElement('button');
            button.type = 'button';
            button.append(createImage(getSealImage(achievement)));
            button.addEventListener('click', () => turnToSeal(achievement));
            indexButtons.set(achievement, button);
            seals.append(button);
        });
        chapter.append(title, seals);
        return chapter;
    }));
}

function updateIndex() {
    indexButtons.forEach((button, achievement) => {
        const { id, name } = achievement;
        const isEarned = earned.has(id);
        const isNew = unread.has(id);
        button.className = isEarned ? '' : 'missing';
        button.classList.toggle('new', isNew);
        button.setAttribute('aria-label', `${name}, ${!isEarned ? 'falta conquistar' : isNew ? 'selo novo' : 'conquistado'}`);
        if (achievement === shownSeal) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
    });
    getElement('seal-progress').innerText = earned.isComplete
        ? 'Todos os selos são seus!'
        : `${earned.size} de ${achievements.length} selos conquistados`;
    updateSealCount();
}

function updateSealCount() {
    getElement('seal-count').innerText = `${earned.size}/${achievements.length}`;
}

// Shows a seal or, without one, the first new one or the last one shown.
export function showSeal(achievement = achievements.find(({ id }) => unread.has(id)) ?? shownSeal ?? achievements[0]) {
    const { id, name, chapter, goal, phrase } = achievement;
    const isEarned = earned.has(id);
    const progress = isEarned ? null : earned.getProgress(achievement);
    shownSeal = achievement;
    unread.delete(id);

    page.dataset.chapter = chapter;
    page.classList.toggle('missing', !isEarned);
    getElement('seal-art').src = getSealImage(achievement);
    getElement('seal-name').innerText = name;
    getElement('seal-state').innerText = isEarned ? 'Conquistado' : progress ? `${progress[0]} de ${progress[1]}` : 'Falta conquistar';
    getElement('seal-phrase').innerText = phrase;
    getElement('seal-phrase').hidden = !isEarned;
    getElement('seal-goal').innerText = goal;

    // Restarts the page-turn animation.
    page.classList.remove('turning');
    void page.offsetWidth;
    page.classList.add('turning');
    page.scrollTop = 0;
    getElement('seal-book').scrollTop = 0;
    updateIndex();
}

function turnToSeal(achievement) {
    showSeal(achievement);
    playEffect(earned.has(achievement.id) ? 'turnPage' : 'sealedPage');
}

// Goes to the next seal in a direction (1 or -1), around the book.
export function turnSeal(direction) {
    const count = achievements.length;
    turnToSeal(achievements[(achievements.indexOf(shownSeal) + direction + count) % count]);
}

// Shows the seals the last game earned, before an element of the menu or of the
// journey; none hides the notice. onOpen: called with the seal the player taps.
export function showEarnedSeals(seals, place, onOpen) {
    seals.forEach(({ id }) => unread.add(id));
    updateSealCount();
    place.before(news);
    news.hidden = !seals.length;
    if (seals.length) playEffect('newSeal');
    getElement('seal-news-title').innerText = seals.length === 1 ? 'Conquista nova' : `${seals.length} conquistas novas`;
    getElement('seal-news-list').replaceChildren(...seals.map(achievement => {
        const button = document.createElement('button');
        const name = document.createElement('span');
        button.type = 'button';
        name.innerText = achievement.name;
        button.append(createImage(getSealImage(achievement)), name);
        button.addEventListener('click', () => onOpen(achievement));
        return button;
    }));
}

export function setupSeals(playerAchievements) {
    earned = playerAchievements;
    createIndex();
    updateSealCount();
}
