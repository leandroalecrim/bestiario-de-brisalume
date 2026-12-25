import { CreatureCard } from './CreatureCard.js';

// Card data: the creatures of Brisalume and lookups derived from them.
function creature(name, type, health, agility, strength, armor, magic, will) {
    return new CreatureCard(name, type, { health, agility, strength, armor, magic, will });
}

export const bestiaryPack = [
    //                                       Vida Agil Força Armad Magia Vont
    creature('Dragão Friorento', 'Fogo',      77, 44, 73, 68, 62, 35),
    creature('Armadura Desabitada', 'Fogo',   43, 31, 62, 83, 34, 52),
    creature('Salamandra Esquentada', 'Fogo', 52, 73, 59, 50, 68, 37),
    creature('Diabrete Apimentado', 'Fogo',   27, 87, 44, 25, 80, 42),
    creature('Cão Chamuscado', 'Fogo',        69, 83, 78, 51, 30, 45),
    creature('Fênix Atrasada', 'Fogo',        88, 38, 46, 42, 73, 61),
    creature('Quimera Briguenta', 'Fogo',     72, 64, 81, 52, 54, 36),
    creature('Ogro Churrasqueiro', 'Fogo',    84, 30, 82, 55, 30, 52),
    creature('Lhama Inflamável', 'Fogo',      68, 82, 52, 42, 68, 58),
    creature('Lagosta de Molho', 'Fogo',      66, 26, 66, 82, 52, 38),

    creature('Lobisomem Rouco', 'Gelo',       72, 87, 82, 45, 27, 43),
    creature('Yeti Mão-na-Massa', 'Gelo',     89, 23, 82, 60, 29, 43),
    creature('Bruxa Resfriada', 'Gelo',       31, 48, 17, 28, 85, 51),
    creature('Cavaleiro Indeciso', 'Gelo',    58, 32, 74, 88, 24, 52),
    creature('Troll Distraído', 'Gelo',       92, 16, 82, 74, 17, 22),
    creature('Mamute Esquecido', 'Gelo',      91, 24, 79, 62, 21, 26),
    creature('Kraken Carente', 'Gelo',        94, 34, 72, 46, 62, 62),
    creature('Boneco de Neve Sensível', 'Gelo',60, 36, 36, 44, 78, 82),
    creature('Morsa Dentista', 'Gelo',        90, 30, 76, 78, 40, 52),
    creature('Urso Sem Sono', 'Gelo',         90, 28, 88, 60, 24, 34),

    creature('Gosma Enxerida', 'Mata',        97, 42, 53, 69, 64, 81),
    creature('Cogumelo Sem Sossego', 'Mata',  66, 32, 36, 52, 82, 76),
    creature('Goblin Endividado', 'Mata',     46, 90, 59, 45, 64, 56),
    creature('Árvore Resmungona', 'Mata',     92, 30, 72, 91, 54, 50),
    creature('Centauro Apressado', 'Mata',    62, 91, 75, 42, 34, 38),
    creature('Javali Dorminhoco', 'Mata',     82, 66, 94, 74, 32, 41),
    creature('Unicórnio Vaidoso', 'Mata',     50, 91, 44, 40, 81, 58),
    creature('Espantalho Hospitaleiro', 'Mata',60, 28, 36, 56, 50, 83),
    creature('Caracol Mochileiro', 'Mata',    86,  8, 58, 88, 60, 72),
    creature('Fada Míope', 'Mata',            40, 80, 22, 34, 86, 52),
    creature('Carnívora Vegetariana', 'Mata', 80, 22, 91, 50, 69, 36),

    creature('Golem Boa-Praça', 'Pedra',      88, 24, 82, 97, 27, 48),
    creature('Gárgula Espirrenta', 'Pedra',   52, 74, 62, 86, 44, 48),
    creature('Anão Colecionador', 'Pedra',    74, 40, 91, 78, 31, 58),
    creature('Minotauro Perdido', 'Pedra',    88, 58, 94, 62, 41, 42),
    creature('Basilisco Encabulado', 'Pedra', 74, 64, 56, 86, 88, 46),
    creature('Mímico Guloso', 'Pedra',        72, 26, 95, 88, 30, 40),
    creature('Esfinge Linguaruda', 'Pedra',   88, 24, 60, 90, 95, 56),
    creature('Medusa Cacheada', 'Pedra',      70, 46, 40, 58, 93, 56),
    creature('Toupeira Detetive', 'Pedra',    52, 54, 90, 68, 34, 58),
    creature('Fóssil Festeiro', 'Pedra',      88, 28, 94, 92, 30, 46),

    creature('Grifo Zonzo', 'Raio',           52, 84, 60, 36, 35, 26),
    creature('Harpia Desafinada', 'Raio',     44, 80, 57, 37, 69, 42),
    creature('Mago Descabelado', 'Raio',      30, 44, 22, 28, 94, 54),
    creature('Serpente Encrespada', 'Raio',   84, 82, 75, 65, 86, 38),
    creature('Ciclope Arregalado', 'Raio',    97, 38, 94, 68, 60, 43),
    creature('Gênio Desligado', 'Raio',       74, 54, 38, 41, 91, 34),
    creature('Autômato Enguiçado', 'Raio',    68, 40, 86, 88, 30, 42),
    creature('Gremlin Eletricista', 'Raio',   44, 83, 52, 34, 73, 44),
    creature('Nuvem Passageira', 'Raio',      76, 58, 24, 30, 82, 44),
    creature('Vaga-Lume Econômico', 'Raio',   42, 80, 30, 54, 74, 66),

    creature('Esqueleto Jardineiro', 'Sombra',49, 81, 70, 64, 77, 78),
    creature('Vampiro Bocejador', 'Sombra',   51, 74, 49, 39, 82, 48),
    creature('Fantasma Remendado', 'Sombra',  35, 83, 32, 71, 84, 77),
    creature('Aranha Prendada', 'Sombra',     55, 88, 58, 68, 62, 53),
    creature('Múmia Enrolada', 'Sombra',      82, 20, 72, 84, 47, 58),
    creature('Corvo Fofoqueiro', 'Sombra',    31, 79, 35, 30, 82, 55),
    creature('Gata Supersticiosa', 'Sombra',  40, 95, 36, 32, 64, 68),
    creature('Bicho-Papão Assustado', 'Sombra',90, 80, 70, 46, 44, 42),
    creature('Morcego do Contra', 'Sombra',   48, 76, 52, 40, 56, 84),
    creature('Zumbi Maratonista', 'Sombra',   90, 60, 71, 34, 28, 50),
    creature('Abóbora Fora de Época', 'Sombra',60, 24, 48, 78, 74, 48)
];

// Creatures that only come to the village for an event (see Events.js). They stay out
// of the pack, so the other games and the complete book don't depend on the date.
export const visitors = [
    //                                       Vida Agil Força Armad Magia Vont
    creature('Rena Estagiária', 'Raio',       62, 87, 50, 42, 76, 46),
    creature('Duende Embrulhão', 'Mata',      62, 85, 44, 58, 84, 68),
    creature('Sapo Fogueteiro', 'Fogo',       78, 86, 52, 54, 86, 42),
    creature('Cuco Adiantado', 'Sombra',      52, 90, 48, 70, 62, 72),
    creature('Pinguim Folião', 'Gelo',        64, 86, 46, 56, 82, 66),
    creature('Tatu Batuqueiro', 'Pedra',      86, 50, 82, 88, 44, 52)
];

export const cardCatalog = new Map([...bestiaryPack, ...visitors].map(card => [card.name, card]));
