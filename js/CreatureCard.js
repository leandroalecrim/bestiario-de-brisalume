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

    // File name of the card's art: "Gosma Enxerida" → "gosma-enxerida".
    get slug() {
        return this.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }
}
