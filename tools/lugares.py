"""Os seis lugares do modo Passeio pela vila, no mesmo desenho das criaturas (ver
pixel.py). As casas vêm do mapa da Jornada, ampliadas. A tela tem 600x300 e vira
240x120. A mesa mostra uma faixa do meio, com as cartas por cima dos lados."""
from PIL import Image
import mapa, pixel
from pixel import P, L, F, E, R
from criaturas import chama, janela, lua, nuvem, pinheiro, tronco, copa

LARGURA, ALTURA, BAIXO = 240, 120, 340

def amplia(partes, de, k, para=(300, 160)):
    """Leva o ponto de para o ponto para, k vezes maior."""
    v = lambda pts: [((x-de[0])*k+para[0], (y-de[1])*k+para[1]) for x, y in pts]
    return [{**o, 'pts': v(o['pts']), **({'r': o['r']*k} if 'r' in o else {}), **({'w': o['w']*k**.4} if 'w' in o else {})} for o in partes]

def junta(*itens): return [q for item in itens for q in (item if isinstance(item, list) else [item])]
def morro(pontos, cor, tom=.5): return P([(-60,BAIXO), *pontos, (660,BAIXO)], cor, tom, 16, fundo=1)

def ponte():
    p = [nuvem(70,44,1.1,'nuvem',fundo=1), nuvem(330,34,1.3,'nuvem',fundo=1), nuvem(540,60,1,'nuvem',fundo=1)]
    p += [morro([(-60,130),(80,96),(230,124),(380,92),(520,120),(660,98)], '#5c9c84'), morro([(-60,176),(90,150),(250,172),(420,146),(660,172)], '#54a05c')]
    p += [P(R(-60,206,660,BAIXO), '#2c6c9c', .56, 4, reto=1, fundo=1)]+[L([(x,y),(x+w,y)], 3, '#2c6c9c', 5) for x, y, w in ((40,226,40),(130,262,50),(286,232,36),(330,272,46),(470,228,40),(520,266,44),(210,284,40))]
    p += amplia([o for o in mapa.ponte() if o['cor'] != '#2c6c9c'], (156,312), 1.9, (300,196))
    return 'dia', p+[mapa.arvore(40,200,46), mapa.arvore(560,202,48), mapa.moita(112,206,22), mapa.moita(500,208,20)]

def mata():
    p = [tronco(x, w, c) for x, w, c in ((60,30,'#24443c'),(170,24,'#24443c'),(430,26,'#24443c'),(546,32,'#24443c'),(8,44,'#2c4e48'),(596,46,'#2c4e48'))]
    p += [copa(x, y, r) for x, y, r in ((40,14,64),(170,0,56),(300,-14,56),(430,2,58),(560,14,64))]
    p += [morro([(-60,220),(120,206),(300,214),(480,204),(660,220)], '#4c9458')]
    # Da clareira ficam a casa do Cogumelo e o cogumelo pequeno, sem as árvores do mapa.
    p += amplia(mapa.mata()[20:-8], (82,176), 2.1, (300,152))
    p += [mapa.moita(150,222,24), mapa.moita(470,224,26), mapa.pedra(410,232,13)]
    return 'mata', p+[F(E(x,y,2.6), 'ouro', 5, brilho=1) for x, y in ((120,110),(200,150),(420,104),(500,160),(230,70),(384,60))]

def moinho():
    p = [nuvem(90,70,1.3,'#d89880',fundo=1), nuvem(480,50,1.5,'#d89880',fundo=1), nuvem(560,110,1,'#d89880',fundo=1)]
    p += [morro([(-60,190),(100,160),(260,186),(430,158),(660,190)], '#8c5c78'), morro([(-60,232),(140,216),(300,200),(460,216),(660,234)], '#b08048')]
    return 'tarde', p+amplia(mapa.moinho(), (216,122), 1.9, (300,140))+[mapa.moita(170,232,18,'#c89848'), mapa.moita(440,234,22,'#c89848')]

