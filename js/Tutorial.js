// The guided game: a real game with chosen cards, where the first duels teach
// one rule each and the rest is played freely against the easy opponent. No DOM:
// the page (js/ui/tutorial.js) shows what the guide says.
import { t } from './i18n/language.js';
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
            { text: t('Estes são os 6 lampiões da vila, cada um com o desenho de um poder. Quem acender 4 primeiro vence!'), focus: 'lanterns' },
            { text: t('Estas são as suas criaturas. Cada uma tem seis poderes, um para cada lampião, e luta uma vez só.'), focus: 'hand' }
        ],
        prompt: {
            text: t('Você começa! A sua Força enfrenta a Armadura do oponente. Toque na Força do Javali!'),
            focus: { card: 'Javali Dorminhoco', stat: 'Strength' }
        },
        rival: { card: 'Corvo Fofoqueiro' },
        correct: (card, stat) => card === 'Javali Dorminhoco' && stat === 'Strength' ? null
            : t('Já espiei esse também! Mas comece pela Força do Javali Dorminhoco, que está em destaque.'),
        comment: ({ you, opponent }) =>
            t('Força {yours} contra Armadura {theirs}: o maior número vence! O lampião de Força é seu, e você ataca de novo.', { yours: you.value, theirs: opponent.value })
    },
    {
        prompt: {
            text: t('O Cogumelo tem Magia 82! Ela enfrenta a Vontade do oponente. Toque nela, ninguém segura isso.'),
            focus: { card: 'Cogumelo Sem Sossego', stat: 'Magic' }
        },
        rival: { card: 'Armadura Desabitada' },
        correct: (card, stat) => card === 'Cogumelo Sem Sossego' && stat === 'Magic' ? null
            : t('Confie em mim! Toque na Magia do Cogumelo Sem Sossego, que está em destaque.'),
        comment: ({ you, opponent }) =>
            t('Ops! Fogo queima Mata, e a sua Magia {before} virou {after}. A Vontade {theirs} venceu e acendeu o lampião dele.', { before: you.baseValue, after: you.value, theirs: opponent.value })
    },
    {
        prompt: {
            text: t('Ele atacou com uma carta fechada, de Fogo ou Gelo. Procure quem tem a marca Forte e a maior Armadura!'),
            focus: 'hint'
        },
        rival: { card: 'Mamute Esquecido', stat: 'Strength' },
        correct: card => ({
            'Árvore Resmungona': t('A Armadura 91 é alta, mas a marca da Árvore é Fraco: Fogo queima Mata, e Gelo congela. Procure a marca Forte.'),
            'Harpia Desafinada': t('A Harpia tem a marca Forte, mas a Armadura 37 é pouca. Outra criatura Forte tem mais!')
        })[card] ?? null,
        comment: ({ opponent }) =>
            t('Boa! A Força {before} do Mamute virou {after} contra Sombra. Você acendeu Armadura e volta a atacar.', { before: opponent.baseValue, after: opponent.value })
    },
    {
        prompt: {
            text: t('O lampião de Vontade é dele, mas dá para tomar! Ataque com a Vontade do Esqueleto, que é 78.'),
            focus: { card: 'Esqueleto Jardineiro', stat: 'Will' }
        },
        rival: { card: 'Golem Boa-Praça' },
        correct: (card, stat) => stat === 'Will' ? null
            : t('Com {stat} você não toma o lampião dele. Ataque com Vontade.', { stat: statLabels[stat] }),
        comment: () => t('Você tomou o lampião de Vontade! Já são 3 seus, e falta só um para vencer.')
    },
    {
        prompt: {
            text: t('Agora é com você! Procure um número alto em um lampião apagado.'),
            focus: 'hand'
        }
    }
];

const freePrompts = {
    you: { text: t('Você ataca! Procure um número alto em um lampião que ainda não é seu.'), focus: 'hand' },
    opponent: { text: t('Escolha quem responde. O melhor é um número alto com a marca Forte.'), focus: 'hint' }
};

function getFreeComment({ winner, lantern }, isOver) {
    if (isOver) return winner === 'you' ? t('O quarto lampião! A vila está iluminada, e eu vi tudo de pertinho.') : t('A partida acabou. Dá para tentar de novo quando quiser!');
    if (winner === 'you') return lantern ? t('Muito bem, mais um lampião! Você continua atacando.') : t('Você venceu, mas esse lampião já era seu. Tente um que ainda não é.');
    if (winner === 'opponent') return t('Essa foi dele. Quem vence ataca, então agora você responde.');
    return t('Empate! Nenhum lampião se acende, e o ataque muda de lado.');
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
