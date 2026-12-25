"""Os selos das conquistas: um lacre de cera com fita e um símbolo, no mesmo
desenho das criaturas (ver pixel.py). A tela tem 120x120 e vira 48x48. A cor da
cera é a do capítulo. O nome de cada selo é o id da conquista em js/Achievements.js."""
import math
import numpy as np
from PIL import Image
import pixel
from pixel import P, L, F, E, R
from criaturas import chama

LADO = 48
CERAS = {'duelos': '#c43c34', 'modos': '#23868a', 'jornada': '#7450a8', 'colecao': '#3f8a46', 'baralho': '#3868b4', 'pista': '#d88a28'}
CX, CY = 60, 52

def lacre(cor):
    borda = [(CX+r*math.cos(a), CY+r*math.sin(a)) for k in range(48) for a in [k*math.pi/24] for r in [46+2.6*math.cos(8*a)]]
    fita = [P([(x,70), (x+24,70), (x+24+d,116), (x+12+d,107), (x+d,116)], 'ouro', .5, 6, reto=1) for x, d in ((28,-8), (68,8))]
    return [*fita, P(borda, cor, .62, 11), F(E(CX,CY,35.5), cor, 0), F(E(CX+1,CY+1,33.5), cor, 1)]

# ---- Símbolos ----
def fosforo():
    return [*chama(68,38,.95), P([(42,80),(62,46),(69,50),(49,84)], 'haste', .95, 5, reto=1), P(E(66,46,5.5,6.5,30), '#d84870', .8, 6)]

def lampiao():
    return [L([(48,30),(52,20),(68,20),(72,30)], 3.4, 'ouro', 3), F(R(45,36,75,72), 'brasa', 1, reto=1), *chama(60,58,1),
            P(R(42,36,48,74), 'metal', .7, 3, reto=1), P(R(72,36,78,74), 'metal', .7, 3, reto=1),
            P([(38,38),(48,27),(72,27),(82,38)], 'metal', .7, 6, reto=1), P(R(38,72,82,80), 'metal', .7, 4, reto=1)]

def janela_sozinha():
    return [F(E(81,34,6), 'ouro', 4), F(E(84,32,5), CERAS['duelos'], 1), P(R(40,50,80,80), 'papel', .62, 7, reto=1), P(R(68,28,75,44), 'pedra', .6, 3, reto=1),
            P([(33,53),(60,26),(87,53)], '#4c7ca0', .66, 9, reto=1), F(R(51,56,69,73), 'madeira', 0, reto=1), F(R(53,58,67,71), 'brasa', 4, reto=1, brilho=1),
            L([(60,58),(60,71)], 2.5, 'madeira', 1, reto=1), L([(53,64.5),(67,64.5)], 2.5, 'madeira', 1, reto=1)]

def saco():
    return [*chama(60,33,1.05), P([(48,44),(34,62),(38,80),(60,84),(82,80),(86,62),(72,44)], '#d8a468', .66, 20), P([(45,40),(60,44),(75,40),(72,50),(48,50)], '#d8a468', .8, 5),
            L([(47,48),(60,51),(73,48)], 3.6, 'ouro', 3), F([(52,60),(66,58),(69,70),(56,73)], '#4c7ca0', 3, reto=1), L([(52,60),(66,58),(69,70),(56,73),(52,60)], 2.4, 'papel', 5, reto=1)]

def panqueca():
    return [P([(38,38),(50,27),(70,27),(82,37),(72,44),(48,45)], '#dca050', .72, 8), P([(54,29),(65,27),(67,35),(58,36)], 'ouro', .9, 3),
            L([(43,55),(40,49)], 2.6, 'papel', 4), L([(60,55),(60,49)], 2.6, 'papel', 4), L([(77,55),(80,49)], 2.6, 'papel', 4),
            L([(78,69),(95,77)], 7, 'madeira', 3), P([(30,60),(84,60),(78,76),(70,80),(44,80),(36,76)], 'metal', .52, 9), P(E(57,61,28,5), 'metal', .35, 4)]

def osso():
    c = 'osso'; p = [P(E(x,y,9), c, .72, 9) for x, y in ((38,64),(48,74),(72,30),(82,40))]
    return [*p, P([(43,61),(70,34),(78,42),(51,69)], c, .74, 8, reto=1), *(P(E(x,y,6.5), c, .8, 9, sem=1) for x, y in ((41,63),(48,71),(73,33),(80,40))),
            L([(57,45),(61,51),(58,55),(64,60)], 2.5, c, 0, reto=1)]

