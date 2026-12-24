"""O mapa da Jornada: a vila de Brisalume com os seis lugares dos rivais, no
mesmo desenho das criaturas (ver pixel.py). A tela tem 600x375 e vira 240x150.
Saem a vila de dia, ao entardecer e no escuro, a luz de cada lugar e a vila toda acesa para o final."""
import math
import numpy as np
from PIL import Image
import pixel
from pixel import P, L, F, E, R
from criaturas import lua, pinheiro, nuvem

LARGURA, ALTURA, BAIXO = 240, 150, 440
# Onde a luz de cada lugar nasce, na tela de 600x375, e o alcance dela. Os botões
# dos lugares ficam em js/ui/journey.js.
LUGARES = {'ponte': (154, 308, 100), 'mata': (72, 168, 78), 'moinho': (216, 106, 84), 'sotao': (304, 236, 80), 'padaria': (440, 262, 84), 'chamine': (508, 84, 84)}
BAYER = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32

def morro(pontos, cor, tom=.5): return P([(-60,BAIXO), *pontos, (660,BAIXO)], cor, tom, 16, fundo=1)
def janela(x, y, w=13, h=15): return [F(R(x-w/2-2,y-h/2-2,x+w/2+2,y+h/2+2), 'madeira', 0, reto=1), F(R(x-w/2,y-h/2,x+w/2,y+h/2), 'brasa', 4, reto=1, luz=1), L([(x,y-h/2),(x,y+h/2)], 2.5, 'madeira', 1, reto=1)]
def porta(x, y, w=16, h=26, cor='madeira'): return [P([(x-w/2,y),(x-w/2,y-h*.7),(x,y-h),(x+w/2,y-h*.7),(x+w/2,y)], cor, .5, 4), F(E(x+w*.22,y-h*.4,1.8), 'ouro', 4)]
def arvore(x, y, r, cor='#3c8450'):
    return [P(R(x-r*.16,y-r*.5,x+r*.16,y+r*.35), 'madeira', .5, 4, reto=1), P(E(x-r*.38,y-r*.8,r*.6,r*.52), cor, .5, r*.5), P(E(x+r*.4,y-r*.85,r*.58,r*.5), cor, .5, r*.5), P(E(x,y-r*1.25,r*.66,r*.58), cor, .66, r*.6)]
def pedra(x, y, r): return P(E(x,y,r,r*.7), 'pedra', .62, r*.6)
def moita(x, y, r, cor='#4c9458'): return P(E(x,y,r,r*.62), cor, .6, r*.5)
def telhas(x0, x1, y0, y1, cor): return [L([(x,y),(x+5,y+3),(x+10,y)], 2.5, cor, 1) for k, y in enumerate(range(y0, y1, 9)) for x in range(int(x0+(k%2)*7), int(x1), 15)]

def ponte():
    p = [P([(98,238),(140,262),(150,296),(128,330),(96,356),(84,BAIXO),(232,BAIXO),(206,372),(212,330),(206,288),(178,256),(128,232)], '#2c6c9c', .56, 4, fundo=1)]
    p += [L([(x,y),(x+w,y)], 2.5, '#2c6c9c', 5) for x, y, w in ((132,268,14),(164,286,18),(158,344,20),(124,362,16),(178,362,14),(186,316,10))]
    p += [P([(62,346),(66,316),(104,296),(160,288),(212,296),(246,314),(250,346),(212,346),(202,326),(180,314),(152,314),(130,324),(118,346)], 'pedra', .66, 10)]
    p += [L(q, 2.5, 'pedra', 1) for q in ([(76,320),(114,307),(160,300),(206,306),(238,320)],[(94,314),(96,342)],[(220,312),(222,342)],[(138,304),(142,316)],[(176,302),(176,313)],[(72,332),(110,330)],[(208,330),(246,332)])]
    p += [P(R(56,302,76,320), 'pedra', .74, 5, reto=1), P(R(236,302,256,320), 'pedra', .74, 5, reto=1)]
    return p+[F([(156,336),(164,331),(173,335),(179,331),(178,340),(172,338),(164,341)], '#e8602c', 4)]

