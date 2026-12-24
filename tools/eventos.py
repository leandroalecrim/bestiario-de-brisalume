"""Os cenários dos eventos da vila (ver js/Events.js): a praça no Natal, na
virada do ano e nos dois jeitos de festejar o Dia de Reis, no mesmo desenho e tamanho dos lugares do Passeio (ver lugares.py)."""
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

def estrela(x, y, r):
    pts = [(x+(r if k % 2 == 0 else r*.4)*math.sin(k*math.pi/5), y-(r if k % 2 == 0 else r*.4)*math.cos(k*math.pi/5)) for k in range(10)]
    return F(pts, 'ouro', 5, reto=1, brilho=1)

def camelo(x, y, k, manta):
    """Camelo ao longe, andando para a direita, com as patas em y e uma coroa entre as corcovas."""
    v = lambda pts: [(x+a*k, y+b*k) for a, b in pts]
    cor = '#b8804c'
    p = [L(v([(a,-34),(a+d,-16),(a+d*.4,0)]), 5.5*k, cor, 1 if n % 2 else 2) for n, (a, d) in enumerate(((-24,-5),(-15,4),(14,-4),(23,5)))]
    p += [P(v([(-32,-36),(-28,-50),(-18,-66),(-6,-52),(4,-52),(14,-66),(26,-52),(32,-40),(24,-30),(-24,-30)]), cor, .62, 9*k)]
    p += [L(v([(27,-42),(40,-46),(44,-66)]), 9*k, cor, 3), P(v([(38,-74),(50,-76),(60,-68),(58,-62),(42,-62)]), cor, .68, 5*k), F(E(x+48*k,y-70*k,1.8*k), 'tinta', 0)]
    p += [L(v([(-32,-44),(-38,-28)]), 2.6, cor, 1), P(v([(-9,-54),(8,-54),(12,-34),(-13,-34)]), manta, .66, 5*k), L(v([(-12,-37),(11,-37)]), 2.4, 'ouro', 4)]
    return p+[F(v([(-9,-56),(-11,-72),(-5,-65),(0,-75),(5,-65),(11,-72),(9,-56)]), 'ouro', 4, reto=1)]

def sapato(x, y, cor): return [P([(x-9,y-14),(x-1,y-14),(x+2,y-7),(x+12,y-5),(x+13,y),(x-9,y)], cor, .64, 4), L([(x-9,y),(x+13,y)], 2.4, 'tinta', 1)]

def reis():
    p = [L([(470,50),(556,18)], 3, 'ouro', 3), L([(466,42),(536,8)], 2.4, 'ouro', 2), L([(474,58),(560,34)], 2.4, 'ouro', 2), estrela(456,52,30)]
    p += [morro([(-60,140),(90,112),(230,138),(380,108),(520,130),(660,106)], '#4c4484', .5), morro([(-60,196),(110,182),(300,196),(480,180),(660,194)], '#7c5c8c', .54)]
    p += camelo(196,212,1.05,'#c83c3c')+camelo(304,214,1.05,'#3c8c6c')+camelo(412,212,1.05,'#4c6cb0')
    p += [morro([(-60,232),(140,222),(300,230),(460,222),(660,232)], '#a87c5c', .62)]
    p += sobrado(66,232,104,78,'#c87850','#5c3464')+sobrado(538,232,104,78,'#5c84a4','#8c3c4c')
    p += [q for x, c in ((150,'#c83c3c'),(182,'#4c9458'),(414,'#4c7ca0'),(446,'#8468a0')) for q in sapato(x, 250, c)]
    p += presente(252,254,32,24,'#4c7ca0','ouro')+presente(296,258,38,30,'#c83c3c','neve')+presente(342,254,30,22,'#4c9458','#f0c040')
    return 'noite', p

def galette():
    p = [*lua(96,44,20), morro([(-60,150),(80,104),(200,138),(330,100),(470,132),(660,100)], '#5474a4', .5), morro([(-60,216),(140,206),(300,214),(460,206),(660,216)], '#6c84a8', .6)]
    p += sobrado(82,218,108,80,'#a85c6c','#4c3c74')+sobrado(518,218,108,80,'#c89860','#8c3c4c')
    # a mesa, o bolo com uma fatia puxada e a coroa de papel dourado
    p += [P(R(170,226,430,340), '#c83c50', .6, 8, reto=1), P(R(158,214,442,230), 'neve', .8, 5, reto=1)]
    p += [P([(212,190),(388,190),(382,214),(218,214)], '#b46c2c', .56, 8), P(E(300,190,90,24), '#e8a040', .74, 10)]
    p += [L([(300+a*.22,190+b*.22),(300+a*.6,190+b*.6),(300+a*.86,190+b*.86)], 2.6, '#a85c24', 1) for a, b in ((-80,-6),(-56,-17),(0,-23),(56,-17),(80,-6),(80,8),(-80,8),(-52,18),(52,18))]
    p += [F([(300,190),(276,215),(326,215)], '#5c2c1c', 1, reto=1), P([(300,206),(272,236),(330,236)], '#f0b050', .74, 6, reto=1), F(E(302,226,5,4), 'neve', 5)]
    p += [P([(262,162),(254,112),(276,136),(300,98),(324,136),(346,112),(338,162)], 'ouro', .72, 8, reto=1), P(R(262,154,338,166), 'ouro', .56, 5, reto=1)]
    p += [F(E(x,y,4.6), c, 4, brilho=1) for x, y, c in ((254,110,'#e84c3c'),(300,96,'#58b8c0'),(346,110,'#e84c3c'),(278,160,'#6cc85c'),(300,160,'#e070a8'),(322,160,'#6cc85c'))]
    p += varal(((134,126),(250,84),18), 7)+varal(((350,84),(466,126),18), 7)
    return 'noite', p

EVENTOS = {'natal': natal, 'virada': virada, 'reis': reis, 'galette': galette}

def desenha():
    """Devolve {id do evento: imagem}."""
    return renderiza(EVENTOS, estrelas={'natal': 34, 'virada': 26, 'reis': 34, 'galette': 26})
