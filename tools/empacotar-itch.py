"""Monta o ZIP do jogo para o itch.io, em dist/. Leva os arquivos de app-files.js, a
própria lista, que o js/ui/preload.js lê, e a licença da fonte. O sw.js fica de fora: ele só serve ao jogo instalado pelo site."""
import json, re, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
# Limites do itch.io para jogos no navegador.
MAX_ARQUIVOS, MAX_TOTAL, MAX_CAMINHO = 1000, 500 * 2**20, 240

lista = re.search(r'\[.*\]', (RAIZ/'app-files.js').read_text(encoding='utf-8'), re.S).group()
arquivos = [a for a in json.loads(lista) if a != './'] + ['app-files.js', 'fonts/OFL.txt']
versao = json.loads((RAIZ/'package.json').read_text(encoding='utf-8'))['version']
total = sum((RAIZ/a).stat().st_size for a in arquivos)
assert len(arquivos) <= MAX_ARQUIVOS and total <= MAX_TOTAL and max(map(len, arquivos)) <= MAX_CAMINHO

destino = RAIZ/'dist'/f'brisalume-itch-{versao}.zip'
destino.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for a in arquivos:
        z.write(RAIZ/a, a)
print(f'{destino.relative_to(RAIZ)}: {len(arquivos)} arquivos, {destino.stat().st_size/2**20:.1f} MB')
