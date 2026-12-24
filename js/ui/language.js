// Translates what index.html already has, and changes the language of the game.
import { getElement } from './dom.js';
import { language, languages, t } from '../i18n/language.js';
import { isStorageBlocked, storage } from '../storage.js';

export const LANGUAGE_KEY = 'bestiario-de-brisalume:idioma';
const attributes = ['aria-label', 'title'];

// The language the button changes to.
export const otherLanguage = Object.keys(languages).find(id => id !== language);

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
export function changeLanguage(id = otherLanguage) {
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

export function setupLanguage() {
    const button = getElement('change-language');
    const { name, short, play } = languages[otherLanguage];
    button.lang = otherLanguage;
    button.innerText = short;
    button.title = name;
    button.setAttribute('aria-label', play);
    button.addEventListener('click', () => changeLanguage());
}