def mata():
    p = [q for x, y, r in ((14,150,30),(52,128,26),(112,134,27),(150,158,24),(-2,196,32)) for q in arvore(x, y, r, '#2f6e4c')]
    p += [P(E(80,206,56,14), '#6ca450', .62, 10, fundo=1)]
    p += [P([(62,206),(66,180),(94,180),(98,206)], 'pele', .74, 12), P([(38,184),(44,160),(66,142),(88,138),(110,150),(122,170),(124,184),(100,190),(60,190)], '#b03470', .68, 22)]
    p += [P(E(x,y,r,r*.7), 'osso', .7, 4, sem=1) for x, y, r in ((62,166,6),(86,154,7),(106,172,6))]+porta(80,206,13,19)
    p += [P(R(130,190,135,204), 'pele', .7, 3, reto=1), P(E(132,189,9,6), '#b03470', .7, 6)]
    return p+[q for x, y, r in ((22,228,27),(-4,244,24)) for q in arvore(x, y, r)]

def moinho():
    p = [P([(192,176),(200,98),(232,98),(242,176)], 'papel', .6, 22), P([(193,102),(200,80),(216,68),(232,80),(240,102)], '#a83c50', .66, 14)]
    p += [L([(198,122),(212,124)], 2.5, 'papel', 1), L([(222,146),(236,145)], 2.5, 'papel', 1), *janela(217,134,12,13), *porta(217,176,16,22)]
    for k in range(8):
        a = k*math.pi/4+.2; q = lambda d, o: (216+d*math.cos(a+o), 94+d*math.sin(a+o))
        p += [P([(216,94), q(26,-.4), q(43,0), q(24,.38)], '#c83c3c' if k % 2 else '#eec078', .74, 7, reto=1)]
    return p+[P(E(216,94,6), 'ouro', .8, 5)]

def casa_velha():
    p = [P(R(268,214,342,290), '#8468a0', .6, 12, reto=1), P([(256,222),(276,178),(300,166),(326,172),(354,222),(330,226),(280,226)], '#4c3c74', .62, 12, reto=1), *telhas(272,334,196,218,'#4c3c74')]
    p += [P([(286,212),(286,192),(304,178),(322,192),(322,212)], '#8468a0', .7, 6, reto=1), *janela(304,200,15,15), *janela(284,248), *janela(326,248), *porta(305,290,19,32)]
    p += [L([(272,234),(290,231)], 2.5, '#8468a0', 1), L([(312,268),(336,270)], 2.5, '#8468a0', 1), P(R(336,166,348,196), 'pedra', .56, 4, reto=1), F(R(276,240,293,244), 'madeira', 3, reto=1)]
    return p+[P(R(x,280,x+6,300), 'madeira', .6, 3, reto=1) for x in (240,250,260,352,362,372)]+[L([(238,288),(268,288)], 3, 'madeira', 3), L([(350,288),(380,288)], 3, 'madeira', 3)]

def padaria():
    c = '#a85444'; p = [P([(486,300),(490,118),(526,118),(530,300)], c, .6, 10, reto=1)]
    p += [L([(490,y),(527,y)], 2.5, c, 1, reto=1) for y in range(132,232,14)]+[L([(x,y),(x,y+14)], 2.5, c, 1, reto=1) for k, y in enumerate(range(132,218,14)) for x in ((502,518) if k % 2 else (509,))]
    p += [P(R(480,106,536,122), 'pedra', .74, 6, reto=1)]
    p += [P(R(392,240,528,316), '#e0b888', .64, 12, reto=1), P([(376,246),(406,196),(508,196),(544,246)], '#4c7ca0', .64, 14, reto=1), *telhas(396,524,212,240,'#4c7ca0')]
    p += [P([(388,204),(404,190),(430,194),(458,188),(488,194),(512,190),(526,206),(506,212),(486,206),(462,213),(438,206),(410,212)], 'neve', .74, 8)]
    p += [*janela(414,276,20,19), *janela(506,276,20,19), *porta(460,316,24,44), P([(434,262),(438,250),(482,250),(486,262)], '#c83c3c', .74, 6, reto=1), *(F(R(x,251,x+6,261), 'olho', 4, reto=1) for x in (446,460,474))]
    p += [P(E(460,232,17,8,-8), 'madeira', .82, 6), *(L([(x,227),(x+4,236)], 2.5, 'madeira', 5) for x in (450,459,468))]
    return p

