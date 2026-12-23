// Ways to play, in the order the menu shows them. All of them share the rules
// of the lanterns in GameEngine.js. rules: what each one adds to those.
export const gameModes = [
    { id: 'classic', name: 'Clássico', rules: [], description: 'Só os duelos e os seis lampiões.' },
    { id: 'wind', name: 'Vento na vila', rules: ['wind'], description: 'O vento dá +20 a um elemento, e quem perde o duelo pode girá-lo.' },
    { id: 'keepsake', name: 'Lembrança', rules: ['keepsake'], description: 'Quem perde o duelo deixa +30 para uma criatura da sua mão.' },
    { id: 'helpers', name: 'Mutirão', rules: ['helpers'], description: 'Duas vezes por partida, uma segunda criatura ajuda no duelo.' },
    { id: 'stroll', name: 'Passeio pela vila', rules: ['places'], description: 'A cada três duelos, a partida muda de lugar. Cada lugar dá +10 a um elemento e −10 a outro.' },
    // The last game of each chapter of the journey. The menu offers it once the chapter is complete.
    { id: 'festival', name: 'Festa', rules: ['wind', 'keepsake', 'helpers'], description: 'Vento, lembranças e ajudantes na mesma partida.' },
    { id: 'parade', name: 'Cortejo', rules: ['places', 'keepsake', 'helpers'], description: 'A partida muda de lugar a cada três duelos, com lembranças e ajudantes.' }
];
// Modes that only the second chapter of the journey uses.
export const journeyModes = [
    { id: 'stroll-helpers', name: 'Passeio com ajudantes', rules: ['places', 'helpers'], description: 'A cada três duelos, a partida muda de lugar. Duas vezes por partida, uma segunda criatura ajuda no duelo.' },
    { id: 'stroll-keepsake', name: 'Passeio com lembranças', rules: ['places', 'keepsake'], description: 'A cada três duelos, a partida muda de lugar. Quem perde o duelo deixa +30 para uma criatura da sua mão.' }
];
// The modes of the events of the village (see Events.js). They aren't in the menu nor in
// the challenge of the day.
export const eventModes = [
    { id: 'gifts', name: 'Amigo secreto', rules: ['gifts'], description: 'A cada dois duelos, cada jogador dá uma criatura da mão de presente ao outro. Quem é dada de presente ganha +15, e presente não se passa adiante.' },
    { id: 'countdown', name: 'Contagem regressiva', rules: ['countdown'], description: 'Depois de três duelos vem um com fogos: quem vence esse acende dois lampiões de uma vez, o do atributo que usou e o par dele. Os pares são Vida e Agilidade, Força e Armadura, Magia e Vontade.' }
];
export const DEFAULT_GAME_MODE = 'classic';
// The modes the journey opens in the menu, one for each chapter.
export const prizeModes = ['festival', 'parade'];

export const getMode = id => [...gameModes, ...journeyModes, ...eventModes].find(mode => mode.id === id);
export const isGameMode = id => !!getMode(id);
export const hasRule = (id, rule) => !!getMode(id)?.rules.includes(rule);
