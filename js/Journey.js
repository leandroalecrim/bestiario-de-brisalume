// The journey through Brisalume, in chapters. Each one has six rivals, one for each
// element, faced in order. No DOM: the page (js/ui/journey.js), the tests and the
// balance simulator use it.
import { t } from './i18n/language.js';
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
        id: 'ponte', site: 'ponte', rival: 'Golem Boa-Praça', nickname: t('Golem'), mode: 'classic', difficulty: 'easy',
        prologue: t('Bom dia! Ou boa noite: os lampiões se apagaram e perdi a noção da hora. Se me vencer, reacendo o da ponte.'),
        retry: t('Você voltou! Os peixes apostaram que voltaria.'),
        win: t('Que beleza, a ponte acendeu! Quem levou o fogo dos lampiões passou por aqui tremendo. Pergunte ao Cogumelo, ele recebe visita de todo mundo.'),
        loss: t('Foi por pouco! Sente aí na mureta, descanse e tente outra vez.')
    },
    {
        id: 'mata', site: 'mata', rival: 'Cogumelo Sem Sossego', nickname: t('Cogumelo'), mode: 'helpers', difficulty: 'easy',
        prologue: t('Mais visita? Já tem uma fila de ajudantes na minha porta. Pois chame os seus também, e vamos acabar logo com isso.'),
        retry: t('De novo? Eu me mudei para cá para ficar sozinho, sabia?'),
        win: t('Pronto, luz acesa e silêncio. O ladrão pediu conselho sobre dormir quentinho e voou para os lados do moinho. Feche a clareira ao sair.'),
        loss: t('Volte amanhã. Ou melhor, não volte.')
    },
    {
        id: 'moinho', site: 'moinho', rival: 'Grifo Zonzo', nickname: t('Grifo'), mode: 'wind', difficulty: 'normal',
        prologue: t('Opa, vocês três vieram me desafiar? Cuidado com o vento: aqui ele muda de ideia mais rápido do que eu.'),
        retry: t('Voltaram os três! Fiquem parados, por favor, que a sala já gira sozinha.'),
        win: t('O lampião acendeu! Os dois lampiões, aliás. Vi um vulto de cachecol passar voando. O Fantasma do sótão costura cachecóis, vá lá.'),
        loss: t('Ganhei? De qual de vocês?')
    },
    {
        id: 'sotao', site: 'sotao', rival: 'Fantasma Remendado', nickname: t('Fantasma'), mode: 'keepsake', difficulty: 'normal',
        prologue: t('Buuu! Desculpe, é o costume. Cada caixa daqui guarda uma lembrança, e as minhas criaturas não esquecem uma derrota.'),
        retry: t('Buuu de novo! Guardei a nossa última partida em uma caixa, com etiqueta e tudo.'),
        win: t('Você me deixou sem lençol! O cachecol azul fui eu que fiz, sim. Foi encomenda da padaria, para um inquilino que vive com frio.'),
        loss: t('Vou bordar esta vitória no lençol. Ponto cruz, bem discreto.')
    },
    {
        id: 'padaria', site: 'padaria', rival: 'Yeti Mão-na-Massa', nickname: t('Yeti'), mode: 'classic', difficulty: 'hard',
        prologue: t('Inquilino? Que inquilino? O barulho na chaminé é o pão crescendo. Aqui não tem truque, só massa e músculo.'),
        retry: t('Quer mais? Saiu outra fornada fria agora mesmo.'),
        win: t('Está bem, eu conto! O Dragão mora na minha chaminé e juntou o fogo dos lampiões para se esquentar. Suba, mas suba com jeitinho.'),
        loss: t('Amassado! Leve um pão para a viagem e coma antes que derreta.')
    },
    {
        id: 'chamine', site: 'chamine', rival: 'Dragão Friorento', nickname: t('Dragão'), mode: 'festival', difficulty: 'hard',
        prologue: t('A-atchim! Fui eu, e daí? Aqui em cima venta, lembro de cada inverno e chamei a família. Você trouxe a vila toda? Ótimo, vai faltar cobertor!'),
        retry: t('Fecha a janela! Ah, não tem janela. Então feche a boca e jogue.'),
        win: t('Tome, leve o fogo de volta... Como assim, posso ir à festa? E sentar perto da fogueira? Por que ninguém me convidou antes?'),
        loss: t('O fogo fica! E o cobertor também, se você tiver um.')
    }
];