def trilha():
    pontos = [(120,300),(60,290),(36,262),(60,226),(110,214),(168,196),(216,182),(262,196),(248,236),(256,300),(306,310),(372,326),(460,330)]
    curva = pixel.curva(pontos, False, 24); passos = []; resto = 0
    for a, b in zip(curva, curva[1:]):
        resto += math.dist(a, b)
        if resto > 13: resto = 0; passos.append(F(E(*b,3.6,2.4), 'papel', 3))
    return passos

def cena(dia=False):
    longe, serra, pinho, morro_a, morro_b = ('#7cb4a8','#6ca894','#3c7c5c','#5ca45c','#6cb45c') if dia else ('#6c5088','#584878','#3c5c74','#3c7454','#4c8c54')
    p = [nuvem(x, y, k, 'nuvem', fundo=1) for x, y, k in ((300,52,.9),(100,42,1),(412,60,.8),(590,40,.7))] if dia else [*lua(404,52,24), nuvem(300,56,.8,longe,fundo=1), nuvem(100,46,.9,longe,fundo=1)]
    p = [q for item in p for q in (item if isinstance(item, list) else [item])]
    p += [morro([(-60,130),(40,104),(120,122),(260,96),(380,128),(470,96),(660,136)], serra, .4)]
    p += [q for x, y, h in ((360,150,40),(386,158,46),(576,164,56),(604,172,60),(446,148,34)) for q in pinheiro(x, y, h, pinho)]
    p += [morro([(-60,172),(60,160),(140,176),(216,158),(300,176),(400,204),(500,190),(660,176)], morro_a, .5), morro([(-60,232),(60,214),(180,226),(300,262),(430,284),(560,268),(660,254)], morro_b, .56)]
    p += trilha()+moinho()+mata()+casa_velha()+padaria()+ponte()
    p += [morro([(230,BAIXO),(260,366),(360,352),(480,360),(660,344)], morro_a, .5)]
    p += [q for x, y, r in ((568,300,32),(594,340,34),(34,372,30)) for q in arvore(x, y, r)]
    return p+[moita(400,352,16), moita(424,358,12), moita(280,356,13), moita(176,190,10), moita(262,180,9), moita(556,338,12), pedra(330,348,8), pedra(16,300,9), pedra(348,212,6)]

def desenha():
    """Devolve {nome: imagem}: mapa, mapa-festa e luz-<lugar>, do capítulo 1, mapa-dia, do capítulo 2, e mapa-tarde, do capítulo 3."""
    antes = pixel.LARG, pixel.ALT; pixel.LARG, pixel.ALT = LARGURA, ALTURA
    try:
        partes = cena(); base = dict(ceu='noite', estrelas=44)
        acesa = pixel.desenha({**base, 'partes': [{**o, 'brilho': 1} if o.get('luz') else o for o in partes]})[0]
        apagada = pixel.desenha({**base, 'partes': [{**o, 'cor': 'tinta', 'i': 2} if o.get('luz') else o for o in partes]})[0]
        dia = pixel.desenha(dict(ceu='dia', partes=[{**o, 'cor': '#38486c', 'i': 2} if o.get('luz') else o for o in cena(dia=True)]))[0]
        tarde = pixel.desenha(dict(ceu='tarde', partes=[{**o, 'brilho': 1} if o.get('luz') else o for o in cena(dia=True)]))[0]
    finally: pixel.LARG, pixel.ALT = antes
    escura = (apagada*np.array([.46,.5,.78])+np.array([4,4,16])).clip(0, 255).astype('uint8')
    clara = (acesa*np.array([1.06,1.02,.88])+np.array([10,4,0])).clip(0, 255).astype('uint8')
    yy, xx = np.mgrid[0:ALTURA, 0:LARGURA]; limiar = np.tile(BAYER, (ALTURA//4+1, LARGURA//4))[:ALTURA]
    saida = {'mapa': Image.fromarray(escura), 'mapa-festa': Image.fromarray(clara), 'mapa-dia': Image.fromarray((dia*np.array([1.3,1.24,1.12])).clip(0, 255).astype('uint8')),
             'mapa-tarde': Image.fromarray((tarde*np.array([1.2,.98,.92])+np.array([14,2,10])).clip(0, 255).astype('uint8'))}
    for nome, (x, y, r) in LUGARES.items():
        alcance = (r-np.hypot(xx*2.5-x, yy*2.5-y))/24
        saida[f'luz-{nome}'] = Image.fromarray(np.dstack([clara, np.where(alcance > limiar, 255, 0).astype('uint8')]))
    return saida
