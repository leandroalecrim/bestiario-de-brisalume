// The achievements: what each one asks for, and the seals already earned. No DOM:
// the page (js/ui/seals.js) and the tests use it. Each seal is drawn in
// tools/selos.py, with the achievement's id as the name of the image.
import { t } from './i18n/language.js';
import { bestiaryPack, cardCatalog } from './CardData.js';
import { DECK_SIZE, LANTERN_GOAL, getRival } from './GameEngine.js';
import { journeyChapters, journeyStops } from './Journey.js';
import { hasRule, isGameMode } from './Modes.js';
import * as SavedGameStore from './SavedGameStore.js';
import { elementCircle } from './Type.js';

export const achievementChapters = [
    { id: 'duels', name: t('Duelos') },
    { id: 'modes', name: t('Modos') },
    { id: 'journey', name: t('Jornada') },
    { id: 'collection', name: t('Coleção') },
    { id: 'deck', name: t('Baralho') }
];

// The modes of the four-leaf clover. The ones that came later don't count.
const cloverModes = ['classic', 'wind', 'keepsake', 'helpers'];

const isWin = ({ game }) => game?.outcome === 'win';
const isMode = ({ game }, rule) => hasRule(game.mode, rule);
const countDuels = (game, matches) => (game?.history ?? []).filter(matches).length;
// Every lantern lit in a game, in order. The fireworks can light a second one in a duel.
const getLit = game => (game?.history ?? []).flatMap(({ winner, lantern, stolen, second }) =>
    [{ winner, lantern, stolen }, { winner, ...second }]).filter(({ lantern }) => lantern);
const countSteals = (game, player) => getLit(game).filter(({ winner, stolen }) => stolen && winner === player).length;
const countBoosted = (game, boost) => countDuels(game, duel => duel.winner === 'you' && duel.boosts.includes(boost));

// Whether the opponent was one lantern from winning while you had one at most.
function wasAlmostLost(game) {
    const lit = { you: 0, opponent: 0 };
    return getLit(game).some(({ winner, stolen }) => {
        lit[winner] += 1;
        if (stolen) lit[getRival(winner)] -= 1;
        return lit.opponent === LANTERN_GOAL - 1 && lit.you <= 1;
    });
}

// The element closest to having all of its pages open, as [open, total].
function getFullestElement(collection) {
    return elementCircle.map(type => {
        const cards = bestiaryPack.filter(card => card.type === type);
        return [cards.filter(card => collection.has(card.name)).length, cards.length];
    }).reduce((best, pages) => pages[0] / pages[1] > best[0] / best[1] ? pages : best);
}

// [done, total] of the rivals of a chapter of the journey.
const countRivals = (journey, { stops }) => [stops.filter(({ id }) => journey.has(id)).length, stops.length];

const countTypes = names => new Set(names.map(name => cardCatalog.get(name)?.type)).size;

