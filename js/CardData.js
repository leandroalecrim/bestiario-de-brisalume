import { CreatureCard } from './CreatureCard.js';

// Card data: the creatures of Brisalume and lookups derived from them.
function creature(name, type, health, agility, strength, armor, magic, will) {
    return new CreatureCard(name, type, { health, agility, strength, armor, magic, will });
}

export const bestiaryPack = [
    //                                   Vida Agil Força Armad Magia Vont
    creature('Dragão de Chaminé', 'Fogo',     78, 41, 74, 69, 62, 30),
    creature('Armadura Oca', 'Fogo',          44, 32, 66, 88, 35, 57),
    creature('Salamandra Ferreira', 'Fogo',   52, 73, 58, 47, 68, 34),
    creature('Diabrete Cozinheiro', 'Fogo',   31, 86, 42, 29, 79, 46),
    creature('Cão de Forja', 'Fogo',          63, 77, 72, 45, 24, 39),

    creature('Lobisomem de Cachecol', 'Gelo', 66, 81, 76, 39, 21, 37),
    creature('Yeti Padeiro', 'Gelo',          89, 27, 71, 58, 33, 49),
    creature('Bruxa do Degelo', 'Gelo',       37, 54, 23, 34, 91, 61),
    creature('Cavaleiro Congelado', 'Gelo',   57, 36, 69, 83, 28, 48),
    creature('Troll de Geleira', 'Gelo',      92, 22, 84, 61, 26, 28),

    creature('Gosma de Poço', 'Mata',         83, 25, 36, 52, 47, 64),
    creature('Cogumelo Eremita', 'Mata',      59, 28, 32, 46, 78, 67),
    creature('Goblin de Cartola', 'Mata',     38, 84, 53, 37, 56, 50),
    creature('Árvore Rabugenta', 'Mata',      87, 18, 64, 79, 45, 41),
    creature('Centauro Carteiro', 'Mata',     61, 88, 67, 42, 31, 38),
    creature('Javali de Musgo', 'Mata',       74, 58, 81, 65, 19, 28),

    creature('Golem da Ponte', 'Pedra',       81, 15, 73, 94, 22, 43),
    creature('Gárgula Gripada', 'Pedra',      49, 62, 55, 78, 43, 43),
    creature('Anão Mineiro', 'Pedra',         64, 39, 75, 67, 30, 52),
    creature('Minotauro Cartógrafo', 'Pedra', 76, 48, 87, 55, 34, 35),
    creature('Basilisco de Cascalho', 'Pedra', 55, 51, 46, 72, 74, 32),

    creature('Grifo Cata-Vento', 'Raio',      58, 91, 65, 44, 40, 37),
    creature('Harpia Trovoada', 'Raio',       42, 82, 57, 33, 73, 42),
    creature('Mago Despenteado', 'Raio',      35, 45, 20, 31, 96, 66),
    creature('Serpente de Tempestade', 'Raio', 69, 67, 60, 50, 71, 23),
    creature('Ciclope Faroleiro', 'Raio',     85, 26, 82, 56, 48, 31),

    creature('Esqueleto Florido', 'Sombra',   33, 65, 54, 48, 61, 62),
    creature('Vampiro Insone', 'Sombra',      53, 71, 51, 41, 80, 47),
    creature('Fantasma de Sótão', 'Sombra',   27, 75, 24, 63, 76, 69),
    creature('Aranha Bordadeira', 'Sombra',   46, 79, 49, 59, 53, 44),
    creature('Múmia Desenrolada', 'Sombra',   72, 23, 61, 74, 50, 55),
    creature('Corvo Necromante', 'Sombra',    29, 80, 33, 28, 82, 57)
];

export const allCards = [...bestiaryPack];

// Evolution Mode is off: it is not in the menu and no creature evolves yet. The
// engine still supports it, so filling this map ({ name: next name or names })
// and adding a menu button is what it takes to bring it back.
export const evolutionMap = {};

export function getEvolutions(name) {
    return [].concat(evolutionMap[name] ?? []);
}

export function canEvolveInto(fromName, toName) {
    return fromName === toName ||
        getEvolutions(fromName).some(next => canEvolveInto(next, toName));
}

export const cardCatalog = new Map(allCards.map(card => [card.name, card]));

// Cards that start an Evolution Mode game: the ones that can evolve and that no
// other card evolves into.
export function getEvolutionPack() {
    const evolved = new Set(Object.values(evolutionMap).flat());
    return allCards.filter(card => evolutionMap[card.name] && !evolved.has(card.name));
}
