"""Os cenários dos eventos da vila (ver js/Events.js): a praça no Natal e na virada
do ano, no mesmo desenho e tamanho dos lugares do Passeio (ver lugares.py)."""
import math
from pixel import P, L, F, E, R
from criaturas import lua, pinheiro
from lugares import morro, renderiza
import mapa

CORES = ('#e84c3c', '#f0c040', '#58b8c0', '#e070a8', '#6cc85c')

def varal(pontos, n, r=4):
    """Fio com lâmpadas coloridas, pendurado entre dois pontos com uma barriga."""
    (x0, y0), (x1, y1), queda = pontos
    fio = [(x0+(x1-x0)*t, y0+(y1-y0)*t+queda*4*t*(1-t)) for t in (k/12 for k in range(13))]
    luzes = [(x0+(x1-x0)*t, y0+(y1-y0)*t+queda*4*t*(1-t)+5) for t in ((k+.5)/n for k in range(n))]
    return [L(fio, 2.4, 'tinta', 2)]+[F(E(x,y,r,r*1.25), CORES[k % 5], 4, brilho=1) for k, (x, y) in enumerate(luzes)]

def sobrado(x, y, w, h, cor, telhado, neve=False):
    """Casa da praça, com a base em y."""
    p = [P(R(x-w/2,y-h,x+w/2,y), cor, .56, 12, reto=1), P([(x-w/2-10,y-h+4),(x-w*.3,y-h-w*.34),(x+w*.3,y-h-w*.34),(x+w/2+10,y-h+4)], telhado, .6, 12, reto=1)]
    p += [q for dx in (-w*.25, w*.25) for q in mapa.janela(x+dx, y-h*.62, 17, 19)]+mapa.porta(x, y, 20, 32)
    if neve: p += [P([(x-w/2-12,y-h+4),(x-w*.32,y-h-w*.36),(x+w*.32,y-h-w*.36),(x+w/2+12,y-h+4),(x+w*.3,y-h-w*.12),(x+w*.08,y-h-w*.04),(x-w*.14,y-h-w*.14),(x-w*.34,y-h-w*.02)], 'neve', .74, 8)]
    return p

def presente(x, y, w, h, cor, fita):
    return [P(R(x-w/2,y-h,x+w/2,y), cor, .66, 7, reto=1), F(R(x-w*.09,y-h,x+w*.09,y), fita, 4, reto=1), F(R(x-w/2,y-h*.56,x+w/2,y-h*.38), fita, 3, reto=1),
            P(E(x-w*.17,y-h-4,w*.18,5,20), fita, .74, 4), P(E(x+w*.17,y-h-4,w*.18,5,-20), fita, .66, 4)]

def natal():
    p = [*lua(96,44,22), morro([(-60,150),(80,100),(200,134),(330,92),(470,130),(660,96)], '#5474a4', .5)]
    p += [q for x, y, h in ((30,190,74),(196,186,62),(410,188,66),(574,190,80)) for q in pinheiro(x, y, h)]
    p += [morro([(-60,222),(140,212),(300,220),(460,212),(660,222)], 'neve', .7)]
    p += sobrado(96,222,104,76,'#a85c6c','#4c3c74',True)+sobrado(502,222,108,80,'#c89860','#8c3c4c',True)
    # a árvore da praça
    p += [P(R(290,200,310,232), 'madeira', .56, 6, reto=1)]
    for w, b, c in ((78,214,140), (62,172,104), (44,134,70), (28,98,42)):
        p += [P([(300-w,b), (300-w*.3,c+14), (300,c-10), (300+w*.3,c+14), (300+w,b), (300+w*.5,b+8), (300,b+3), (300-w*.5,b+8)], '#2f7c54', .62, 20)]
        p += [P([(300-w*.96,b-3), (300-w*.62,b-16), (300-w*.4,b-7), (300-w*.2,b+1), (300-w*.6,b+4)], 'neve', .74, 5)]
    p += [F(E(x,y,4.6), CORES[k % 5], 4, brilho=1) for k, (x, y) in enumerate(((262,196),(300,186),(340,198),(280,160),(322,158),(296,130),(316,122),(284,104),(304,88)))]
    p += [F([(300+(16 if k % 2 == 0 else 6.5)*math.sin(k*math.pi/5), 34-(16 if k % 2 == 0 else 6.5)*math.cos(k*math.pi/5)) for k in range(10)], 'ouro', 5, reto=1, brilho=1)]
    p += presente(236,242,34,26,'#c83c3c','ouro')+presente(368,244,40,30,'#4c7ca0','neve')+presente(332,250,28,20,'#8468a0','#f0c040')+presente(268,252,24,18,'#4c9458','#e84c3c')
    p += varal(((148,128),(262,98),18), 7)+varal(((338,98),(448,126),18), 7)
    return 'noite', p+[F(E(x,y,r), 'neve', 5) for x, y, r in ((40,70,3),(150,40,2.6),(190,84,3),(232,30,2.6),(372,44,3),(430,74,2.6),(480,36,3),(560,62,2.6),(586,120,3),(20,130,2.6),(210,150,2.6),(396,146,3),(150,186,3),(450,190,2.6),(60,240,3),(540,244,3),(180,254,2.6),(430,252,3))]

