import { t } from './i18n/language.js';

// name: in Portuguese in every language, because the saved games, the image and the
// challenge of the day depend on it. The page shows the label.
export class CreatureCard {
    constructor(name, type, { health, agility, strength, armor, magic, will }) {
        this.name = name;
        // The creature's element. The rules also accept an array of two.
        this.types = [].concat(type);
        this.type = this.types[0];
        this.health = health;
        this.agility = agility;
        this.strength = strength;
        this.armor = armor;
        this.magic = magic;
        this.will = will;
    }

    get label() {
        return t(this.name);
    }

    // File name of the card's art: "Gosma Enxerida" → "gosma-enxerida".
    get slug() {
        return this.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }
}
