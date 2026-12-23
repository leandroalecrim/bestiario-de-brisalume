// The journey through Brisalume: six rivals, one for each element and each
// lantern of the village, faced in order. No DOM: the page (js/ui/journey.js),
// the tests and the balance simulator use it.
import { bestiaryPack } from './CardData.js';
import { DECK_SIZE } from './GameEngine.js';
import { getPlace } from './Places.js';
import * as SavedGameStore from './SavedGameStore.js';

// Each stop has its rival, by the name of its card, and the game played there.
// nickname: what the table calls the rival, a masculine noun.
// prologue: said before the first game; retry: before the next ones;
// win: when you beat the rival; loss: when you don't.
export const journeyStops = [
    {
        id: 'ponte', place: getPlace('ponte').name, rival: 'Golem Boa-Praça', nickname: 'Golem', mode: 'classic', difficulty: 'easy',
        prologue: 'Bom dia! Ou boa noite: os lampiões se apagaram e perdi a noção da hora. Se me vencer, reacendo o da ponte.',
        retry: 'Você voltou! Os peixes apostaram que voltaria.',
        win: 'Que beleza, a ponte acendeu! Quem levou o fogo dos lampiões passou por aqui tremendo. Pergunte ao Cogumelo, ele recebe visita de todo mundo.',
        loss: 'Foi por pouco! Sente aí na mureta, descanse e tente outra vez.'
    },
    {
        id: 'mata', place: getPlace('mata').name, rival: 'Cogumelo Sem Sossego', nickname: 'Cogumelo', mode: 'helpers', difficulty: 'easy',
        prologue: 'Mais visita? Já tem uma fila de ajudantes na minha porta. Pois chame os seus também, e vamos acabar logo com isso.',
        retry: 'De novo? Eu me mudei para cá para ficar sozinho, sabia?',
        win: 'Pronto, luz acesa e silêncio. O ladrão pediu conselho sobre dormir quentinho e voou para os lados do moinho. Feche a clareira ao sair.',
        loss: 'Volte amanhã. Ou melhor, não volte.'
    },
    {
        id: 'moinho', place: getPlace('moinho').name, rival: 'Grifo Zonzo', nickname: 'Grifo', mode: 'wind', difficulty: 'normal',
        prologue: 'Opa, vocês três vieram me desafiar? Cuidado com o vento: aqui ele muda de ideia mais rápido do que eu.',
        retry: 'Voltaram os três! Fiquem parados, por favor, que a sala já gira sozinha.',
        win: 'O lampião acendeu! Os dois lampiões, aliás. Vi um vulto de cachecol passar voando. O Fantasma do sótão costura cachecóis, vá lá.',
        loss: 'Ganhei? De qual de vocês?'
    },
    {
        id: 'sotao', place: getPlace('sotao').name, rival: 'Fantasma Remendado', nickname: 'Fantasma', mode: 'keepsake', difficulty: 'normal',
        prologue: 'Buuu! Desculpe, é o costume. Cada caixa daqui guarda uma lembrança, e as minhas criaturas não esquecem uma derrota.',
        retry: 'Buuu de novo! Guardei a nossa última partida em uma caixa, com etiqueta e tudo.',
        win: 'Você me deixou sem lençol! O cachecol azul fui eu que fiz, sim. Foi encomenda da padaria, para um inquilino que vive com frio.',
        loss: 'Vou bordar esta vitória no lençol. Ponto cruz, bem discreto.'
    },
    {
        id: 'padaria', place: getPlace('padaria').name, rival: 'Yeti Mão-na-Massa', nickname: 'Yeti', mode: 'classic', difficulty: 'hard',
        prologue: 'Inquilino? Que inquilino? O barulho na chaminé é o pão crescendo. Aqui não tem truque, só massa e músculo.',
        retry: 'Quer mais? Saiu outra fornada fria agora mesmo.',
        win: 'Está bem, eu conto! O Dragão mora na minha chaminé e juntou o fogo dos lampiões para se esquentar. Suba, mas suba com jeitinho.',
        loss: 'Amassado! Leve um pão para a viagem e coma antes que derreta.'
    },
    {
        id: 'chamine', place: getPlace('chamine').name, rival: 'Dragão Friorento', nickname: 'Dragão', mode: 'festival', difficulty: 'hard',
        prologue: 'A-atchim! Fui eu, e daí? Aqui em cima venta, lembro de cada inverno e chamei a família. Você trouxe a vila toda? Ótimo, vai faltar cobertor!',
        retry: 'Fecha a janela! Ah, não tem janela. Então feche a boca e jogue.',
        win: 'Tome, leve o fogo de volta... Como assim, posso ir à festa? E sentar perto da fogueira? Por que ninguém me convidou antes?',
        loss: 'O fogo fica! E o cobertor também, se você tiver um.'
    }
];

const cardOf = name => bestiaryPack.find(card => card.name === name);
export const getStop = id => journeyStops.find(stop => stop.id === id) ?? null;
export const getStopCard = stop => cardOf(stop.rival);

// The rival plays with the creatures of its element, itself among them.
export const getRivalCards = stop => bestiaryPack.filter(card => card.type === getStopCard(stop).type);

// The rivals already beaten join you for the last game.
export const getAllies = stop => stop === journeyStops.at(-1) ? journeyStops.slice(0, -1).map(getStopCard) : [];

// deckCards: the player's own deck. The rival keeps the creatures of its element,
// even those, and the allies take the places left before the pack does.
export function getChosenCards(stop, deckCards = []) {
    const opponent = getRivalCards(stop);
    const own = deckCards.filter(card => !opponent.includes(card));
    return { you: [...new Set([...own, ...getAllies(stop)])].slice(0, DECK_SIZE), opponent };
}

const isValidProgress = saved => saved?.version === 1 && Array.isArray(saved.won);

export class Journey {
    #storage;
    #key;
    #won = new Set();

    constructor(storage, key) {
        this.#storage = storage;
        this.#key = key;
        this.#load();
    }

    // Wins from another tab are added to the ones already known here.
    #load() {
        const saved = SavedGameStore.read(this.#storage, this.#key, isValidProgress);
        saved?.won.filter(getStop).forEach(id => this.#won.add(id));
    }

    get size() {
        return this.#won.size;
    }

    get isComplete() {
        return this.size === journeyStops.length;
    }

    // The first stop still to win, or null when there is none.
    get next() {
        return journeyStops.find(stop => !this.#won.has(stop.id)) ?? null;
    }

    has(id) {
        return this.#won.has(id);
    }

    // The stops already won can be played again.
    isOpen(id) {
        return this.has(id) || this.next?.id === id;
    }

    // Returns whether this is the first win at the stop.
    win(id) {
        this.#load();
        if (!getStop(id) || this.has(id)) return false;
        this.#won.add(id);
        SavedGameStore.write(this.#storage, this.#key, { version: 1, won: [...this.#won] });
        return true;
    }
}