// Somebody swapped the signs, so nobody here is where they belong. That also keeps the
// games fair: a rival has all the creatures of its element, and would always be helped by
// its own place. Each route has that place once, and once the one that hinders the rival.
const signStops = [
    {
        id: 'placa-ponte', site: 'ponte', route: ['ponte', 'sotao', 'mata', 'moinho'],
        rival: 'Centauro Apressado', nickname: t('Centauro'), mode: 'stroll', difficulty: 'easy',
        prologue: t('Nove cartas para a padaria! Como assim, aqui é a ponte? Alguém trocou as placas depois da festa! Se me vencer, eu paro e conserto esta.'),
        retry: t('Você de novo? Então venha andando, que eu não sei jogar parado.'),
        win: t('Pronto, a ponte voltou a ser ponte. Os peixes já tinham aberto sete cartas. A placa da padaria sumiu do poste, e vi um rabo soltando fumaça ir naquela direção.'),
        loss: t('Ganhei e ainda estou adiantado! Quer dizer, estaria, se soubesse onde estou.')
    },
    {
        id: 'placa-padaria', site: 'padaria', route: ['padaria', 'ponte', 'mata', 'chamine'],
        rival: 'Cão Chamuscado', nickname: t('Cão'), mode: 'stroll-helpers', difficulty: 'normal',
        prologue: t('Au! Achei o maior graveto do mundo! Tem até letras! Se quiser, vai ter que correr atrás, e pode trazer os amigos.'),
        retry: t('Au, au! Joga o graveto! Não, espera, o graveto é meu.'),
        win: t('Tá bom, pode levar, só queimou uma pontinha. Estava caído perto do moinho, eu juro. O Corvo mora em todo telhado, ele viu quem derrubou.'),
        loss: t('Ganhei! Agora faz carinho e joga de novo!')
    },
    {
        id: 'placa-moinho', site: 'moinho', route: ['moinho', 'sotao', 'mata', 'padaria'],
        rival: 'Corvo Fofoqueiro', nickname: t('Corvo'), mode: 'stroll-keepsake', difficulty: 'normal',
        prologue: t('Eu, contar segredo? Jamais. Só sei quem foi, a que horas e com que cara. Vença, e talvez me escape alguma coisa.'),
        retry: t('Voltou! Já contei para a vila inteira como foi a última partida.'),
        win: t('Não espalhe: foi alguém de chifres, com um martelo e um mapa de cabeça para baixo. Entrou na mata. O Lobisomem deve ter sentido o cheiro.'),
        loss: t('Que derrota! Fique tranquilo, só vou contar para uma caveira. E para o moinho todo.')
    },
    {
        id: 'placa-mata', site: 'mata', route: ['mata', 'moinho', 'padaria', 'sotao'],
        rival: 'Lobisomem Rouco', nickname: t('Lobisomem'), mode: 'stroll', difficulty: 'hard',
        prologue: t('Fale baixo... Uivei a festa inteira e fiquei sem voz. A placa dizia casa da vovó, e só achei cogumelo. Jogue, mas sem gritar.'),
        retry: t('Outra partida? Balance a cabeça, que é mais fácil para nós dois.'),
        win: t('Achei o rastro... Ele passou por esta árvore sete vezes. Suba na chaminé: o Ciclope está lá em cima e enxerga até o outro lado da serra.'),
        loss: t('Auuu... cof, cof. Era para ser um uivo de vitória.')
    },
    {
        id: 'placa-chamine', site: 'chamine', route: ['chamine', 'moinho', 'ponte', 'padaria'],
        rival: 'Ciclope Arregalado', nickname: t('Ciclope'), mode: 'stroll-helpers', difficulty: 'hard',
        prologue: t('A placa dizia farol. Subi, arregalei o olho, e um dragão pediu para apagar a luz. Já que estou aqui, vamos ver quem pisca primeiro.'),
        retry: t('Eu vi você voltando desde a ponte. Vi até o que comeu no almoço.'),
        win: t('Pisquei! Está bem, eu vi tudo: o Minotauro entrou no sótão da casa velha com a última placa debaixo do braço. Foi há três dias, e ainda não achou a saída.'),
        loss: t('Não pisquei nem uma vez. Foi bonito de ver, e eu vi muito bem.')
    },
    {
        id: 'placa-sotao', site: 'sotao', route: ['sotao', 'ponte', 'padaria', 'chamine'],
        rival: 'Minotauro Perdido', nickname: t('Minotauro'), mode: 'parade', difficulty: 'hard',
        prologue: t('Eu não troquei nada! Só virei as placas para combinar com o meu mapa. Queria voltar para casa, e já é a quarta vez que passo por esta caixa.'),
        retry: t('Você achou o caminho de volta para cá? Me ensina?'),
        win: t('O mapa estava de cabeça para baixo? Então a minha casa fica logo depois da ponte... Vocês vêm comigo? E posso ficar com uma placa só minha?'),
        loss: t('Venci! Agora só falta descobrir em que lugar eu venci.')
    }
];

