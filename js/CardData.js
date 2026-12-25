import { CreatureCard } from './CreatureCard.js';

// Card data: the creatures of Brisalume and lookups derived from them.
function creature(name, type, health, agility, strength, armor, magic, will) {
    return new CreatureCard(name, type, { health, agility, strength, armor, magic, will });
}

export const bestiaryPack = [
    //                                       Vida Agil Força Armad Magia Vont
    creature('Dragão Friorento', 'Fogo',      83, 46, 79, 74, 67, 35),
    creature('Armadura Desabitada', 'Fogo',   43, 31, 65, 87, 34, 52),
    creature('Salamandra Esquentada', 'Fogo', 55, 76, 61, 50, 71, 37),
    creature('Diabrete Apimentado', 'Fogo',   27, 87, 44, 25, 80, 42),
    creature('Cão Chamuscado', 'Fogo',        69, 83, 78, 51, 30, 45),
    creature('Fênix Atrasada', 'Fogo',        88, 38, 46, 42, 73, 61),
    creature('Quimera Briguenta', 'Fogo',     74, 66, 84, 52, 56, 36),
    creature('Ogro Churrasqueiro', 'Fogo',    86, 30, 84, 55, 30, 54),
    creature('Lhama Inflamável', 'Fogo',      68, 82, 52, 42, 68, 58),
    creature('Lagosta de Molho', 'Fogo',      70, 26, 68, 85, 56, 38),

    creature('Lobisomem Rouco', 'Gelo',       72, 87, 82, 45, 27, 43),
    creature('Yeti Mão-na-Massa', 'Gelo',     89, 23, 82, 60, 29, 43),
    creature('Bruxa Resfriada', 'Gelo',       31, 48, 17, 28, 85, 51),
    creature('Cavaleiro Indeciso', 'Gelo',    53, 32, 65, 79, 24, 44),
    creature('Troll Distraído', 'Gelo',       86, 16, 78, 70, 17, 22),
    creature('Mamute Esquecido', 'Gelo',      91, 24, 79, 62, 21, 26),
    creature('Kraken Carente', 'Gelo',        91, 34, 68, 42, 58, 58),
    creature('Boneco de Neve Sensível', 'Gelo',62, 36, 36, 44, 80, 84),
    creature('Morsa Dentista', 'Gelo',        87, 30, 66, 68, 40, 52),
    creature('Urso Sem Sono', 'Gelo',         90, 28, 88, 60, 24, 34),

    creature('Gosma Enxerida', 'Mata',        97, 42, 53, 69, 64, 81),
    creature('Cogumelo Sem Sossego', 'Mata',  63, 32, 36, 50, 82, 71),
    creature('Goblin Endividado', 'Mata',     46, 90, 59, 45, 64, 56),
    creature('Árvore Resmungona', 'Mata',     97, 30, 76, 91, 57, 53),
    creature('Centauro Apressado', 'Mata',    62, 91, 75, 42, 34, 38),
    creature('Javali Dorminhoco', 'Mata',     87, 71, 94, 78, 32, 41),
    creature('Unicórnio Vaidoso', 'Mata',     50, 91, 44, 40, 81, 58),
    creature('Espantalho Hospitaleiro', 'Mata',60, 28, 36, 56, 50, 83),
    creature('Caracol Mochileiro', 'Mata',    86,  8, 58, 88, 60, 72),
    creature('Fada Míope', 'Mata',            34, 78, 22, 30, 84, 48),
    creature('Carnívora Vegetariana', 'Mata', 80, 22, 91, 50, 69, 36),

    creature('Golem Boa-Praça', 'Pedra',      85, 19, 77, 97, 26, 43),
    creature('Gárgula Espirrenta', 'Pedra',   50, 63, 56, 79, 44, 44),
    creature('Anão Colecionador', 'Pedra',    64, 38, 85, 68, 29, 54),
    creature('Minotauro Perdido', 'Pedra',    83, 55, 94, 62, 41, 42),
    creature('Basilisco Encabulado', 'Pedra', 65, 61, 56, 82, 84, 42),
    creature('Mímico Guloso', 'Pedra',        64, 24, 95, 80, 30, 30),
    creature('Esfinge Linguaruda', 'Pedra',   80, 22, 48, 84, 91, 42),
    creature('Medusa Cacheada', 'Pedra',      52, 40, 40, 48, 87, 46),
    creature('Toupeira Detetive', 'Pedra',    42, 46, 78, 56, 34, 50),
    creature('Fóssil Festeiro', 'Pedra',      82, 26, 92, 90, 28, 40),

    creature('Grifo Zonzo', 'Raio',           52, 84, 60, 36, 35, 26),
    creature('Harpia Desafinada', 'Raio',     46, 84, 59, 37, 73, 42),
    creature('Mago Descabelado', 'Raio',      26, 38, 22, 24, 91, 50),
    creature('Serpente Encrespada', 'Raio',   84, 82, 75, 65, 86, 38),
    creature('Ciclope Arregalado', 'Raio',    97, 38, 94, 68, 60, 43),
    creature('Gênio Desligado', 'Raio',       74, 54, 38, 41, 91, 34),
    creature('Autômato Enguiçado', 'Raio',    68, 40, 86, 88, 30, 42),
    creature('Gremlin Eletricista', 'Raio',   44, 83, 52, 34, 73, 44),
    creature('Nuvem Passageira', 'Raio',      80, 62, 24, 30, 84, 44),
    creature('Vaga-Lume Econômico', 'Raio',   42, 80, 30, 54, 74, 66),

    creature('Esqueleto Jardineiro', 'Sombra',49, 81, 70, 64, 77, 78),
    creature('Vampiro Bocejador', 'Sombra',   51, 69, 49, 39, 78, 45),
    creature('Fantasma Remendado', 'Sombra',  35, 83, 32, 71, 84, 77),
    creature('Aranha Prendada', 'Sombra',     55, 88, 58, 68, 62, 53),
    creature('Múmia Enrolada', 'Sombra',      78, 20, 58, 74, 47, 52),
    creature('Corvo Fofoqueiro', 'Sombra',    31, 79, 35, 30, 82, 55),
    creature('Gata Supersticiosa', 'Sombra',  40, 95, 36, 32, 64, 68),
    creature('Bicho-Papão Assustado', 'Sombra',86, 76, 66, 46, 44, 42),
    creature('Morcego do Contra', 'Sombra',   48, 80, 52, 40, 60, 88),
    creature('Zumbi Maratonista', 'Sombra',   92, 62, 72, 34, 28, 50),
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
