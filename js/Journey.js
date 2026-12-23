// The journey through Brisalume, in chapters. Each one has six rivals, one for each
// element, faced in order. No DOM: the page (js/ui/journey.js), the tests and the
// balance simulator use it.
import { bestiaryPack } from './CardData.js';
import { DECK_SIZE } from './GameEngine.js';
import { getPlace } from './Places.js';
import * as SavedGameStore from './SavedGameStore.js';

// Each stop has its rival, by the name of its card, and the game played there.
// site: the id of the place where the rival is, the same as the stop's in chapter 1.
// nickname: what the table calls the rival, a masculine noun.
// route: the places a game of chapter 2 goes through, starting at the site.
// prologue: said before the first game; retry: before the next ones;
// win: when you beat the rival; loss: when you don't.
const lanternStops = [
    {
        id: 'ponte', site: 'ponte', rival: 'Golem Boa-Praça', nickname: 'Golem', mode: 'classic', difficulty: 'easy',
        prologue: 'Bom dia! Ou boa noite: os lampiões se apagaram e perdi a noção da hora. Se me vencer, reacendo o da ponte.',
        retry: 'Você voltou! Os peixes apostaram que voltaria.',
        win: 'Que beleza, a ponte acendeu! Quem levou o fogo dos lampiões passou por aqui tremendo. Pergunte ao Cogumelo, ele recebe visita de todo mundo.',
        loss: 'Foi por pouco! Sente aí na mureta, descanse e tente outra vez.'
    },
    {
        id: 'mata', site: 'mata', rival: 'Cogumelo Sem Sossego', nickname: 'Cogumelo', mode: 'helpers', difficulty: 'easy',
        prologue: 'Mais visita? Já tem uma fila de ajudantes na minha porta. Pois chame os seus também, e vamos acabar logo com isso.',
        retry: 'De novo? Eu me mudei para cá para ficar sozinho, sabia?',
        win: 'Pronto, luz acesa e silêncio. O ladrão pediu conselho sobre dormir quentinho e voou para os lados do moinho. Feche a clareira ao sair.',
        loss: 'Volte amanhã. Ou melhor, não volte.'
    },
    {
        id: 'moinho', site: 'moinho', rival: 'Grifo Zonzo', nickname: 'Grifo', mode: 'wind', difficulty: 'normal',
        prologue: 'Opa, vocês três vieram me desafiar? Cuidado com o vento: aqui ele muda de ideia mais rápido do que eu.',
        retry: 'Voltaram os três! Fiquem parados, por favor, que a sala já gira sozinha.',
        win: 'O lampião acendeu! Os dois lampiões, aliás. Vi um vulto de cachecol passar voando. O Fantasma do sótão costura cachecóis, vá lá.',
        loss: 'Ganhei? De qual de vocês?'
    },
    {
        id: 'sotao', site: 'sotao', rival: 'Fantasma Remendado', nickname: 'Fantasma', mode: 'keepsake', difficulty: 'normal',
        prologue: 'Buuu! Desculpe, é o costume. Cada caixa daqui guarda uma lembrança, e as minhas criaturas não esquecem uma derrota.',
        retry: 'Buuu de novo! Guardei a nossa última partida em uma caixa, com etiqueta e tudo.',
        win: 'Você me deixou sem lençol! O cachecol azul fui eu que fiz, sim. Foi encomenda da padaria, para um inquilino que vive com frio.',
        loss: 'Vou bordar esta vitória no lençol. Ponto cruz, bem discreto.'
    },
    {
        id: 'padaria', site: 'padaria', rival: 'Yeti Mão-na-Massa', nickname: 'Yeti', mode: 'classic', difficulty: 'hard',
        prologue: 'Inquilino? Que inquilino? O barulho na chaminé é o pão crescendo. Aqui não tem truque, só massa e músculo.',
        retry: 'Quer mais? Saiu outra fornada fria agora mesmo.',
        win: 'Está bem, eu conto! O Dragão mora na minha chaminé e juntou o fogo dos lampiões para se esquentar. Suba, mas suba com jeitinho.',
        loss: 'Amassado! Leve um pão para a viagem e coma antes que derreta.'
    },
    {
        id: 'chamine', site: 'chamine', rival: 'Dragão Friorento', nickname: 'Dragão', mode: 'festival', difficulty: 'hard',
        prologue: 'A-atchim! Fui eu, e daí? Aqui em cima venta, lembro de cada inverno e chamei a família. Você trouxe a vila toda? Ótimo, vai faltar cobertor!',
        retry: 'Fecha a janela! Ah, não tem janela. Então feche a boca e jogue.',
        win: 'Tome, leve o fogo de volta... Como assim, posso ir à festa? E sentar perto da fogueira? Por que ninguém me convidou antes?',
        loss: 'O fogo fica! E o cobertor também, se você tiver um.'
    }
];

