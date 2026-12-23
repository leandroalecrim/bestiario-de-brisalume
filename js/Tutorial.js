// The guided game: a real game with chosen cards, where the first duels teach
// one rule each and the rest is played freely against the easy opponent. No DOM:
// the page (js/ui/tutorial.js) shows what the guide says.
import { cardCatalog } from './CardData.js';
import { Game, HAND_SIZE } from './GameEngine.js';
import { statLabels } from './Stat.js';

// Who teaches. It stays out of both decks.
export const GUIDE = 'Gosma Enxerida';

// In the order they come to the hand. The lessons depend on the first ones, and the
// others were picked so that going for an unlit lantern wins almost every time.
const cardNames = {
    you: [
        'Javali Dorminhoco', 'Cogumelo Sem Sossego', 'Harpia Desafinada',
        'Fantasma Remendado', 'Árvore Resmungona', 'Esqueleto Jardineiro',
        'Basilisco Encabulado', 'Dragão Friorento', 'Lobisomem Rouco',
        'Gata Supersticiosa', 'Grifo Zonzo', 'Anão Colecionador'
    ],
    opponent: [
        'Corvo Fofoqueiro', 'Armadura Desabitada', 'Mamute Esquecido',
        'Golem Boa-Praça', 'Serpente Encrespada', 'Centauro Apressado',
        'Ciclope Arregalado', 'Goblin Endividado', 'Troll Distraído',
        'Mago Descabelado', 'Salamandra Esquentada', 'Cão Chamuscado'
    ]
};

// One for each of the first duels.
// steps: said before the duel, one at a time. prompt: said when you choose.
// Both have a text and what it points at: 'lanterns', 'hand', 'hint' or a
// { card, stat }.
// rival: what the opponent plays, with a stat when it attacks.
// correct(card, stat): what to say when the choice would spoil the lesson, or null.
// comment(battles): said after the duel.
export const lessons = [
    {
        steps: [
            { text: 'Cada atributo é um lampião da vila. Quem acender 4 dos 6 primeiro vence a partida.', focus: 'lanterns' },
            { text: 'Esta é a sua mão. Cada criatura tem um elemento e seis atributos, e luta uma vez só.', focus: 'hand' }
        ],
        prompt: {
            text: 'Você ataca primeiro. A sua Força enfrenta a Armadura do oponente. Toque na Força do Javali!',
            focus: { card: 'Javali Dorminhoco', stat: 'Strength' }
        },
        rival: { card: 'Corvo Fofoqueiro' },
        correct: (card, stat) => card === 'Javali Dorminhoco' && stat === 'Strength' ? null
            : 'Já espiei esse também! Mas comece pela Força do Javali Dorminhoco, que está em destaque.',
        comment: ({ you, opponent }) =>
            `Força ${you.value} contra Armadura ${opponent.value}: o maior valor vence. O lampião de Força é seu, e quem vence ataca de novo.`
    },
    {
        prompt: {
            text: 'Espiei a sua mão: o Cogumelo tem Magia 82! Ela enfrenta a Vontade do oponente. Toque nela, ninguém segura isso.',
            focus: { card: 'Cogumelo Sem Sossego', stat: 'Magic' }
        },
        rival: { card: 'Armadura Desabitada' },
        correct: (card, stat) => card === 'Cogumelo Sem Sossego' && stat === 'Magic' ? null
            : 'Confie em mim! Toque na Magia do Cogumelo Sem Sossego, que está em destaque.',
        comment: ({ you, opponent }) =>
            `Ops! Mata é fraca contra Fogo, e a sua Magia ${you.baseValue} virou ${you.value}. A Vontade ${opponent.value} venceu: quem responde também acende lampião.`
    },
    {
        prompt: {
            text: 'Ele atacou com Força, e a dica diz Fogo ou Gelo. Os dois são fortes contra Mata e fracos contra Sombra. Quem responde?',
            focus: 'hint'
        },
        rival: { card: 'Mamute Esquecido', stat: 'Strength' },
        correct: card => ({
            'Árvore Resmungona': 'A Armadura 91 é tentadora, mas a Árvore é de Mata, e Fogo e Gelo batem mais forte nela. Procure alguém de Sombra.',
            'Harpia Desafinada': 'A Armadura 37 da Harpia é pouco para segurar esse ataque. Procure alguém de Sombra.'
        })[card] ?? null,
        comment: ({ opponent }) =>
            `Boa! A Força ${opponent.baseValue} do Mamute virou ${opponent.value} contra Sombra. Você acendeu Armadura e volta a atacar.`
    },
    {
        prompt: {
            text: 'O lampião de Vontade é dele, mas dá para tomar: vença um duelo com Vontade. O Esqueleto tem 78!',
            focus: { card: 'Esqueleto Jardineiro', stat: 'Will' }
        },
        rival: { card: 'Golem Boa-Praça' },
        correct: (card, stat) => stat === 'Will' ? null
            : `Com ${statLabels[stat]} você não toma o lampião dele. Ataque com Vontade.`,
        comment: () => 'Você tomou o lampião de Vontade! Já são 3 seus, e falta só um para vencer.'
    },
    {
        prompt: {
            text: 'Agora é com você! Escolha um lampião apagado: Vida enfrenta Vida, Agilidade enfrenta Agilidade, e Magia enfrenta Vontade.',
            focus: 'hand'
        }
    }
];