def sotao():
    c = '#5c3c54'; p = [P(R(-60,-60,660,BAIXO), c, .4, 2, reto=1, fundo=1, sem=1)]
    p += [L([(-60,y),(660,y)], 2.4, c, 0, reto=1) for y in range(24, 230, 24)]
    p += [P(E(300,104,48), 'madeira', .7, 10), F(E(300,104,38), '#38486c', 3, brilho=1), *lua(312,96,20), L([(300,66),(300,142)], 5, 'madeira', 2, reto=1), L([(262,104),(338,104)], 5, 'madeira', 2, reto=1)]
    p += [P(q, 'madeira', .6, 7, reto=1) for q in ([(-60,150),(220,-30),(250,-30),(-60,176)],[(660,150),(380,-30),(350,-30),(660,176)])]
    p += [P(R(-60,222,660,BAIXO), 'madeira', .56, 4, reto=1)]+[L([(x,224),(x+(x-300)*.5,BAIXO)], 2.4, 'madeira', 1, reto=1) for x in range(20, 600, 56)]
    caixa = lambda x, y, w, h, cor: [P(R(x,y-h,x+w,y), cor, .62, 6, reto=1), L([(x+w/2,y-h),(x+w/2,y-h*.6)], 6, 'papel', 4, reto=1), P(R(x-3,y-h-4,x+w+3,y-h+6), cor, .76, 4, reto=1)]
    p += caixa(130,234,62,48,'#a87848')+caixa(142,184,40,30,'#8468a0')+caixa(404,236,70,42,'#a87848')+caixa(208,238,40,28,'#4c7ca0')
    p += [P([(378,234),(380,196),(396,186),(396,234)], '#c83c3c', .66, 5, reto=1)]
    return 'sombra', p+[L(q, 1.8, 'neve', 3) for q in ([(420,40),(470,70),(474,20)],[(446,56),(462,44),(473,46)],[(434,48),(454,30),(474,34)])]

def padaria():
    p = [morro([(-60,150),(60,70),(150,120),(270,50),(380,116),(500,58),(660,150)], '#6c9cc4', .6), morro([(-60,190),(140,168),(320,186),(480,166),(660,190)], 'neve', .5)]
    p += [pinheiro(x, y, h) for x, y, h in ((60,212,96),(112,220,76),(500,214,86),(556,222,104))]
    p += [morro([(-60,232),(160,218),(320,226),(480,216),(660,232)], 'neve', .72)]
    p += amplia(mapa.padaria(), (460,248), 1.45, (296,136))
    return 'gelo', p+[F(E(x,y,3), 'neve', 5) for x, y in ((40,40),(120,90),(170,30),(210,110),(400,30),(440,96),(520,50),(570,120),(90,150),(480,140),(330,14))]

def chamine():
    c = '#a85444'; p = [*lua(486,56,28), *mapa.arvore(40,300,60,'#3c3454'), *mapa.arvore(566,304,64,'#3c3454')]
    p += [P([(-60,BAIXO),(-60,262),(140,216),(460,216),(660,262),(660,BAIXO)], '#4c5c8c', .56, 12, reto=1), *mapa.telhas(120,490,232,300,'#4c5c8c')]
    p += [P(R(238,120,362,262), c, .62, 18, reto=1)]+[L([(238,y),(362,y)], 2.6, c, 1, reto=1) for y in range(142,262,20)]
    p += [L([(x,y),(x,y+20)], 2.6, c, 1, reto=1) for k, y in enumerate(range(142,250,20)) for x in ((262,302,342) if k % 2 else (282,322))]
    p += chama(272,92,1.2)+chama(328,94,1.15)+chama(300,80,1.7)+[P(R(224,104,376,130), 'pedra', .72, 8, reto=1)]
    p += [P([(206,226),(232,210),(270,216),(330,212),(372,208),(398,226)], 'neve', .74, 9)]
    return 'forja', p+[F(E(x,y,2.6), 'brasa', 4, brilho=1) for x, y in ((250,40),(340,30),(306,14),(372,64),(226,72),(276,22))]