// Somebody swapped the signs, so nobody here is where they belong. That also keeps the
// games fair: a rival has all the creatures of its element, and would always be helped by
// its own place. Each route has that place once, and once the one that hinders the rival.
const signStops = [
    {
        id: 'placa-ponte', site: 'ponte', route: ['ponte', 'sotao', 'mata', 'moinho'],
        rival: 'Centauro Apressado', nickname: 'Centauro', mode: 'stroll', difficulty: 'easy',
        prologue: 'Nove cartas para a padaria! Como assim, aqui é a ponte? Alguém trocou as placas depois da festa! Se me vencer, eu paro e conserto esta.',
        retry: 'Você de novo? Então venha andando, que eu não sei jogar parado.',
        win: 'Pronto, a ponte voltou a ser ponte. Os peixes já tinham aberto sete cartas. A placa da padaria sumiu do poste, e vi um rabo soltando fumaça ir naquela direção.',
        loss: 'Ganhei e ainda estou adiantado! Quer dizer, estaria, se soubesse onde estou.'
    },
    {
        id: 'placa-padaria', site: 'padaria', route: ['padaria', 'ponte', 'mata', 'chamine'],
        rival: 'Cão Chamuscado', nickname: 'Cão', mode: 'stroll-helpers', difficulty: 'normal',
        prologue: 'Au! Achei o maior graveto do mundo! Tem até letras! Se quiser, vai ter que correr atrás, e pode trazer os amigos.',
        retry: 'Au, au! Joga o graveto! Não, espera, o graveto é meu.',
        win: 'Tá bom, pode levar, só queimou uma pontinha. Estava caído perto do moinho, eu juro. O Corvo mora em todo telhado, ele viu quem derrubou.',
        loss: 'Ganhei! Agora faz carinho e joga de novo!'
    },
    {
        id: 'placa-moinho', site: 'moinho', route: ['moinho', 'sotao', 'mata', 'padaria'],
        rival: 'Corvo Fofoqueiro', nickname: 'Corvo', mode: 'stroll-keepsake', difficulty: 'normal',
        prologue: 'Eu, contar segredo? Jamais. Só sei quem foi, a que horas e com que cara. Vença, e talvez me escape alguma coisa.',
        retry: 'Voltou! Já contei para a vila inteira como foi a última partida.',
        win: 'Não espalhe: foi alguém de chifres, com um martelo e um mapa de cabeça para baixo. Entrou na mata. O Lobisomem deve ter sentido o cheiro.',
        loss: 'Que derrota! Fique tranquilo, só vou contar para uma caveira. E para o moinho todo.'
    },
    {
        id: 'placa-mata', site: 'mata', route: ['mata', 'moinho', 'padaria', 'sotao'],
        rival: 'Lobisomem Rouco', nickname: 'Lobisomem', mode: 'stroll', difficulty: 'hard',
        prologue: 'Fale baixo... Uivei a festa inteira e fiquei sem voz. A placa dizia casa da vovó, e só achei cogumelo. Jogue, mas sem gritar.',
        retry: 'Outra partida? Balance a cabeça, que é mais fácil para nós dois.',
        win: 'Achei o rastro... Ele passou por esta árvore sete vezes. Suba na chaminé: o Ciclope está lá em cima e enxerga até o outro lado da serra.',
        loss: 'Auuu... cof, cof. Era para ser um uivo de vitória.'
    },
    {
        id: 'placa-chamine', site: 'chamine', route: ['chamine', 'moinho', 'ponte', 'padaria'],
        rival: 'Ciclope Arregalado', nickname: 'Ciclope', mode: 'stroll-helpers', difficulty: 'hard',
        prologue: 'A placa dizia farol. Subi, arregalei o olho, e um dragão pediu para apagar a luz. Já que estou aqui, vamos ver quem pisca primeiro.',
        retry: 'Eu vi você voltando desde a ponte. Vi até o que comeu no almoço.',
        win: 'Pisquei! Está bem, eu vi tudo: o Minotauro entrou no sótão da casa velha com a última placa debaixo do braço. Foi há três dias, e ainda não achou a saída.',
        loss: 'Não pisquei nem uma vez. Foi bonito de ver, e eu vi muito bem.'
    },
    {
        id: 'placa-sotao', site: 'sotao', route: ['sotao', 'ponte', 'padaria', 'chamine'],
        rival: 'Minotauro Perdido', nickname: 'Minotauro', mode: 'parade', difficulty: 'hard',
        prologue: 'Eu não troquei nada! Só virei as placas para combinar com o meu mapa. Queria voltar para casa, e já é a quarta vez que passo por esta caixa.',
        retry: 'Você achou o caminho de volta para cá? Me ensina?',
        win: 'O mapa estava de cabeça para baixo? Então a minha casa fica logo depois da ponte... Vocês vêm comigo? E posso ficar com uma placa só minha?',
        loss: 'Venci! Agora só falta descobrir em que lugar eu venci.'
    }
];

