// The language of the page. The texts are written in Portuguese where they are used, and
// each other language has a dictionary from them, like en.js. No DOM besides the lang of
// the page, chosen in the first lines of index.html; the tests, without a page, run in Portuguese.
//
// To add a language: its dictionary, a line in the list below, its code in index.html and
// a manifest for the installed game. The tests say what the dictionary still misses.
import { en } from './en.js';
import { es, esByCountry } from './es.js';
import { fr } from './fr.js';
import { country } from './country.js';

const DEFAULT_LANGUAGE = 'pt-BR';
// name: how the language calls itself. short: what the button of the menu shows.
// byCountry: the texts that change in some countries (see country.js).
export const languages = {
    'pt-BR': { name: 'Português', short: 'PT', texts: null },
    en: { name: 'English', short: 'EN', texts: en },
    es: { name: 'Español', short: 'ES', texts: es, byCountry: esByCountry },
    fr: { name: 'Français', short: 'FR', texts: fr }
};

const pageLanguage = globalThis.document?.documentElement.lang;
export const language = Object.hasOwn(languages, pageLanguage) ? pageLanguage : DEFAULT_LANGUAGE;
const { byCountry } = languages[language];
const texts = byCountry?.[country] ? { ...languages[language].texts, ...byCountry[country] } : languages[language].texts;

// The text in the language of the page, with each {name} replaced by its value. Without a
// translation it stays in Portuguese.
export const t = (text, values = {}) =>
    (texts?.[text] ?? text).replace(/\{(\w+)\}/g, (_, name) => values[name]);
