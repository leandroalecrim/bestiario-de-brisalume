// Ways to play, in the order the menu shows them. All of them share the rules
// of the lanterns in GameEngine.js.
export const gameModes = [
    { id: 'classic', name: 'Clássico', description: 'Só os duelos e os seis lampiões.' },
    { id: 'wind', name: 'Vento na vila', description: 'O vento dá +20 a um elemento, e quem perde o duelo pode girá-lo.' },
    { id: 'keepsake', name: 'Lembrança', description: 'Quem perde o duelo deixa +30 para uma criatura da sua mão.' },
    { id: 'helpers', name: 'Mutirão', description: 'Duas vezes por partida, uma segunda criatura ajuda no duelo.' }
];
export const DEFAULT_GAME_MODE = 'classic';

export const isGameMode = id => gameModes.some(mode => mode.id === id);