// scene: the cutscene of its last win. prize: the mode it opens in the menu.
// intro and items: what the menu says before it starts and while it goes on.
export const journeyChapters = [
    {
        id: 'lampioes', name: 'Os lampiões', stops: lanternStops, scene: 'journey', prize: 'festival',
        intro: 'Os lampiões se apagaram. Descubra quem levou o fogo!', items: 'lampiões',
        stopWon: 'O lampião deste lugar está aceso.', won: 'Os seis lampiões estão acesos!'
    },
    {
        id: 'placas', name: 'As placas', stops: signStops, scene: 'signs', prize: 'parade',
        intro: 'Alguém trocou as placas da vila, e ninguém acha o caminho de casa.', items: 'placas',
        stopWon: 'A placa deste lugar voltou para o poste.', won: 'As seis placas estão no lugar!'
    }
];
export const journeyStops = journeyChapters.flatMap(({ stops }) => stops);

const cardOf = name => bestiaryPack.find(card => card.name === name);
export const getStop = id => journeyStops.find(stop => stop.id === id) ?? null;
export const getStopCard = stop => cardOf(stop.rival);
export const getStopPlace = stop => getPlace(stop.site).name;
export const getChapter = stop => journeyChapters.find(({ stops }) => stops.includes(stop));
export const isLastStop = stop => getChapter(stop).stops.at(-1) === stop;

// The rival plays with the creatures of its element, itself among them.
export const getRivalCards = stop => bestiaryPack.filter(card => card.type === getStopCard(stop).type);

// The rivals of the chapter, already beaten, join you for its last game.
export const getAllies = stop => isLastStop(stop) ? getChapter(stop).stops.slice(0, -1).map(getStopCard) : [];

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

    countWon({ stops }) {
        return stops.filter(({ id }) => this.has(id)).length;
    }

    isChapterComplete(chapter) {
        return this.countWon(chapter) === chapter.stops.length;
    }

    // Each chapter opens at the end of the one before.
    isChapterOpen(chapter) {
        return this.isOpen(chapter.stops[0].id);
    }

    // The modes that the complete chapters opened in the menu.
    get prizes() {
        return journeyChapters.filter(chapter => this.isChapterComplete(chapter)).map(({ prize }) => prize);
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
