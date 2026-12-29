# Bestiário de Brisalume

Jogo de cartas com criaturas de fantasia geradas por IA. Vença duelos com 102 criaturas de 6 elementos e acenda 4 dos 6 lampiões da vila antes do oponente. Na Jornada por Brisalume, enfrente dezoito rivais pelos lugares da vila, em três capítulos. Está em português, inglês, espanhol e francês. Funciona no navegador, sem etapa de build, e pode ser instalado como aplicativo para jogar sem internet.

**[Jogar no navegador](https://leandroalecrim.github.io/bestiario-de-brisalume/)**

## Instalar

- **Android e computador (Chrome ou Edge):** abra a Ajuda, no menu do jogo, e toque em Instalar. Se o botão não aparecer, procure Instalar aplicativo ou Adicionar à tela inicial no menu do navegador.
- **iPhone e iPad:** no Safari, toque em Compartilhar e em Adicionar à Tela de Início. O aplicativo não enxerga o que foi salvo no Safari, então o botão Instalar, também na Ajuda, copia o progresso, e Trazer progresso, no aplicativo, cola.

As versões novas chegam sozinhas quando há internet.

## Rodar

O jogo usa módulos JavaScript, então precisa de um servidor local:

    npx http-server .

## Desenvolver

- `npm test` roda os testes.
- `npm run simulate` mede o equilíbrio das cartas e a duração das partidas. Com `-- 1000 journey`, mede cada parada da Jornada. Para outro modo, use `npm run simulate -- 1000 wind` (ou `keepsake`, `helpers`, `stroll`, `sparks`, `serenade` ou, com as visitas dos eventos, `gifts`, `countdown` e `costumes`).
- `python3 tools/gerar-artes.py` desenha de novo todas as imagens (precisa de numpy, scipy e Pillow). As criaturas estão em `tools/criaturas.py`, o movimento delas em `tools/movimentos.py` (as imagens animadas ficam em `img/criaturas/vivas/`), o mapa da Jornada em `tools/mapa.py`, os lugares do Passeio em `tools/lugares.py`, os cenários dos eventos em `tools/eventos.py`, os moradores que ajudam em `tools/moradores.py` e os selos das conquistas e da pista da semana em `tools/selos.py`.

As cartas ficam em `js/CardData.js`, os elementos em `js/Type.js` e as regras em `js/GameEngine.js` e `js/Stat.js`. Os modos do menu ficam em `js/Modes.js`, e as regras de cada um em `js/Wind.js` (Vento na vila), `js/Keepsake.js` (Lembrança), `js/Helper.js` (Mutirão), `js/Places.js` (Passeio pela vila), `js/Sparks.js` (Faíscas) e `js/Music.js` (a música do capítulo 3 da Jornada e da Serenata). Os moradores que ajudam uma vez por partida ficam em `js/Neighbors.js`. O oponente fica em `js/OpponentAI.js`, e a sugestão de um nível mais difícil, em `js/LevelTip.js`. As frases do Bestiário ficam em `js/Lore.js`, e as páginas que cada vitória abre em `js/Collection.js`. O baralho do jogador fica em `js/Deck.js`. As conquistas, com as metas e as frases, ficam em `js/Achievements.js`. A partida guiada, com as cartas e as falas de cada lição, fica em `js/Tutorial.js`. O desafio do dia, com o sorteio de cada data e o texto do resultado, fica em `js/Daily.js`. A pista da semana, com o sorteio e as regras dos palpites, fica em `js/Clue.js`, e os bilhetes em `js/Riddles.js`: criatura nova precisa de um, sem usar palavras do nome dela. As notificações, com o registro das partidas, ficam em `js/Notices.js`, e as estatísticas em `js/Statistics.js`. Os eventos da vila, com as datas e as visitas, ficam em `js/Events.js`, que explica como criar outro e tem o calendário de cada região. O jogador também pode seguir os eventos de outras regiões, uma escolha que `js/ui/event.js` guarda. O país vem do fuso horário do aparelho, em `js/i18n/country.js`. As regras dos modos deles ficam em `js/Gifts.js` (Amigo secreto), `js/Countdown.js` (Contagem regressiva) e `js/Costumes.js` (Troca de fantasias). Os rivais, os lugares e as falas dos capítulos da Jornada ficam em `js/Journey.js`. As cutscenes do fim da partida ficam em `js/cutscene/`: o roteiro em `scenes.js` e o desenho em `Stage.js`.

Os sons ficam em `js/audio/` e são tocados pelo próprio navegador, sem arquivos de áudio. As músicas são escritas como texto em `songs.js`, para os lugares do Passeio, em `placeSongs.js` e, para os eventos, em `eventSongs.js`. Os efeitos ficam em `effects.js` e os timbres em `instruments.js`.

O jogo instalado usa `manifest.webmanifest` e `sw.js`, que guarda todos os arquivos no aparelho. Ao criar, renomear ou remover um arquivo, rode `npm run files` para refazer a lista em `app-files.js`. Em `localhost`, os arquivos do disco vêm sempre antes dos guardados. O aviso de versão nova fica em `js/ui/update.js`, a instalação em `js/ui/install.js` e a cópia do progresso em `js/Progress.js`. O progresso fica no `localStorage`; onde o navegador o bloqueia, `js/storage.js` guarda tudo na memória até a página fechar.

Para o itch.io, `python3 tools/empacotar-itch.py` monta o ZIP do jogo em `dist/`. Dentro da página de outro site, o jogo não oferece a instalação nem usa o `sw.js`.

O fluxo de branches está em [CONTRIBUTING.md](CONTRIBUTING.md).

## Idiomas

O código tem os textos em português, dentro de `t('...')`, e cada idioma tem um dicionário em `js/i18n/`: `en.js` (inglês), `es.js` (espanhol) e `fr.js` (francês). `js/i18n/language.js` explica como criar outro idioma, e `js/ui/language.js` traduz o que está no `index.html` e troca de idioma. As palavras que mudam de um país para outro ficam no fim do dicionário, como `esByCountry`. Ao criar ou mudar um texto, atualize os três dicionários: `npm test` mostra o que falta ou sobra. Os nomes em português das criaturas e dos elementos também identificam as imagens e o progresso salvo, por isso não mudam com o idioma; para mostrar o nome de uma criatura, use `card.label`.

## Créditos

Criaturas, nomes, atributos, artes, músicas e efeitos sonoros foram criados para este jogo. As imagens são geradas por código em `tools/gerar-artes.py`. A fonte Jersey 15 usa a licença SIL Open Font License, em `fonts/OFL.txt`.
