// The index of a book with one element at a time: a tab for each group of creatures, with how
// many of them the player has, and the small pictures of the group that is open.
import { t } from '../i18n/language.js';
import { createImage, getElement } from './dom.js';
import { playEffect } from './sound.js';
import { elementCircle, getTypeName } from '../Type.js';

export const getElementGroups = cards => elementCircle.map(type => ({
    id: type, name: getTypeName(type), icon: `img/elementos/${type.toLowerCase()}.png`, cards: cards.filter(card => card.type === type)
}));

// index: the id of the element that holds the index. groups: { id, name, icon, cards } of each tab.
// createButton: makes the button of a creature.
export function createElementTabs(index, groups, createButton) {
    const list = document.createElement('div');
    list.className = 'element-tabs';
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', t('Elementos'));

    const parts = groups.map(({ id, name, icon, cards }) => {
        const tab = document.createElement('button');
        const count = document.createElement('span');
        const chapter = document.createElement('section');
        const title = document.createElement('h3');
        const thumbs = document.createElement('div');
        tab.type = 'button';
        tab.id = `${index}-tab-${id}`;
        tab.title = name;
        tab.dataset.type = id;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', `${index}-${id}`);
        tab.append(createImage(icon), count);
        chapter.id = `${index}-${id}`;
        chapter.className = 'bestiary-chapter';
        chapter.dataset.type = id;
        chapter.setAttribute('role', 'tabpanel');
        chapter.setAttribute('aria-labelledby', tab.id);
        title.append(createImage(icon), name);
        thumbs.className = 'bestiary-thumbs';
        thumbs.append(...cards.map(createButton));
        chapter.append(title, thumbs);
        return { id, name, cards, tab, count, chapter };
    });

    function show(id) {
        parts.forEach(({ id: other, tab, chapter }) => {
            const isShown = other === id;
            tab.setAttribute('aria-selected', isShown);
            tab.tabIndex = isShown ? 0 : -1;
            chapter.hidden = !isShown;
        });
    }

    parts.forEach(({ id, tab }, i) => {
        tab.addEventListener('click', () => {
            show(id);
            playEffect('select');
        });
        tab.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            // Here the arrows change tabs, not pages.
            event.stopPropagation();
            const next = parts[(i + (event.key === 'ArrowRight' ? 1 : -1) + parts.length) % parts.length].tab;
            next.focus();
            next.click();
        });
    });

    list.append(...parts.map(({ tab }) => tab));
    getElement(index).replaceChildren(list, ...parts.map(({ chapter }) => chapter));
    show(parts[0].id);

    return {
        // Opens the tab of a creature.
        showCard: card => show(parts.find(({ cards }) => cards.includes(card)).id),
        // isOwned, isNew: say if a creature counts for the number and for the dot of its tab.
        update(isOwned, isNew = () => false) {
            parts.forEach(({ name, cards, tab, count }) => {
                const owned = cards.filter(isOwned).length;
                const hasNew = cards.some(isNew);
                count.innerText = `${owned}/${cards.length}`;
                tab.classList.toggle('new', hasNew);
                const values = { group: name, open: owned, total: cards.length };
                tab.setAttribute('aria-label', hasNew ? t('{group}, {open} de {total}, com página nova', values) : t('{group}, {open} de {total}', values));
            });
        }
    };
}