const freePrompts = {
    you: { text: 'Você ataca. Procure um número alto em um lampião que ainda não é seu.', focus: 'hand' },
    opponent: { text: 'Leia a dica da carta fechada e escolha quem responde. Toque em um elemento para ver contra quem ele é forte ou fraco.', focus: 'hint' }
};

function getFreeComment({ winner, lantern }, isOver) {
    if (isOver) return winner === 'you' ? 'O quarto lampião! A vila está iluminada, e eu vi tudo de pertinho.' : 'A partida acabou. Dá para tentar de novo quando quiser!';
    if (winner === 'you') return lantern ? 'Muito bem, mais um lampião! Você continua atacando.' : 'Você venceu, mas esse lampião já era seu. Tente um que ainda não é.';
    if (winner === 'opponent') return 'Essa foi dele. Quem vence ataca, então agora você responde.';
    return 'Empate! Nenhum lampião se acende, e o ataque muda de lado.';
}

export class TutorialGame extends Game {
    constructor(options = {}) {
        super({ ...options, mode: 'classic', difficulty: 'easy' });
    }

    // Always the same cards, in the same order.
    deal() {
        Object.entries(cardNames).forEach(([player, names]) => {
            const cards = names.map(name => cardCatalog.get(name));
            this.hands[player] = cards.slice(0, HAND_SIZE);
            // The next card is taken from the end of the deck.
            this.decks[player] = cards.slice(HAND_SIZE).reverse();
        });
    }

    get #lesson() {
        return lessons[this.duels] ?? null;
    }

    get steps() {
        return this.#lesson?.steps ?? [];
    }

    get prompt() {
        return this.#lesson?.prompt ?? freePrompts[this.attacker];
    }

    getCorrection(card, stat) {
        return this.#lesson?.correct?.(card.name, stat) ?? null;
    }

    // result: what the last answerAttack returned.
    getComment(result) {
        return lessons[this.duels - 1]?.comment?.(result.battles) ?? getFreeComment(result, this.isOver);
    }

    pickOpponentAttack() {
        const rival = this.#lesson?.rival;
        return rival ? { card: cardCatalog.get(rival.card), stat: rival.stat, helper: null } : super.pickOpponentAttack();
    }

    pickOpponentAnswer() {
        const rival = this.#lesson?.rival;
        return rival ? { card: cardCatalog.get(rival.card), helper: null } : super.pickOpponentAnswer();
    }
}