// The band of the village lost its instruments, and each rival found one. All the games
// have music (js/Music.js).
const bandStops = [
    {
        id: 'banda-ponte', site: 'ponte', rival: 'Kraken Carente', nickname: t('Kraken'), mode: 'band', difficulty: 'easy',
        prologue: t('Achei esta sanfona no rio, e ela suspira toda vez que eu abraço! Se me vencer, eu devolvo. Depois de mais um abraço.'),
        retry: t('Você voltou para um abraço! Ou foi para jogar? Dá para fazer os dois.'),
        win: t('Está bem, pode levar a sanfona... Ela caiu do céu de madrugada, junto com um bocejo enorme. Um tambor caiu também, para os lados da padaria.'),
        loss: t('Ganhei! Venha cá, abraço de consolo. São oito braços, não demora.')
    },
    {
        id: 'banda-padaria', site: 'padaria', rival: 'Diabrete Apimentado', nickname: t('Diabrete'), mode: 'band-helpers', difficulty: 'normal',
        prologue: t('Que tambor? Isto é a minha panela! Coube sopa para a vila inteira, com uma pitada de pimenta. Chame os amigos para provar. E traga água.'),
        retry: t('Voltou para repetir o prato? Hoje pus só uma pitada. Com a outra mão.'),
        win: t('Era um tambor mesmo! Bem que a sopa fazia tum-tum. Quem largou isto aqui bocejava tanto que nem sentiu a pimenta. Agora siga o assobio que vem da mata.'),
        loss: t('Ganhei! Tome um copo de leite, que a pimenta só chega daqui a pouco.')
    },
    {
        id: 'banda-mata', site: 'mata', rival: 'Autômato Enguiçado', nickname: t('Autômato'), mode: 'band-keepsake', difficulty: 'normal',
        prologue: t('Bip! Perdi um parafuso no domingo e pus esta flauta no lugar. Agora assobio a cada passo. Funciona muito bem. Fiii!'),
        retry: t('Bip! Eu lembro de você. Guardei a lembrança no joelho esquerdo. Fiii!'),
        win: t('Bip. Sem a flauta eu ando em silêncio, e a perna só caiu uma vez. Os corvos falam de uma tuba no alto da chaminé. Pergunte por lá.'),
        loss: t('Vitória! Fiii! Desculpe, foi o cotovelo.')
    },
    {
        id: 'banda-chamine', site: 'chamine', rival: 'Espantalho Hospitaleiro', nickname: t('Espantalho'), mode: 'band', difficulty: 'hard',
        prologue: t('Entre, a casa é sua! Abri um hotel para os corvos dentro desta tuba. Tem cama, café e eco. Se me vencer, eu mudo os hóspedes de lugar.'),
        retry: t('Que bom ver você de novo! Guardei um quarto com vista para o milharal.'),
        win: t('Pronto, os corvos se mudaram para o meu chapéu. Eles viram uma capa preta entrar no sótão com um pandeiro e sair sem ele. Leve um café para a viagem!'),
        loss: t('Ganhei de uma visita, que vergonha! Fique para o café, por favor.')
    },
    {
        id: 'banda-sotao', site: 'sotao', rival: 'Mímico Guloso', nickname: t('Mímico'), mode: 'band-helpers', difficulty: 'hard',
        prologue: t('Eu sou só um baú. Baú não fala, não joga e não engoliu pandeiro nenhum. Tchic-tchic! Isso foi... a fechadura.'),
        retry: t('Continuo sendo só um baú. Um baú que quer revanche. Tchic-tchic!'),
        win: t('Burp! Desculpe. Pronto, o pandeiro saiu inteiro. Quem me deu esse lanche foi o Vampiro. Ele mora no moinho e dorme de ponta-cabeça. Quer dizer, dormia.'),
        loss: t('Venci! Isso me deu fome. O seu chapéu é de quê?')
    },
    {
        id: 'banda-moinho', site: 'moinho', rival: 'Vampiro Bocejador', nickname: t('Vampiro'), mode: 'serenade', difficulty: 'hard',
        prologue: t('Uaaah... A banda ensaia de dia, bem na hora em que eu durmo. Espalhei os instrumentos e fiz do violão um travesseiro. Só que agora o silêncio não me deixa dormir!'),
        retry: t('Uaaah... Você de novo? Que bom, eu não ia dormir mesmo.'),
        win: t('Pode levar o violão... Espere, a banda também toca canção de ninar? Para mim? Bem baixinho? Então eu conto as ovelhas, e vocês... zzz...'),
        loss: t('Ganhei... uaaah... e nem assim me deu sono.')
    }
];

