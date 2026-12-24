// Translates what index.html already has, and changes the language of the game in a dialog
// with all of them.
import { getElement } from './dom.js';
import { playEffect } from './sound.js';
import { language, languages, t } from '../i18n/language.js';
import { isStorageBlocked, storage } from '../storage.js';

export const LANGUAGE_KEY = 'bestiario-de-brisalume:idioma';
const attributes = ['aria-label', 'title'];

const dialog = getElement('language-dialog');

// The names of the other languages, for who can't read the one of the page.
export const otherLanguageNames = Object.keys(languages).filter(id => id !== language).map(id => languages[id].name).join(' · ');

export function translatePage() {
    if (languages[language].texts) {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode;
            const text = node.data.trim();
            if (text) node.data = node.data.replace(text, () => t(text));
        }
        attributes.forEach(name => document.querySelectorAll(`body [${name}]`).forEach(element =>
            element.setAttribute(name, t(element.getAttribute(name)))));
        document.title = t(document.title);
        const description = document.querySelector('meta[name="description"]');
        description.content = t(description.content);
        document.querySelector('link[rel="manifest"]').href = `manifest.${language}.webmanifest`;
    }
    // The page waits for it (see style.css), so nobody sees the texts changing.
    document.documentElement.dataset.ready = '';
}

// The texts are read only once, when the page opens, so it has to open again.
function changeLanguage(id) {
    if (isStorageBlocked) {
        // Without a place to keep the choice, it goes in the address (see index.html).
        const address = new URL(location.href);
        address.searchParams.set('idioma', id);
        location.replace(address);
        return;
    }
    try {
        storage.setItem(LANGUAGE_KEY, id);
    } catch {
        // Without room for the choice, the page would open in the same language.
        return;
    }
    location.reload();
}

// onStay: called when the dialog closes in the same language.
export function openLanguageDialog(onStay = () => {}) {
    dialog.addEventListener('close', () => {
        if (dialog.returnValue && dialog.returnValue !== language) changeLanguage(dialog.returnValue);
        else onStay();
    }, { once: true });
    dialog.returnValue = '';
    dialog.showModal();
}

export function setupLanguage() {
    const button = getElement('change-language');
    button.innerText = languages[language].short;
    button.title = otherLanguageNames;
    button.setAttribute('aria-label', `${t('Mudar o idioma')} (${otherLanguageNames})`);
    button.addEventListener('click', () => {
        playEffect('select');
        openLanguageDialog();
    });
    getElement('language-options').replaceChildren(...Object.entries(languages).map(([id, { name }]) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = id === language ? 'primary-action' : 'primary-action secondary';
        option.lang = id;
        option.innerText = name;
        if (id === language) {
            option.setAttribute('aria-current', 'true');
            option.autofocus = true;
        }
        option.addEventListener('click', () => dialog.close(id));
        return option;
    }));
}