def catavento():
    p = [L([(60,50),(60,86)], 4.5, 'madeira', 4)]
    for k in range(4):
        a = k*math.pi/2+.25; q = lambda d, o: (60+d*math.cos(a+o), 47+d*math.sin(a+o)); cor = '#e85848' if k % 2 else '#f4d088'
        p += [F([(60,47), q(31,0), q(25,.78)], cor, 1, reto=1), P([(60,47), q(21,-.3), q(31,0), q(19,.42)], cor, .85, 9, reto=1)]
    return p+[P(E(60,48,5), 'ouro', .85, 5)]

def lembranca():
    c = '#c86c94'
    return [P(R(36,48,84,80), c, .6, 7, reto=1), P(R(32,40,88,52), c, .74, 5, reto=1), F(R(56,41,64,79), 'ouro', 4, reto=1), L([(56,41),(56,79)], 2.4, 'ouro', 1, reto=1),
            P([(59,40),(42,38),(40,25),(52,26)], 'ouro', .72, 6), P([(61,40),(78,38),(80,25),(68,26)], 'ouro', .72, 6), P(E(60,38,5), 'ouro', .85, 4),
            F([(74,72),(67,65),(68,60),(72,60),(74,63),(76,60),(80,60),(81,65)], 'papel', 5)]

def patas():
    def pata(x, y, k, cor): return [P([(x-11*k,y+8*k),(x-8*k,y-1*k),(x,y-5*k),(x+8*k,y-1*k),(x+11*k,y+8*k),(x+5*k,y+12*k),(x-5*k,y+12*k)], cor, .74, 8*k)]+[P(E(x+a*k,y+b*k,4.4*k,5.6*k), cor, .8, 5*k) for a, b in ((-14,-6),(-5.5,-14),(5.5,-14),(14,-6))]
    return [*pata(47,43,.92,'#f0b070'), *pata(73,67,.92,'#a8d0dc')]

def trevo():
    p = [L([(60,54),(64,72),(74,84)], 4.6, '#3f8a46', 4)]
    for k, cor in enumerate(('#e06048', '#6cc0e0', '#e8b83c', '#80c858')):
        a = k*math.pi/2+math.pi/4; q = lambda d, o: (60+d*math.cos(a+o), 48+d*math.sin(a+o))
        p.append(P([(60,48), q(18,-.72), q(28,-.42), q(24,0), q(28,.42), q(18,.72)], cor, .72, 10))
    return p

def bota():
    c = '#a8683c'
    return [P([(44,24),(66,24),(67,52),(82,58),(89,68),(88,75),(44,75),(46,52)], c, .66, 13), P(R(41,22,69,31), c, .8, 4, reto=1),
            P([(42,74),(89,74),(89,80),(70,80),(68,77),(58,77),(57,81),(42,81)], 'pedra', .5, 3, reto=1), F([(57,77),(68,77),(66,83),(60,82)], 'pele', 4),
            *(L([(58,y),(67,y+2)], 2.5, 'papel', 4) for y in (38,45,52))]

def fogueira():
    return [*chama(60,53,1.35), *chama(47,62,.7), *chama(74,62,.7), L([(38,80),(82,68)], 8, 'madeira', 3), L([(38,68),(82,80)], 8, 'madeira', 4),
            F(E(82,80,3.6), 'madeira', 5), F(E(38,80,3.6), 'madeira', 5)]

def arroz():
    graos = [P(E(x,y,r,r*.85), 'neve', .72, r) for x, y, r in ((46,48,10),(74,48,10),(53,40,11),(67,40,11),(60,34,10),(60,47,12))]
    return [L([(68,34),(76,16)], 3, 'madeira', 4), F([(76,16),(92,21),(75,27)], '#d84840', 3, reto=1), *graos,
            P([(33,53),(87,53),(80,72),(70,80),(50,80),(40,72)], '#3c78b4', .66, 16), L([(38,62),(47,67),(56,62),(64,67),(73,62),(82,66)], 3, 'papel', 5)]