// goal: what to do; phrase: what the seal says once earned. isEarned or
// getProgress, as [done, total], get:
//   game: the game that just ended, or null; stop: its stop in the journey, or null;
//   ownCards: names of the cards in it that came from the player's own deck;
//   collection, journey; wonModes: a Set of the modes already won.
export const achievements = [
    {
        id: 'primeiro-fosforo', chapter: 'duels', name: t('Primeiro Fósforo'), goal: t('Vença uma partida.'),
        phrase: t('A vila inteira aplaudiu, menos quem estava dormindo.'),
        // Only wins open pages, so a book with one was already a win.
        isEarned: facts => isWin(facts) || facts.collection.hasWonPages || facts.journey.size > 0
    },
    {
        id: 'nem-um-sopro', chapter: 'duels', name: t('Nem Um Sopro'), goal: t('Vença sem que o oponente tome nenhum lampião seu.'),
        phrase: t('Você protegeu cada chama com a mão em concha e o olhar de quem não empresta nada.'),
        isEarned: facts => isWin(facts) && !!facts.game.history && countSteals(facts.game, 'opponent') === 0
    },
    {
        id: 'so-a-minha-janela', chapter: 'duels', name: t('Só a Minha Janela'), goal: t('Vença sem que o oponente acenda nenhum lampião.'),
        phrase: t('O rival voltou para casa tateando a parede e pediu desculpas a três cadeiras.'),
        isEarned: facts => isWin(facts) && !!facts.game.history &&
            !getLit(facts.game).some(({ winner }) => winner === 'opponent')
    },
    {
        id: 'mao-leve', chapter: 'duels', name: t('Mão-Leve'), goal: t('Vença uma partida em que você tomou 3 lampiões do oponente.'),
        phrase: t('Não foi roubo, foi mudança de endereço.'),
        isEarned: facts => isWin(facts) && countSteals(facts.game, 'you') >= 3
    },
    {
        id: 'virada-de-panqueca', chapter: 'duels', name: t('Virada de Panqueca'), goal: t('Vença depois de o oponente ter 3 lampiões e você, no máximo 1.'),
        phrase: t('Estava queimando de um lado, mas do outro ficou uma beleza.'),
        isEarned: facts => isWin(facts) && wasAlmostLost(facts.game)
    },
    {
        id: 'osso-duro', chapter: 'duels', name: t('Osso Duro'), goal: t('Vença uma partida no Difícil.'),
        phrase: t('O Cão Chamuscado enterrou este selo duas vezes, e nas duas você achou.'),
        isEarned: facts => (isWin(facts) && facts.game.difficulty === 'hard') ||
            journeyStops.some(stop => stop.difficulty === 'hard' && facts.journey.has(stop.id))
    },

    {
        id: 'vento-nas-costas', chapter: 'modes', name: t('Vento nas Costas'), goal: t('No Vento na vila, vença uma partida e, nela, 3 duelos com criaturas do elemento do vento.'),
        phrase: t('O cata-vento jura que é imparcial, mas piscou para você.'),
        isEarned: facts => isWin(facts) && isMode(facts, 'wind') && countBoosted(facts.game, 'wind') >= 3
    },
    {
        id: 'heranca-de-familia', chapter: 'modes', name: t('Herança de Família'), goal: t('Na Lembrança, vença uma partida e, nela, 2 duelos com a ajuda de lembranças.'),
        phrase: t('A tia deixou um conselho, e o primo deixou a louça para lavar.'),
        isEarned: facts => isWin(facts) && isMode(facts, 'keepsake') && countBoosted(facts.game, 'keepsake') >= 2
    },
    {
        id: 'muitas-patas', chapter: 'modes', name: t('Muitas Patas'), goal: t('No Mutirão, vença uma partida e, nela, 2 duelos com ajudantes.'),
        phrase: t('Muitas patas fazem o serviço render e o chão ficar imundo.'),
        isEarned: facts => isWin(facts) && isMode(facts, 'helpers') && countBoosted(facts.game, 'helper') >= 2
    },
    {
        id: 'trevo-de-quatro-modos', chapter: 'modes', name: t('Trevo de Quatro Modos'), goal: t('Vença no Clássico, no Vento na vila, na Lembrança e no Mutirão.'),
        phrase: t('Dizem que é sorte, mas trevo nenhum joga quatro partidas sozinho.'),
        getProgress: ({ wonModes }) => [cloverModes.filter(id => wonModes.has(id)).length, cloverModes.length]
    },

    {
        id: 'meia-sola', chapter: 'journey', name: t('Meia Sola'), goal: t('Vença 3 rivais da Jornada.'),
        phrase: t('Metade do caminho já foi, e metade da bota também.'),
        getProgress: ({ journey }) => [Math.min(journey.size, 3), 3]
    },
    {
        id: 'lugar-na-fogueira', chapter: 'journey', name: t('Lugar na Fogueira'), goal: t('Vença os 6 rivais do capítulo 1 da Jornada.'),
        phrase: t('Guardaram para você o melhor lugar, bem ao lado de um dragão enrolado no cobertor.'),
        getProgress: ({ journey }) => countRivals(journey, journeyChapters[0])
    },
    {
        id: 'arroz-de-festa', chapter: 'journey', name: t('Arroz de Festa'), goal: t('Termine o capítulo 1 da Jornada e vença uma partida da Festa pelo menu.'),
        phrase: t('Ninguém lembra de ter convidado, mas ninguém imagina a festa sem você.'),
        isEarned: facts => isWin(facts) && facts.game.mode === 'festival' && !facts.stop
    },
    {
        id: 'bom-de-rumo', chapter: 'journey', name: t('Bom de Rumo'), goal: t('Vença os 6 rivais do capítulo 2 da Jornada.'),
        phrase: t('Agora até quem se perde de propósito chega na hora do jantar.'),
        getProgress: ({ journey }) => countRivals(journey, journeyChapters[1])
    },
    {
        id: 'abre-alas', chapter: 'journey', name: t('Abre-Alas'), goal: t('Termine o capítulo 2 da Jornada e vença uma partida do Cortejo pelo menu.'),
        phrase: t('Você foi na frente, e a vila inteira veio atrás pisando no seu calcanhar.'),
        isEarned: facts => isWin(facts) && facts.game.mode === 'parade' && !facts.stop
    },
    {
        id: 'bis', chapter: 'journey', name: t('Bis!'), goal: t('Vença os 6 rivais do capítulo 3 da Jornada.'),
        phrase: t('A plateia pediu mais uma, e o Vampiro Bocejador pediu mais baixo.'),
        getProgress: ({ journey }) => countRivals(journey, journeyChapters[2])
    },
    {
        id: 'canja', chapter: 'journey', name: t('Deu Canja'), goal: t('Termine o capítulo 3 da Jornada e vença uma partida da Serenata pelo menu.'),
        phrase: t('Você subiu no coreto para tocar só uma, e já faz três horas.'),
        isEarned: facts => isWin(facts) && facts.game.mode === 'serenade' && !facts.stop
    },

    {
        id: 'traca-letrada', chapter: 'collection', name: t('Traça Letrada'), goal: t('Abra 12 páginas do Bestiário.'),
        phrase: t('Devora um livro por semana e ainda reclama do tempero da capa.'),
        getProgress: ({ collection }) => [Math.min(collection.size, 12), 12]
    },
    {
        id: 'retrato-de-familia', chapter: 'collection', name: t('Retrato de Família'), goal: t('Abra todas as páginas de um elemento.'),
        phrase: t('Todo mundo saiu na foto, e só dois estavam de olho fechado.'),
        getProgress: ({ collection }) => getFullestElement(collection)
    },
    {
        id: 'ponto-final', chapter: 'collection', name: t('Ponto Final'), goal: t('Abra todas as páginas do Bestiário.'),
        phrase: t('O livro acabou, mas a Gosma Enxerida já perguntou pela continuação.'),
        getProgress: ({ collection }) => [collection.size, bestiaryPack.length]
    },

    {
        id: 'feito-em-casa', chapter: 'deck', name: t('Feito em Casa'), goal: t('Vença com um baralho de {size} criaturas escolhidas por você.', { size: DECK_SIZE }),
        phrase: t('Receita própria, sem conservantes e com um pouco de pelo de lobisomem.'),
        isEarned: facts => isWin(facts) && facts.ownCards.length === DECK_SIZE
    },
    {
        id: 'panelinha', chapter: 'deck', name: t('Panelinha'), goal: t('Vença com um baralho de {size} criaturas escolhidas por você, de no máximo 2 elementos.', { size: DECK_SIZE }),
        phrase: t('Aqui só entra quem é da turma, e a turma já comeu tudo.'),
        isEarned: facts => isWin(facts) && facts.ownCards.length === DECK_SIZE && countTypes(facts.ownCards) <= 2
    }
];