// scene: the cutscene of its last win. prize: the mode it opens in the menu.
// intro and items: what the menu says before it starts and while it goes on.
export const journeyChapters = [
    {
        id: 'lampioes', name: t('Os lampiões'), stops: lanternStops, scene: 'journey', prize: 'festival',
        intro: t('Os lampiões se apagaram. Descubra quem levou o fogo!'), items: t('lampiões'),
        stopWon: t('O lampião deste lugar está aceso.'), won: t('Os seis lampiões estão acesos!')
    },
    {
        id: 'placas', name: t('As placas'), stops: signStops, scene: 'signs', prize: 'parade',
        intro: t('Alguém trocou as placas da vila, e ninguém acha o caminho de casa.'), items: t('placas'),
        stopWon: t('A placa deste lugar voltou para o poste.'), won: t('As seis placas estão no lugar!')
    },
    {
        id: 'banda', name: t('A banda'), stops: bandStops, scene: 'band', prize: 'serenade',
        intro: t('A banda ia tocar hoje, mas os instrumentos sumiram. Ajude a achar todos!'), items: t('instrumentos'),
        stopWon: t('Mais um instrumento voltou para a banda.'), won: t('A banda está completa!')
    }
];
export const journeyStops = journeyChapters.flatMap(({ stops }) => stops);

const cardOf = name => bestiaryPack.find(card => card.name === name);
export const getStop = id => journeyStops.find(stop => stop.id === id) ?? null;
export const getStopCard = stop => cardOf(stop.rival);
export const getStopPlace = stop => getPlace(stop.site).name;
export const getChapter = stop => journeyChapters.find(({ stops }) => stops.includes(stop));
export const isLastStop = stop => getChapter(stop).stops.at(-1) === stop;

// The rival plays only with creatures of its element.
export const getRivalCards = stop => bestiaryPack.filter(card => card.type === getStopCard(stop).type);

// The rivals of the chapter, already beaten, join you for its last game.
export const getAllies = stop => isLastStop(stop) ? getChapter(stop).stops.slice(0, -1).map(getStopCard) : [];

// The creatures of an element are more than a deck holds, and the first ones are dealt: the
// rival itself always plays, and the others that come with it change from game to game.
function shuffleRivalCards(stop, random) {
    const rival = getStopCard(stop);
    const others = getRivalCards(stop).filter(card => card !== rival)
        .map(card => ({ card, order: random() })).sort((a, b) => a.order - b.order).map(({ card }) => card);
    return [rival, ...others];
}

// deckCards: the player's own deck. The rival keeps the creatures of its element,
// even those, and the allies take the places left before the pack does.
export function getChosenCards(stop, deckCards = [], random = Math.random) {
    const opponent = shuffleRivalCards(stop, random);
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