def seta():
    return [P(R(56,18,64,84), 'madeira', .6, 4, reto=1), P([(34,28),(76,28),(88,38),(76,48),(34,48)], 'ouro', .72, 6, reto=1), P([(86,54),(46,54),(36,63),(46,72),(86,72)], '#58b8c0', .72, 6, reto=1),
            L([(42,38),(72,38)], 3, 'ouro', 0), L([(50,63),(78,63)], 3, '#58b8c0', 0), P(E(60,18,5), 'ouro', .85, 4)]

def bandeira():
    return [L([(38,18),(46,86)], 4.6, 'madeira', 4), P([(39,22),(60,28),(84,20),(80,38),(88,54),(64,60),(43,54)], '#e85848', .68, 12), P(E(38,17,5), 'ouro', .85, 4),
            F([(62+(13 if k % 2 == 0 else 5.4)*math.sin(k*math.pi/5), 41-(13 if k % 2 == 0 else 5.4)*math.cos(k*math.pi/5)) for k in range(10)], 'ouro', 5, reto=1), *(F(E(x,y,2.6), cor, 4) for x, y, cor in ((60,74,'#58b8c0'),(74,70,'ouro'),(82,78,'#6cc85c'),(68,82,'#e070a8')))]

def bis():
    """Duas notas ligadas, com brilhos em volta."""
    p = [L([(47,68),(47,32)], 5, 'ouro', 4, reto=1), L([(78,62),(78,26)], 5, 'ouro', 4, reto=1), P([(44,30),(81,22),(81,34),(44,42)], 'ouro', .78, 5, reto=1)]
    p += [P(E(39,70,11,8.5,-18), 'ouro', .78, 8), P(E(70,64,11,8.5,-18), 'ouro', .78, 8)]
    return p+[F([(x,y-r),(x+r*.3,y-r*.3),(x+r,y),(x+r*.3,y+r*.3),(x,y+r),(x-r*.3,y+r*.3),(x-r,y),(x-r*.3,y-r*.3)], 'papel', 5, reto=1) for x, y, r in ((30,38,7),(91,48,6),(56,83,6))]

def violao():
    p = [L([(66,54),(88,24)], 8, 'madeira', 2, reto=1), P([(83,21),(90,14),(98,20),(92,29)], 'madeira', .56, 4, reto=1)]
    p += [P(E(47,71,19,17,-50), '#e09040', .68, 13), P(E(62,54,14,13,-50), '#e09040', .74, 11), P(E(54,63,13,13), '#e09040', .74, 12, sem=1)]
    return p+[F(E(57,59,6.5), 'tinta', 0), L([(38,69),(49,80)], 4.4, 'madeira', 1, reto=1), L([(43,75),(89,22)], 2.4, 'papel', 5, reto=1)]

def livro():
    return [P([(30,36),(90,36),(92,78),(62,82),(58,82),(28,78)], '#8c3b2e', .6, 5, reto=1), P([(33,34),(48,31),(60,37),(60,78),(48,73),(33,75)], 'papel', .72, 7), P([(87,34),(72,31),(60,37),(60,78),(72,73),(87,75)], 'papel', .76, 7),
            *(L([(38,y),(54,y+2)], 2.4, 'papel', 1) for y in (43,50,57,64)), F([(79,28),(86,28),(86,52),(82.5,48),(79,52)], '#d84840', 3, reto=1), *(L([(66,y+2),(76,y)], 2.4, 'papel', 1) for y in (43,50)), L([(66,61),(82,58)], 2.4, 'papel', 1)]

def retrato():
    def cara(x, y, r, cor): return [P(E(x,y,r), cor, .74, r), F(E(x-r*.4,y-1,2,3.4), 'tinta', 0), F(E(x+r*.4,y-1,2,3.4), 'tinta', 0)]
    return [L([(48,32),(60,20),(72,32)], 2.6, 'papel', 4, reto=1), P(R(30,30,90,80), 'ouro', .62, 6, reto=1), F(R(37,37,83,73), '#7ab0b8', 4, reto=1),
            *cara(49,61,11,'#e87050'), *cara(71,59,12,'#98d868'), F(R(37,72,83,75), 'ouro', 1, reto=1)]