def fogos(x, y, r, cor, n=12):
    p = [F(E(x,y,r*.12), cor, 5, brilho=1)]
    for k in range(n):
        a = 2*math.pi*k/n+.2; d = r*(1 if k % 2 else .74); c, s = math.cos(a), math.sin(a)
        p += [L([(x+c*d*.34,y+s*d*.34), (x+c*d*.8,y+s*d*.8+r*.03)], 2.8, cor, 4), F(E(x+c*d,y+s*d+r*.07,3), cor, 5, brilho=1)]
    return p

def virada():
    p = fogos(112,64,58,'#f0c040')+fogos(478,58,62,'#e070a8',14)+fogos(210,34,34,'#58b8c0',10)+fogos(392,32,32,'#6cc85c',10)+fogos(566,120,30,'#f0c040',10)+fogos(34,130,28,'#e84c3c',10)
    p += [morro([(-60,176),(100,150),(230,172),(400,152),(660,174)], '#3c3468', .5)]
    p += [morro([(-60,234),(140,228),(300,236),(460,228),(660,234)], '#54488c', .56)]
    p += sobrado(70,226,96,60,'#5c6ca4','#3c3464')+sobrado(178,228,84,52,'#a85c6c','#4c3c74')+sobrado(424,228,86,54,'#5c9484','#3c3464')+sobrado(532,226,98,62,'#b87c5c','#5c3050')
    # a torre do relógio
    p += [P(R(262,84,338,250), '#a08cb4', .64, 20, reto=1), P([(250,88),(300,24),(350,88)], '#a83c50', .64, 14, reto=1), P(R(254,82,346,94), '#c8b4cc', .72, 5, reto=1), L([(300,24),(300,8)], 4, 'ouro', 4), F([(300,8),(322,14),(300,20)], '#e84c3c', 4, reto=1)]
    p += [P(E(300,126,30), 'ouro', .7, 7), F(E(300,126,24), 'papel', 5, brilho=1), *(F(E(300+19*math.sin(k*math.pi/6),126-19*math.cos(k*math.pi/6),1.9), 'tinta', 0) for k in range(12))]
    p += [L([(300,126),(300,110)], 4, 'tinta', 0, reto=1), L([(300,126),(294,107)], 3, '#c83c3c', 2, reto=1), F(E(300,126,3), 'tinta', 0)]
    p += [*mapa.janela(300,178,20,26), *mapa.porta(300,246,28,44), L([(268,160),(286,157)], 2.6, '#a08cb4', 1), L([(316,206),(334,209)], 2.6, '#a08cb4', 1)]
    p += varal(((112,164),(262,118),22), 9)+varal(((338,118),(488,164),22), 9)
    return 'noite', p

EVENTOS = {'natal': natal, 'virada': virada}

def desenha():
    """Devolve {id do evento: imagem}."""
    return renderiza(EVENTOS, estrelas={'natal': 34, 'virada': 26})