def nota(x, y, k, cor='ouro', dupla=False):
    """Nota musical com a cabeça em (x, y)."""
    p = [F(E(x,y,8*k,6*k,-18), cor, 5, brilho=1), L([(x+7*k,y-2*k),(x+7*k,y-32*k)], 3.4*k, cor, 5, reto=1)]
    if dupla: return p+[F(E(x+26*k,y-5*k,8*k,6*k,-18), cor, 5, brilho=1), L([(x+33*k,y-7*k),(x+33*k,y-37*k)], 3.4*k, cor, 5, reto=1), L([(x+7*k,y-31*k),(x+33*k,y-36*k)], 7*k, cor, 5, reto=1)]
    return p+[L([(x+7*k,y-32*k),(x+17*k,y-24*k),(x+15*k,y-14*k)], 4*k, cor, 5)]

def coreto():
    """O coreto da praça, onde a banda toca no capítulo 3 da Jornada e na Serenata."""
    p = [morro([(-60,150),(80,104),(200,136),(330,96),(470,132),(660,100)], '#8c4c7c', .5)]
    p += [pinheiro(x, y, h, '#4c4470') for x, y, h in ((40,206,80),(96,212,62),(510,210,66),(566,206,88))]
    p += [morro([(-60,222),(140,210),(300,216),(460,210),(660,222)], '#6c5c8c', .6)]
    p += [P(R(188,206,412,240), 'pedra', .66, 6, reto=1), P(R(174,232,426,254), 'pedra', .56, 6, reto=1), P(R(180,200,420,212), 'papel', .74, 5, reto=1)]
    p += [P(R(x-5,108,x+5,204), 'papel', .74, 4, reto=1) for x in (200,262,338,400)]
    p += [L([(200,178),(262,178)], 5, 'papel', 3, reto=1), L([(338,178),(400,178)], 5, 'papel', 3, reto=1)]
    p += [L([(x,180),(x,200)], 3, 'papel', 3, reto=1) for x in (215,231,247,353,369,385)]
    p += [P([(166,112),(236,62),(300,40),(364,62),(434,112)], '#c8485c', .68, 24, reto=1), *(L([(300,44),(x,110)], 3, '#c8485c', 1, reto=1) for x in (216,268,332,384))]
    p += [P(E(x,113,17,9), 'papel' if k % 2 else '#c8485c', .76, 7) for k, x in enumerate(range(180,430,30))]
    p += [L([(300,42),(300,18)], 4, 'ouro', 4, reto=1), P(E(300,18,7), 'ouro', .8, 6)]
    # o banquinho e o tambor que esperam a banda
    p += [P(R(282,172,318,202), '#c83c3c', .66, 10, reto=1), P(E(300,172,18,6), 'papel', .84, 5), L([(282,180),(291,196),(300,180),(309,196),(318,180)], 2.6, 'ouro', 4, reto=1)]
    p += [L([(124,250),(124,150)], 5, 'tinta', 2, reto=1), F(E(124,144,10), 'brasa', 4, brilho=1), L([(476,250),(476,150)], 5, 'tinta', 2, reto=1), F(E(476,144,10), 'brasa', 4, brilho=1)]
    return 'tarde', p+nota(66,96,1.1,dupla=True)+nota(500,84,1.2)+nota(146,60,.8,'#f0a0c0')+nota(438,46,.8,'#a0e0e0',True)

LUGARES = {'ponte': ponte, 'mata': mata, 'moinho': moinho, 'sotao': sotao, 'padaria': padaria, 'chamine': chamine, 'coreto': coreto}

def renderiza(cenas, estrelas):
    """Devolve {nome: imagem} no tamanho dos cenários. estrelas: quantas, por nome."""
    antes = pixel.LARG, pixel.ALT; pixel.LARG, pixel.ALT = LARGURA, ALTURA
    try:
        saida = {}
        for nome, cena in cenas.items():
            ceu, partes = cena()
            saida[nome] = Image.fromarray(pixel.desenha(dict(ceu=ceu, estrelas=estrelas.get(nome, 0), partes=junta(*partes)))[0])
        return saida
    finally: pixel.LARG, pixel.ALT = antes

def desenha(): return renderiza(LUGARES, estrelas={'chamine': 24})