def ponto():
    return [P(E(47,78,13,5), 'tinta', .6, 4), P([(38,78),(40,66),(54,66),(56,78)], '#4c5ca0', .7, 7), P(R(41,60,53,67), '#4c5ca0', .8, 3, reto=1),
            P([(46,66),(56,44),(72,26),(90,20),(86,38),(72,54),(56,62)], 'neve', .74, 12), L([(46,68),(62,46),(84,26)], 2.6, 'neve', 1), L([(70,53),(64,49)], 2.4, 'neve', 0), L([(78,46),(72,41)], 2.4, 'neve', 0), F(E(78,76,5.5), 'tinta', 0), F(E(76.5,74.5,1.6), 'neve', 4)]

def pote():
    return [P([(38,42),(82,42),(86,54),(84,78),(76,84),(44,84),(36,78),(34,54)], '#c04468', .68, 13), P(R(40,30,80,42), 'ouro', .74, 5, reto=1), *(L([(x,33),(x,40)], 2.4, 'ouro', 1) for x in (48,56,64,72)),
            P(R(43,54,77,74), 'papel', .84, 3, reto=1), F([(60,71),(50,62),(51,57),(56,57),(60,61),(64,57),(69,57),(70,62)], '#d84840', 3), L([(41,48),(40,60)], 2.8, 'neve', 5)]

def panela():
    return [L([(48,28),(45,22),(49,16)], 3, 'neve', 4), L([(70,28),(67,22),(71,16)], 3, 'neve', 4), P(E(33,60,7,5), 'metal', .6, 4), P(E(87,60,7,5), 'metal', .6, 4),
            P([(36,48),(84,48),(83,74),(76,82),(44,82),(37,74)], 'metal', .66, 14), P([(34,48),(40,38),(60,33),(80,38),(86,48)], 'metal', .8, 9), P(E(60,32,5,4), '#d84840', .8, 4),
            F(E(51,63,2.6,4), 'tinta', 0), F(E(69,63,2.6,4), 'tinta', 0), L([(54,72),(60,75),(66,72)], 2.6, 'tinta', 0)]

def lupa():
    return [P([(72,60),(79,53),(97,72),(89,80)], 'madeira', .72, 6, reto=1), P(E(56,43,24), 'metal', .7, 6), F(E(56,43,17.5), '#a8dce8', 3),
            L([(48,38),(50,33),(56,31),(62,33),(64,38),(61,43),(56,46),(56,49)], 5, 'tinta', 0), F(E(56,55,3), 'tinta', 0)]

SELOS = {
    'primeiro-fosforo': ('duelos', fosforo), 'nem-um-sopro': ('duelos', lampiao), 'so-a-minha-janela': ('duelos', janela_sozinha),
    'mao-leve': ('duelos', saco), 'virada-de-panqueca': ('duelos', panqueca), 'osso-duro': ('duelos', osso),
    'vento-nas-costas': ('modos', catavento), 'heranca-de-familia': ('modos', lembranca), 'muitas-patas': ('modos', patas), 'trevo-de-quatro-modos': ('modos', trevo),
    'meia-sola': ('jornada', bota), 'lugar-na-fogueira': ('jornada', fogueira), 'arroz-de-festa': ('jornada', arroz),
    'bom-de-rumo': ('jornada', seta), 'abre-alas': ('jornada', bandeira), 'bis': ('jornada', bis), 'canja': ('jornada', violao),
    'traca-letrada': ('colecao', livro), 'retrato-de-familia': ('colecao', retrato), 'ponto-final': ('colecao', ponto),
    'feito-em-casa': ('baralho', pote), 'panelinha': ('baralho', panela),
}

def desenha():
    """Devolve {id: imagem}, com o fundo transparente."""
    return carimba(SELOS)

def pista():
    """O selo da pista da semana, que vai na página da criatura e não é uma conquista."""
    return carimba({'selo': ('pista', lupa)})['selo']

def carimba(selos):
    antes = pixel.LARG, pixel.ALT; pixel.LARG = pixel.ALT = LADO; saida = {}
    try:
        for nome, (capitulo, simbolo) in selos.items():
            arte, corpo = pixel.desenha(dict(ceu='noite', partes=lacre(CERAS[capitulo])+simbolo()))
            saida[nome] = Image.fromarray(np.dstack([arte, np.where(corpo, 255, 0).astype('uint8')]))
    finally: pixel.LARG, pixel.ALT = antes
    return saida
