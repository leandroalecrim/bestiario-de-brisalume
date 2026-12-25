"""Desenha todas as artes do jogo. As criaturas (128x96) estão em criaturas.py, o movimento delas em movimentos.py, o
mapa da Jornada em mapa.py, os lugares do Passeio em lugares.py, os cenários dos eventos em eventos.py e os selos das conquistas e da pista da semana em selos.py; os moradores que ajudam em moradores.py; os ícones, o emblema e as cenas ficam aqui, com 4 cores e pontilhado ordenado.
Tudo é desenhado por formas geométricas; nenhuma imagem externa é usada.
Uso: python3 tools/gerar-artes.py (precisa de numpy, scipy e Pillow)."""
import math, os, re, unicodedata
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
import eventos, lugares, mapa, moradores, movimentos, pixel, selos
from criaturas import CRIATURAS

W, H, S = 64, 48, 8
BAYER = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]) / 16 + 1/32
Y, X = np.mgrid[0:H, 0:W].astype(float)
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
out = raiz

def mask(fn):
    im = Image.new('L', (W*S, H*S)); fn(ImageDraw.Draw(im))
    return np.array(im.resize((W, H), Image.BOX)) > 127
def sc(p): return [(x*S, y*S) for x, y in p]
def poly(*p): return mask(lambda d: d.polygon(sc(p), fill=255))
def ell(cx, cy, rx, ry): return mask(lambda d: d.ellipse([(cx-rx)*S, (cy-ry)*S, (cx+rx)*S, (cy+ry)*S], fill=255))
def line(p, w): 
    def f(d):
        d.line(sc(p), fill=255, width=int(w*S), joint='curve')
        for x, y in p: d.ellipse([(x-w/2)*S, (y-w/2)*S, (x+w/2)*S, (y+w/2)*S], fill=255)
    return mask(f)
def px(*p):
    m = np.zeros((H, W), bool)
    for x, y in p: m[y, x] = True
    return m
def grow(m, diag=False):
    g = m.copy()
    g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
    return grow(g) if diag else g