const isAchievement = id => achievements.some(achievement => achievement.id === id);
const isValidSave = saved => saved?.version === 1 && Array.isArray(saved.earned) && Array.isArray(saved.wonModes);

export class Achievements {
    #storage;
    #key;
    #collection;
    #journey;
    #earned = new Set();
    #wonModes = new Set();

    constructor(storage, key, collection, journey) {
        this.#storage = storage;
        this.#key = key;
        this.#collection = collection;
        this.#journey = journey;
        this.#load();
    }

    // Seals from another tab are added to the ones already known here.
    #load() {
        const saved = SavedGameStore.read(this.#storage, this.#key, isValidSave);
        saved?.earned.filter(isAchievement).forEach(id => this.#earned.add(id));
        saved?.wonModes.filter(isGameMode).forEach(id => this.#wonModes.add(id));
    }

    // The rivals already beaten count as wins in the modes of their stops.
    #getFacts() {
        const journeyModes = journeyStops.filter(stop => this.#journey.has(stop.id)).map(stop => stop.mode);
        return {
            game: null, stop: null, ownCards: [], collection: this.#collection, journey: this.#journey,
            wonModes: new Set([...this.#wonModes, ...journeyModes])
        };
    }

    get size() {
        return this.#earned.size;
    }

    get isComplete() {
        return this.size === achievements.length;
    }

    has(id) {
        return this.#earned.has(id);
    }

    // [done, total] of an achievement that is reached little by little, or null.
    getProgress(achievement) {
        return achievement.getProgress?.(this.#getFacts()) ?? null;
    }

    // Gives the seals earned by a game that just ended or, without one, by what
    // the player had already done. Returns the new ones.
    // Call it after the game's pages are open and its stop is won.
    award({ game = null, stop = null, ownCards = [] } = {}) {
        this.#load();
        const modesBefore = this.#wonModes.size;
        if (game?.outcome === 'win') this.#wonModes.add(game.mode);
        const facts = { ...this.#getFacts(), game, stop, ownCards };
        const earned = achievements.filter(({ id, isEarned, getProgress }) => {
            if (this.has(id)) return false;
            if (isEarned) return isEarned(facts);
            const [done, total] = getProgress(facts);
            return done >= total;
        });
        earned.forEach(({ id }) => this.#earned.add(id));
        if (earned.length || this.#wonModes.size !== modesBefore) {
            SavedGameStore.write(this.#storage, this.#key, { version: 1, earned: [...this.#earned], wonModes: [...this.#wonModes] });
        }
        return earned;
    }
}