def lin(x0, y0, x1, y1, a, b):
    t = ((X-x0)*(x1-x0)+(Y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2)
    return a+(b-a)*np.clip(t, 0, 1)
def rad(cx, cy, r, a, b): return a+(b-a)*np.clip(np.hypot(X-cx, Y-cy)/r, 0, 1)

def recorte(lv, m, pal):
    """A imagem só onde m é verdadeiro; o resto fica transparente."""
    return Image.fromarray(np.dstack([np.array(pal, 'uint8')[lv], np.where(m, 255, 0).astype('uint8')]))

class Art:
    def __init__(s, bg): s.c = np.zeros((H, W))+bg; s.body = np.zeros((H, W), bool)
    def bg(s, m, t): s.c = np.where(m, t, s.c)
    def part(s, m, t, edge=True):
        """Parte do personagem com contorno escuro de 1 px por dentro da silhueta vizinha."""
        if edge: s.c = np.where(grow(m) & ~m, 0, s.c); s.body |= grow(m)
        s.body |= m; s.c = np.where(m, t, s.c)
    def ink(s, m, t=0): s.c = np.where(m, t, s.c)
    def halo(s, t=3): s.c = np.where(grow(s.body) & ~s.body, t, s.c)
    def save(s, name, pal):
        lv = np.clip(np.floor(s.c)+((s.c % 1) > np.tile(BAYER, (H//4, W//4))), 0, 3).astype(int)
        lv[0] = lv[-1] = 0; lv[:, 0] = lv[:, -1] = 0
        im = Image.fromarray(np.array(pal, 'uint8')[lv]); im.save(f'{out}/{name}.png')
        return im

def stars(a, pts, t=3):
    for x, y, big in pts:
        a.ink(px((x, y)), t)
        if big: a.ink(px((x-1, y), (x+1, y), (x, y-1), (x, y+1)), t)

def pinwheel(a, cx, cy, r, t1=2.9, t2=1.6, n=6):
    for k in range(n):
        q = k*2*math.pi/n; p = lambda d, o: (cx+d*math.cos(q+o), cy+d*math.sin(q+o))
        a.part(poly((cx,cy), p(r*.62,-.42), p(r,.02), p(r*.55,.42)), t1 if k % 2 else t2)
    a.part(ell(cx, cy, r*.16+.6, r*.16+.6), 3)

# Ícones dos elementos: um símbolo grande sobre um estandarte listrado.
def estandarte():
    a = Art(np.where((X+Y) % 8 < 4, 1.0, 1.4)); a.ink((X < 4) | (X > 59), 2); return a

def icone_fogo():
    a = estandarte(); a.part(poly((32,2),(40,14),(44,10),(51,26),(47,40),(38,46),(26,46),(17,40),(13,27),(20,15),(24,20)), lin(0,4,0,46,2.9,2)); a.ink(poly((32,20),(41,33),(37,45),(27,45),(23,33)), 3); a.ink(poly((32,32),(36,40),(33,45),(29,42)), 1)
    a.halo(); return a, 'fogo', [(48,8,16),(176,40,32),(240,144,40),(255,244,168)]

def icone_gelo():
    a = estandarte(); m = np.zeros((H, W), bool)
    for k in range(3):
        t = k*math.pi/3+math.pi/6; c, z = math.cos(t), math.sin(t); m |= line([(32-21*c,24-21*z),(32+21*c,24+21*z)], 3.4)
        for d in (-1, 1):
            for o in (-.75, .75): m |= line([(32+d*12*c,24+d*12*z),(32+d*12*c+d*7*math.cos(t+o),24+d*12*z+d*7*math.sin(t+o))], 2.6)
    a.part(m, 3); return a, 'gelo', [(16,32,72),(48,112,176),(144,208,232),(248,255,255)]

def icone_mata():
    a = estandarte(); a.part(line([(32,46),(32,26)], 3), 2.4); a.part(poly((31,34),(12,32),(6,14),(24,16)), lin(8,14,30,34,3,1.9)); a.part(poly((33,28),(36,10),(56,3),(56,22)), lin(36,4,54,28,3,1.9)); a.ink(line([(30,33),(14,20)], 1.2), 0); a.ink(line([(34,27),(50,10)], 1.2), 0)
    a.halo(); return a, 'mata', [(16,40,24),(48,120,56),(160,200,72),(248,252,200)]

def icone_pedra():
    a = estandarte(); a.part(ell(32, 38, 21, 8), lin(12,30,50,46,2.8,1.9)); a.part(ell(31, 24, 15, 7), lin(17,18,46,30,3,2)); a.part(ell(34, 11, 9, 6), lin(26,6,42,16,3,2.2)); a.ink(line([(24,36),(29,40),(27,43)], 1.2), 0)
    a.halo(); return a, 'pedra', [(32,24,24),(120,96,72),(192,168,128),(252,248,224)]

def icone_raio():
    a = estandarte(); a.part(poly((35,2),(14,27),(28,28),(22,46),(50,19),(35,19),(45,2)), lin(20,4,40,44,3,2.2)); a.halo(); return a, 'raio', [(56,32,8),(200,128,16),(248,200,48),(255,252,208)]

def icone_sombra():
    a = estandarte(); a.part(ell(30, 24, 20, 20) & ~ell(40, 19, 16, 16), lin(10,10,44,44,3,2)); stars(a, [(44,16,1),(51,29,0),(40,25,0)]); a.halo(); return a, 'sombra', [(24,8,48),(96,64,144),(176,144,216),(252,248,255)]

def vida(nome, t):
    """Como cada elemento se mexe no instante t: uma função que leva o ponto da tela ao ponto do desenho."""
    s = lambda voltas, fase=0: math.sin(2*math.pi*(voltas*t+fase))
    if nome == 'fogo': return lambda x, y: (x-np.rint((46-y)/46*2.6*np.sin(2*math.pi*(2*t+y/26))), y+np.rint((46-y)/46*1.4*s(3)))
    if nome == 'gelo': return lambda x, y: (32+(x-32)/(1+.07*s(1)), 24+(y-24)/(1+.07*s(1)))
    if nome == 'mata': return lambda x, y: (x-np.rint((46-y)/46*3*s(1)), y)
    if nome == 'pedra': return lambda x, y: (x-np.rint(1.4*s(1))*(y < 17), y+(s(1, .25) > .6)*(y < 17)+(s(1, .1) > .8)*(y < 31))
    if nome == 'raio': return lambda x, y: (x-(1 if round(t*20) % 2 else -1)*(.1 < t < .3), y)
    return lambda x, y: (x, y-np.rint(1.6*s(1)))

def elemento(icone):
    """O desenho parado de um elemento e, na pasta vivos, o mesmo em movimento."""
    a, nome, pal = icone(); parado = a.save(nome, pal); cores = np.array(pal, 'uint8')
    fundo = estandarte(); lv = np.clip(np.floor(fundo.c)+((fundo.c % 1) > np.tile(BAYER, (H//4, W//4))), 0, 3).astype(int)
    lv[0] = lv[-1] = 0; lv[:, 0] = lv[:, -1] = 0; fundo = cores[lv]; arte = np.array(parado); corpo = grow(a.body); quadros = []
    for k in range(movimentos.QUADROS):
        t = k/movimentos.QUADROS; x, y = (np.clip(np.rint(v), 0, m-1).astype(int) for v, m in zip(vida(nome, t)(X, Y), (W, H))); q = np.where(corpo[y, x][..., None], arte[y, x], fundo)
        brilho = abs(X+Y-150*t) < 7 if nome == 'gelo' else np.full((H, W), nome == 'raio' and .1 < t < .3 and k % 2 == 0)      # o reflexo que corre pelo gelo e o clarão do raio
        q = np.where((corpo[y, x] & brilho)[..., None] & (q != cores[0]).any(-1, keepdims=True), cores[3], q)
        q[0] = q[-1] = cores[0]; q[:, 0] = q[:, -1] = cores[0]; quadros.append(q)
    movimentos.salva(f'{out}/vivos/{nome}.png', quadros)
    return parado

def emblema():
    """Cata-vento em flor de Brisalume: verso das cartas e ícone da página (48x48)."""
    global W, X, Y
    W = 48; Y, X = np.mgrid[0:H, 0:W].astype(float)
    a = Art(np.where((X+Y) % 6 < 3, .8, 1.2)); pinwheel(a, 24, 24, 21, 2.9, 1.9, 8); a.ink(ell(24, 24, 1.6, 1.6), 0); a.halo()
    return a.save('emblema', [(24,12,56),(96,56,168),(248,176,56),(255,248,216)])

def icone_do_aplicativo(tam, r):
    """O cata-vento em uma tela maior, para a tela inicial do celular. r é o raio das pás.
    As cores são lisas, porque o pontilhado vira ruído quando o ícone encolhe."""
    global W, H, X, Y
    W, H = tam, tam; Y, X = np.mgrid[0:H, 0:W].astype(float); c = tam/2
    a = Art(np.full((H, W), 1.)); pinwheel(a, c, c, r, 3, 2, 8); a.ink(ell(c, c, 1.6, 1.6), 0); a.halo()
    return Image.fromarray(np.array([(24,12,56),(96,56,168),(248,176,56),(255,248,216)], 'uint8')[a.c.astype(int)])

def aplicativo():
    """nome: (lado da arte, raio, ampliação). O recortável cabe no círculo do Android."""
    for nome, (tam, r, vezes) in {'icone-180': (60, 26, 3), 'icone-192': (64, 28, 3), 'icone-512': (64, 28, 8), 'icone-recortavel-512': (64, 22, 8)}.items():
        icone_do_aplicativo(tam, r).resize((tam*vezes, tam*vezes), Image.NEAREST).save(f'{raiz}/app/{nome}.png')

# Peças das cutscenes. Saem em 4 tons de cinza, do mais escuro ao mais claro, e
# js/cutscene/ troca os tons pela paleta de cada cena. A cena tem 160x96.
CINZAS = [(0,0,0),(85,85,85),(170,170,170),(255,255,255)]

def tela(w, h):
    global W, H, X, Y
    W, H = w, h; Y, X = np.mgrid[0:H, 0:W].astype(float)

def peca(a, m=None):
    lv = np.clip(np.floor(a.c)+((a.c % 1) > np.tile(BAYER, (H//4, W//4))), 0, 3).astype(int)
    return recorte(lv, grow(a.body) if m is None else m, CINZAS)

def tiras(quadros):
    """Junta os quadros de uma animação lado a lado."""
    im = Image.new('RGBA', (sum(q.width for q in quadros), quadros[0].height))
    for i, q in enumerate(quadros): im.paste(q, (i*q.width, 0))
    return im

CASAS = [(2,70,20,11), (24,65,17,14), (44,71,21,10), (129,69,18,12), (149,74,19,9)]   # x, y, largura, telhado

def vila():
    """Colina com o moinho e as casas, de janelas apagadas."""
    tela(160, 96); a = Art(0)
    chao = Y > 84-10*np.exp(-((X-98)/34)**2)+1.4*np.sin(X/9)
    a.part(chao, lin(0,72,0,96,1.3,.2))
    a.part(poly((90,78),(93,36),(107,36),(111,78)), lin(90,0,111,0,2.3,.9))           # torre
    for y in (46, 56, 66): a.ink((np.abs(Y-y) < .5) & (X > 91) & (X < 110) & (X % 6 < 4), .3)
    a.part(poly((90,37),(100,25),(110,37)), lin(90,0,110,0,1.7,.6))
    a.part(poly((97,78),(97,70),(100,67),(104,70),(104,78)), .2)
    for x, y, w, t in CASAS:
        a.part(poly((x+2,y),(x+w-2,y),(x+w-2,y+17),(x+2,y+17)), lin(x,0,x+w,0,2,1))
        a.part(poly((x+w-6,y-t+1),(x+w-3,y-t+1),(x+w-3,y),(x+w-6,y)), 1.5)            # chaminé
        a.part(poly((x-1,y+1),(x+w*.45,y-t),(x+w+1,y+1)), lin(x,y-t,x+w,y+1,1.6,.6))
    a.halo(2); a.ink(janelas_mascara(), 0)
    a.part(Y > 90+1.5*np.sin(X/6+1), .4, edge=False)
    return peca(a)

def janelas_mascara():
    m = np.zeros((H, W), bool)
    for x, y, w, t in CASAS:
        for wx in (x+4, x+w-8): m[y+4:y+9, wx:wx+4] = True
    m[42:47, 98:102] = True; m[59:63, 98:102] = True
    return m

def vila_janelas():
    """Só as janelas acesas, para acender por cima da vila."""
    tela(160, 96); a = Art(3); m = janelas_mascara()
    for x, y, w, t in CASAS:
        for wx in (x+4, x+w-8): a.ink((np.abs(Y-y-6) < .5) & (X >= wx) & (X < wx+4), 2)
    return peca(a, m)

def catavento(tam, r, quadros=8):
    """As pás do emblema em um quarto de volta; depois disso o desenho se repete."""
    tela(tam, tam); saida = []
    for k in range(quadros):
        a = Art(0); c = tam/2; g = k*math.pi/2/quadros
        for i in [1,3,5,7,0,2,4,6]:
            q = i*math.pi/4+g; p = lambda d, o: (c+d*math.cos(q+o), c+d*math.sin(q+o))
            a.part(poly((c,c), p(r*.62,-.42), p(r,.02), p(r*.55,.42)), 2.9 if i % 2 else 1.9)
        a.part(ell(c, c, r*.16+.6, r*.16+.6), 3)
        if r > 12: a.ink(ell(c, c, 1.6, 1.6), 0)
        a.halo(3); saida.append(peca(a))
    return tiras(saida)

def nuvens():
    """Faixa de nuvens que se repete a cada 160 pixels."""
    tela(160, 40); a = Art(0)
    for x, y, rx, ry in ((14,14,20,11),(34,20,18,9),(58,12,22,12),(82,20,20,10),(106,13,21,12),(130,19,19,10),(150,12,19,11)):
        for d in (-160, 0, 160): a.part(ell(x+d, y, rx, ry), rad(x+d-5, y-6, rx*1.3, 1.9, .7), edge=False)
    a.part(Y < 14, .9, edge=False)
    a.c = np.where(grow(a.body) & ~a.body, 2, a.c)
    return peca(a)

def mureta():
    """Muro de pedra com bandeirinhas, que se repete a cada 160 pixels."""
    tela(160, 28); a = Art(0)
    a.part(Y > 5, lin(0,5,0,28,1.8,.7), edge=False)
    for r, y in enumerate((6, 13, 20, 27)):
        a.ink(np.abs(Y-y) < .5, 0)
        for x in range((r % 2)*8, 160, 16): a.ink((X == x) & (Y > y) & (Y < y+7), 0)
        for x in range((r % 2)*8+3, 160, 16): a.ink((np.abs(Y-y-1) < .5) & (X >= x) & (X < x+6), 2.4)
    a.ink((Y > 1) & (Y < 6), 2.6); a.ink(np.abs(Y-1) < .5, 0); a.ink(np.abs(Y-2) < .5, 3)
    for x in range(8, 160, 16):
        c = 3 if (x//16) % 2 else 1.5
        a.part(poly((x-5,7),(x+6,7),(x+.5,17)), c)
    return peca(a, Y > 0)

def colina():
    """Barranco de capim com poças: o primeiro plano da derrota."""
    tela(160, 40); a = Art(0)
    a.part(Y > 9+3*np.sin(X/21+2)+1.2*np.sin(X/5), lin(0,6,0,40,1.5,.3))
    for x in range(2, 160, 7):
        y = 10+3*math.sin(x/21+2); a.part(poly((x-2,y+3),(x-3+(x % 3),y-4),(x,y),(x+2,y-5),(x+3,y+3)), 1.2)
    for x, y, r in ((30,31,15),(112,33,19)): a.ink(ell(x, y, r, 3.2), 0); a.ink(ell(x, y, r-1.4, 2.2), 1.9)
    a.halo(2)
    return peca(a)

def lampiao():
    """Lampião pequeno, que fica aceso na chuva."""
    tela(16, 24); a = Art(0)
    a.part(poly((3,20),(13,20),(14,23),(2,23)), 1.4); a.part(poly((3,9),(13,9),(12,20),(4,20)), .6)
    a.ink(poly((8,10),(11,16),(9.5,19),(6.5,19),(5,16)), 3); a.ink(ell(8, 17.5, 1, 1), 2)
    a.part(poly((2,9),(8,4),(14,9)), 1.6); a.part(ell(8, 3, 2.4, 2) & ~ell(8, 3, 1, .8), 2)
    a.halo(2); return peca(a)

def placa():
    """Placa de madeira com uma seta para a direita e uma casinha, do final do capítulo 2."""
    tela(48, 60); a = Art(0)
    a.part(poly((20,4),(26,4),(26,59),(20,59)), lin(20,0,26,0,1.7,.9))
    a.part(poly((3,9),(36,9),(45,20),(36,31),(3,31)), lin(3,9,3,31,2.95,2.2))
    a.part(poly((9,20),(16,13),(23,20)), .3, edge=False); a.ink(poly((11,20),(21,20),(21,27),(11,27)), .3); a.ink(poly((15,22),(18,22),(18,27),(15,27)), 3)
    a.ink(line([(27,20),(36,20)], 2), .3); a.ink(poly((34,15),(40,20),(34,25)), .3)
    a.halo(3); return peca(a)

CENAS = {'vila': vila, 'vila-janelas': vila_janelas, 'nuvens': nuvens, 'mureta': mureta, 'colina': colina, 'lampiao': lampiao, 'placa': placa,
         'catavento': lambda: catavento(56, 26), 'catavento-pequeno': lambda: catavento(20, 9)}

ELEMENTOS = [lambda icone=icone: elemento(icone) for icone in (icone_fogo, icone_gelo, icone_mata, icone_pedra, icone_raio, icone_sombra)]

def slug(nome):
    """O mesmo nome de arquivo que js/CreatureCard.js calcula."""
    sem_acento = re.sub('[\u0300-\u036f]', '', unicodedata.normalize('NFD', nome)).lower()
    return re.sub('[^a-z0-9]+', '-', sem_acento)

def jornada():
    for nome, imagem in mapa.desenha().items(): imagem.save(f'{raiz}/jornada/{nome}.png')

def passeio():
    for nome, imagem in lugares.desenha().items(): imagem.save(f'{raiz}/lugares/{nome}.png')

def festas():
    for nome, imagem in eventos.desenha().items(): imagem.save(f'{raiz}/eventos/{nome}.png')

def ajudantes():
    for nome, imagem in moradores.desenha().items(): imagem.save(f'{raiz}/moradores/{nome}.png')
    for nome in moradores.MORADORES: movimentos.salva(f'{raiz}/moradores/vivos/{nome}.png', moradores.quadros(nome))

def conquistas():
    for nome, imagem in selos.desenha().items(): imagem.save(f'{raiz}/selos/{nome}.png')

def pista():
    selos.pista().save(f'{raiz}/pista/selo.png')

def criatura(nome):
    cena = CRIATURAS[nome](); arte, corpo = pixel.desenha(cena)
    Image.fromarray(arte).save(f'{raiz}/criaturas/{slug(nome)}.png')
    Image.fromarray(pixel.recorte(arte, corpo)).save(f'{raiz}/criaturas/recortes/{slug(nome)}.png')
    movimentos.salva(f'{raiz}/criaturas/vivas/{slug(nome)}.png', movimentos.quadros(nome, cena))

if __name__ == '__main__':
    for pasta in ('criaturas/recortes', 'criaturas/vivas', 'elementos/vivos', 'cenas', 'jornada', 'lugares', 'eventos', 'moradores/vivos', 'selos', 'pista', 'app'): os.makedirs(os.path.join(raiz, pasta), exist_ok=True)
    for pasta, artes in (('elementos', ELEMENTOS), ('', [emblema])):
        out = os.path.join(raiz, pasta)
        for arte in artes: assert len(arte().getcolors()) <= 4, pasta
    for nome, cena in CENAS.items(): cena().save(f'{raiz}/cenas/{nome}.png')
    aplicativo()
    jornada()
    passeio()
    festas()
    ajudantes()
    conquistas()
    pista()
    with Pool() as processos: processos.map(criatura, CRIATURAS, chunksize=1)
