"""O movimento das criaturas: muda as formas de criaturas.py quadro a quadro e grava
APNGs de 128x96, que se repetem sem emenda. O instante t vai de 0 a 1 em cada volta.
Olhos, chamas, chuva, estrelas e nuvens se mexem sozinhos (ver marca em pixel.py). O
resto está em GESTOS: cada linha escolhe as partes que cabem inteiras em uma caixa."""
import math, struct, zlib
import numpy as np
import pixel
from pixel import E, F, L, R, S

QUADROS, DURACAO = 20, 130          # quadros por volta e milésimos de segundo de cada um
PIXEL = 2.5                         # um pixel da arte, em unidades da tela
TUDO = (-400, -400, 800, 800)

# ---- Ritmos: devolvem o quanto do movimento vale em t ----
def onda(voltas=1, fase=0): return lambda t: math.sin(2*math.pi*(voltas*t+fase))
def tremor(a=0, b=1): return lambda t: (1 if round(t*QUADROS) % 2 else -1)*(a <= t < b)
def pulso(a, b): return lambda t: math.sin(math.pi*(t-a)/(b-a)) if a < t < b else 0
def ida(a, b, c, d): return lambda t: 0 if t <= a or t >= d else (t-a)/(b-a) if t < b else 1 if t < c else (d-t)/(d-c)
def volta(voltas=1): return lambda t: voltas*t
def soma(*ritmos): return lambda t: sum(r(t) for r in ritmos)
def vezes(k, ritmo): return lambda t: k*ritmo(t)
def martelada(t):
    u = t*2 % 1
    return u/.6 if u < .6 else 1-(u-.6)/.1*1.5 if u < .7 else -.5+(u-.7)/.3*.5

# ---- Movimentos: (escolha das partes, função de t e do ponto) ----
def _regra(caixa, mexe, cor=None, menos=(), exceto=None, tudo=0, w=None):
    """tudo inclui os objetos que não são da criatura e o fundo; exceto é uma caixa que fica de fora."""
    cores, sem = ((c,) if isinstance(c, str) else c for c in (cor, menos)); x0, y0, x1, y1 = caixa or TUDO
    dentro = lambda pts, a, b, c, d: all(a <= x <= c and b <= y <= d for x, y in pts)
    def serve(o):
        if not tudo and (o.get('fundo') or o.get('fora') or o.get('vivo') in ('lua', 'janela', 'nuvem', 'chuva', 'nota', 'raio')): return False
        if cores and o['cor'] not in cores or o['cor'] in sem or w and o.get('w') not in w: return False
        return dentro(o['pts'], x0, y0, x1, y1) and not (exceto and dentro(o['pts'], *exceto))
    return serve, mexe
inteiro = lambda v: round(v/PIXEL)*PIXEL    # sem isto, o contorno treme ao andar menos de um pixel
def move(caixa, dx=None, dy=None, k=PIXEL, **o):
    """Anda pixels inteiros; k é o tamanho do passo."""
    return _regra(caixa, lambda t: (lambda a, b: lambda x, y: (x+a, y+b))(inteiro(k*dx(t)) if dx else 0, inteiro(k*dy(t)) if dy else 0), **o)
def gira(caixa, eixo, graus, ritmo, comp=0, **o):
    """Gira em volta do eixo. Com comp, dobra: a ponta, a essa distância do eixo, gira mais que a base."""
    def mexe(t):
        g = math.radians(graus*ritmo(t))
        def ponto(x, y):
            dx, dy = x-eixo[0], y-eixo[1]; a = g*(min(1.2, math.hypot(dx, dy)/comp) if comp else 1); c, s = math.cos(a), math.sin(a)
            return eixo[0]+dx*c-dy*s, eixo[1]+dx*s+dy*c
        return ponto
    return _regra(caixa, mexe, **o)
def estica(caixa, eixo, sx, sy, ritmo, **o):
    """sx e sy são o quanto a forma cresce (ou encolhe, se negativos) com o ritmo em 1."""
    return _regra(caixa, lambda t: (lambda r: lambda x, y: (eixo[0]+(x-eixo[0])*(1+sx*r), eixo[1]+(y-eixo[1])*(1+sy*r)))(ritmo(t)), **o)
def ondula(caixa, amp, lam, voltas=1, eixo='x', preso=None, comp=80, **o):
    """Onda que corre pela forma, para panos, caudas, cabelos e água. Perto de preso ela fica parada."""
    def mexe(t):
        def ponto(x, y):
            k = min(1, math.hypot(x-preso[0], y-preso[1])/comp) if preso else 1
            d = k*amp*math.sin(2*math.pi*(voltas*t-(y if eixo == 'x' else x)/lam))
            return (x+d, y) if eixo == 'x' else (x, y+d)
        return ponto
    return _regra(caixa, mexe, **o)
def some(caixa, quando, **o): return _regra(caixa, lambda t: (lambda x, y: None) if quando(t) else (lambda x, y: (x, y)), **o)
def asas(caixa, eixo, graus, ritmo, **o):
    """O mesmo giro dos dois lados, espelhado."""
    (a, b, c, d), (x, y) = caixa, eixo
    return [gira(caixa, eixo, graus, ritmo, **o), gira((320-c, b, 320-a, d), (320-x, y), -graus, ritmo, **o)]
def pinga(caixa, queda, voltas=1, **o):
    """Gotas que caem, somem e voltam ao lugar."""
    return _regra(caixa, lambda t: (lambda u: (lambda x, y: None) if u > .8 else (lambda x, y: (x, y+inteiro(queda*u))))(voltas*t % 1), **o)
def cabeca(*caixa, fase=0, **o): return move(caixa, dy=lambda t: -(math.sin(2*math.pi*(2*t+fase)) > 0), **o)

# ---- O que se mexe em todas ----
def particula(o):
    xs, ys = zip(*o['pts'])
    return o['k'] == 'F' and len(o['pts']) == 28 and max(xs)-min(xs) <= 6.4 and o['cor'] in ('neve', 'brasa') and not o.get('vivo') and o['i'] >= 4
def sozinha(o, n, t):
    """Movimento das partes marcadas: neve e fagulhas, chamas, chuva, notas e luzes."""
    v = o.get('vivo'); p = o['pts']; x0, y0 = p[0]
    if particula(o):
        u = (t+n*.31) % 1
        if u > .86: return None
        d = inteiro((24 if o['cor'] == 'neve' else -24)*u); l = inteiro(3*math.sin(6.3*u+n)); return {**o, 'pts': [(x+l, y+d) for x, y in p]}
    if v == 'chama':
        base = max(y for _, y in p); alt = base-min(y for _, y in p); f = round(base*.7) % 7/7
        def lingua(x, y):
            q = ((base-y)/alt)**1.5
            return x+q*alt*.13*math.sin(2*math.pi*(3*t+f)), y-q*alt*.16*math.sin(2*math.pi*(5*t+f*2))
        return {**o, 'pts': [lingua(x, y) for x, y in p]}
    if v == 'chuva':
        d = (y0+20+t*4*260) % 260-20-y0; return {**o, 'pts': [(x-d*.35, y+d) for x, y in p]}
    if v == 'nuvem' and o.get('fundo'):
        d = PIXEL*round(math.sin(2*math.pi*t)); return {**o, 'pts': [(x+d, y) for x, y in p]}
    if v == 'raio':
        u = (t+x0*.013) % 1; return o if u < .12 or .2 < u < .5 else {**o, 'i': 3, 'brilho': 0}
    if v == 'nota':
        d = inteiro(4*math.sin(2*math.pi*(2*t+(p[0][0]//40)*.3))); return {**o, 'pts': [(x, y+d) for x, y in p]}
    if v == 'luz': return o if (int(t*4)+n//2) % 2 else {**o, 'i': 2, 'brilho': 0}
    return o

def fecha_olhos(partes, extras):
    """Tira os olhos e deixa a linha da pálpebra. extras: olhos sem marca, como (x, y, rx, ry, cor);
    a cor cobre o que há atrás do olho, e None deixa aparecer a pele."""
    saida, cilios = [], []
    def fecha(x, y, rx, ry): cilios.append(L([(x-rx,y+ry*.05), (x,y+ry*.5), (x+rx,y+ry*.05)], 3.6))
    for o in partes:
        xs, ys = zip(*o['pts'])
        if o.get('vivo') == 'olho': fecha((min(xs)+max(xs))/2, (min(ys)+max(ys))/2, (max(xs)-min(xs))/2, (max(ys)-min(ys))/2)
        dentro = any(min(xs) >= x-rx-f and max(xs) <= x+rx+f and min(ys) >= y-ry-f and max(ys) <= y+ry+f for x, y, rx, ry, cor in extras for f in [1 if cor else 6])   # a folga alcança o olho que já andou
        if o.get('vivo') not in ('orbita', 'olho', 'pupila') and not dentro: saida.append(o)
    for x, y, rx, ry, cor in extras:
        if cor: saida.append(F(E(x,y,rx,ry), cor, 3))
        fecha(x, y, rx, ry)
    return saida+cilios

# ---- O que é de cada uma ----
O, Q = onda, pulso
def gotas(x, y, a, b, para=-1, n=5):
    """Um espirro: gotas que se abrem em leque a partir de (x, y), entre os instantes a e b."""
    def partes(t):
        u = (t-a)/(b-a)
        return [] if not 0 <= u <= 1 else [F(E(x+para*(6+(38+k%2*14)*u)*math.cos(q), y+(6+(38+k%2*14)*u)*math.sin(q)+14*u*u, 3.6-u), 'gelo', 5) for k in range(n) for q in [(k-(n-1)/2)*.34]]
    return partes
def fagulhas(x, y, a, b, n=6):
    def partes(t):
        u = (t-a)/(b-a)
        return [] if not 0 <= u <= 1 else [F(E(x+26*u*math.cos(q), y+22*u*math.sin(q), 3.4-1.4*u), 'brasa', 5) for q in (math.pi*(1+(k+.5)/n) for k in range(n))]
    return partes
def fumaca(x, y, n=3):
    """Bolinhas que sobem da chaminé e crescem até sumir."""
    return lambda t: [F(E(x+7*u+3*math.sin(6.3*u), y-26*u, 4+4*u), 'nuvem', 3-(u > .5)) for k in range(n) for u in [(t+k/n) % 1] if u < .85]
def olhar(ritmo, k=PIXEL, dy=None): return ('olhar', ritmo, k, dy)
espia = lambda t: 1 if .1 < t < .4 else -1 if .55 < t < .85 else 0     # olha para um lado e para o outro

GESTOS = {
    # Fogo: o dragão treme de frio, a salamandra malha o ferro, o despertador da fênix toca
    'Dragão Friorento': [move((40,0,238,138), dx=tremor(.5,.95)), gira((200,28,316,178), (214,160), 7, O(2)), gira((180,128,220,176), (198,132), 12, O(2,.2)), ondula((-30,0,64,95), 4, 60, cor='#c8aab4', tudo=1)],
    'Armadura Desabitada': [ondula((124,88,196,160), 3.5, 34, 4, cor='brasa', preso=(160,158), comp=40), move((142,128,182,146), dx=espia, cor='tinta'), gira((136,8,248,66), (150,52), 9, O(2), comp=70), gira((114,174,206,236), (160,176), 6, O(2)), cabeca(98,6,222,172)],
    'Salamandra Esquentada': [gira((10,110,126,228), (112,206), 7, O(1), cor=('tinta','#5c3048','brasa')), gira((138,50,244,172), (152,158), 13, vezes(-1, martelada), cor=('#5c3048','madeira','metal')), cabeca(62,8,194,132, exceto=(138,50,244,172)), cabeca(62,40,194,132, cor=('tinta','ouro','olho','#f0a030')), fagulhas(238,164,.34,.5), fagulhas(238,164,.84,1)],
    'Diabrete Apimentado': [*asas((34,60,112,162), (112,148), 8, O(4), cor=('#e0503c','#a83c50')), gira((34,98,74,216), (54,208), 9, O(5)), cabeca(78,10,242,206), move((90,12,236,104), dy=O(2,.25), cor='olho')],
    'Cão Chamuscado': [ondula((40,10,280,214), 5, 70, 3, cor=('brasa','#f8b840'), preso=(160,175), comp=110), estica((150,164,176,198), (161,166), 0, .22, O(4), cor='#e86c74'), *asas((66,80,120,158), (112,98), 7, O(2)), cabeca(64,78,256,198, exceto=(150,164,176,198))],
    'Fênix Atrasada': [*asas((0,46,122,206), (120,176), 10, O(2), cor=('#c83c3c','brasa')), gira((98,-4,224,80), (160,78), 5, O(3), comp=60, cor=('brasa','ouro')), move((58,154,148,246), dx=tremor(.05,.55), cor=('ouro','metal','papel','tinta','#d83c3c')), cabeca(84,78,222,170), move((206,58,232,92), dy=lambda t: t*2 % 1*4, k=2.5)],
    'Quimera Briguenta': [ondula((60,12,262,224), 5, 70, 3, cor=('#c83c2c','brasa'), preso=(160,160), comp=100), gira((204,70,302,136), (284,132), 7, O(2)), estica((210,114,240,134), (240,116), .4, 0, O(4), cor='#e04860'), gira((-12,10,112,172), (76,134), 6, O(2,.5)), cabeca(98,74,222,186)],
    'Ogro Churrasqueiro': [gira((10,130,80,214), (50,212), 9, O(3)), move((230,26,292,236), dy=O(1), menos='brasa', exceto=(240,200,290,222)), cabeca(78,28,242,184, menos='brasa')],
    'Lhama Inflamável': [ondula((60,10,262,202), 5, 70, 3, cor='brasa', preso=(160,170), comp=110, exceto=(200,78,300,160)), some((200,78,300,160), lambda t: not .45 <= t < .9, cor='brasa'), move((200,78,300,160), dx=lambda t: 28*(t-.45)-6, k=1, cor='brasa'), *asas((104,14,146,80), (130,74), 7, soma(Q(.1,.25), Q(.5,.65))), move((126,104,198,156), dx=lambda t: O(4)(t)*(t < .4), dy=lambda t: O(4,.25)(t)*(t < .4))],
    'Lagosta de Molho': [gira((200,40,318,146), (204,140), 6, O(3)), move((180,134,224,172), dy=O(1), cor=('ouro','tinta','#e87838')), gira((40,10,150,62), (144,58), 5, O(2)), gira((172,18,266,72), (176,58), -5, O(2,.2)), cabeca(96,18,226,146, menos='#d8f0f0'), move((38,50,84,112), dy=lambda t: -14*t, k=1, cor=('#d8f0f0','#a8d8e0')), some((38,50,84,112), lambda t: t > .85, cor=('#d8f0f0','#a8d8e0'))],
    'Raposa Bombeira': [ondula((200,80,318,238), 6, 70, 3, cor='brasa', preso=(236,232), comp=100), gira((26,140,104,216), (96,212), 6, O(2)), pinga((22,118,45,150), 46, 2), cabeca(56,-4,264,180)],
    'Vulcão com Soluço': [move((40,48,280,320), dy=vezes(-4, Q(.35,.5))), move((124,-4,200,48), dy=vezes(-30, Q(.36,.8)), k=1), gira((232,106,286,204), (256,198), 8, O(2)), move((84,-12,240,46), dy=O(1), cor='#a888a0', tudo=1)],
    'Vela Medrosa': [ondula((128,0,192,72), 5, 60, 4, cor='brasa', preso=(160,70), comp=60), move((66,24,254,238), dx=tremor(.35,.85)), ondula((250,-30,330,170), 6, 110, cor='#c86880', tudo=1, preso=(312,-20), comp=120)],
    'Chaleira Escandalosa': [gira((20,-4,300,222), (160,214), 2.5, O(4)), move((108,24,214,96), dy=vezes(-2, lambda t: abs(math.sin(8*math.pi*t)))), move(None, dy=O(1), cor='nuvem', tudo=1), estica((126,146,200,204), (160,152), 0, .08, O(5), cor=('#4c1c34','boca'))],
    'Tartaruga a Vapor': [move((8,16,144,172), dy=O(1), k=4), move((88,16,306,212), dy=lambda t: math.sin(10*math.pi*t) > 0), gira((270,154,292,172), (278,164), 40, O(3)), fumaca(206,12), move((196,-50,290,24), dy=O(1), cor='#b8a4b0', tudo=1)],
    'Camaleão Convencido': [move((60,82,84,112), dx=O(1), dy=O(1,.25), k=4), move((115,75,145,107), dx=O(1,.5), dy=O(1), k=5), gira((214,90,308,212), (212,186), 6, O(1)), gira((8,100,92,194), (84,170), 6, O(2)), move((52,112,158,156), dy=lambda t: -(.5 < t < .7), cor='tinta')],
    'Espiga Pipoqueira': [*(move((x-r-3,y-r-4,x+r+3,y+r+3), dy=vezes(-16, Q(a,a+.45)), k=1, tudo=1) for x, y, r, a in ((62,44,13,0),(252,30,14,.2),(96,8,12,.4),(222,-2,12,.55),(284,72,11,.1),(34,84,10,.5))), move((86,-2,236,82), dy=lambda t: -(math.sin(10*math.pi*t) > 0), cor=('osso','#f0c048')), gira((30,92,62,310), (52,240), 3, O(1)), cabeca(104,84,216,180)],
    # Gelo: o lobisomem tenta uivar, a bruxa espirra, o cavaleiro não se decide
    'Lobisomem Rouco': [gira((78,100,170,164), (170,142), -7, ida(.35,.45,.8,.9), cor=('#7c7894','boca','#e87880')), gira((66,30,242,182), (206,160), 7, ida(.28,.42,.8,.95)), gira((204,176,250,240), (220,186), -7, O(2)), move((40,56,60,108), dx=vezes(-1.5, tremor(.4,.82)), cor='#6c80a8'), some((40,56,60,108), lambda t: not .4 <= t < .85, cor='#6c80a8')],
    'Yeti Mão-na-Massa': [move((60,156,258,208), dy=lambda t: -3*abs(math.sin(2*math.pi*t*2))*(t < .5), cor='#d08840'), *asas((46,180,100,224), (72,210), 8, O(2)), cabeca(104,30,220,162)],
    'Bruxa Resfriada': [gira((40,8,262,176), (170,172), 7, soma(ida(.25,.45,.5,.55), vezes(-1.3, Q(.52,.75)))), move((26,174,90,224), dy=vezes(-3, ida(.3,.45,.7,.9)), cor=('olho','#9cc8b8')), gotas(48,148,.55,.8)],
    'Cavaleiro Indeciso': [move((132,96,200,114), dx=espia, cor=('gelo','tinta')), gira((106,-2,216,178), (160,178), 5, espia), gira((130,-2,190,42), (160,44), 6, O(2), comp=40), move((226,22,304,104), dy=O(1), tudo=1)],
    'Troll Distraído': [*asas((28,100,84,154), (82,132), 9, O(3)), move((138,56,200,96), dy=lambda t: -2.4*abs(math.sin(4*math.pi*t)), cor=('#e84c3c','ouro','tinta')), olhar(O(1), 4), cabeca(66,90,254,222)],
    'Mamute Esquecido': [*asas((26,76,108,172), (104,120), 8, O(1), cor=('#94583c','#d08c78')), gira((156,126,262,240), (162,178), 6, O(1), cor=('tinta','#94583c','#e04848'), exceto=(120,126,186,178)), gira((136,38,188,88), (159,44), 8, O(2)), olhar(O(1), 3)],
    'Kraken Carente': [gira((18,68,102,244), (96,226), 13, O(2), comp=150), move(None, dy=O(1), k=3, tudo=1, menos=('#4c9cc4','gelo','#3478a8','neve')), move((-10,200,70,240), dy=O(1,.3), cor='gelo', tudo=1), ondula((-80,200,400,400), 3, 110, eixo='y', cor='#4c9cc4', tudo=1)],
    'Boneco de Neve Sensível': [move(None, dy=lambda t: 36*(t*2 % 1), k=1, cor='#6cc4e0'), some(None, lambda t: t*2 % 1 > .8, cor='#6cc4e0'), estica((78,150,242,240), (160,236), .03, -.05, O(1), cor='neve'), gira((150,116,214,164), (156,128), 9, O(1), cor='#e88838'), gira((218,108,306,192), (224,188), 5, O(2)), gira((82,4,230,88), (160,70), 3, O(1,.25)), cabeca(92,60,228,177, menos=('metal','#6cc4e0'))],
    'Morsa Dentista': [move((214,34,288,240), dy=O(2), k=4, exceto=(200,188,234,230)), gira((28,168,90,226), (78,206), 9, O(2,.3)), cabeca(76,22,244,222, exceto=(130,160,190,300))],
    'Urso Sem Sono': [olhar(espia, 5), move((110,156,222,232), dy=vezes(-3, ida(.3,.45,.7,.85))), ondula((154,158,186,180), 3, 24, 2, cor='neve'), gira((80,36,128,86), (112,74), 8, soma(Q(.1,.2), Q(.55,.65))), move((92,80,228,130), dx=tremor(.42,.5), menos=('#7c80ac','#50547c'))],
    'Narval Esgrimista': [gira((160,-34,312,80), (178,62), 7, O(2)), gira((34,4,124,68), (116,58), 8, O(1)), gira((230,134,308,218), (244,206), 9, O(3)), move((112,132,208,158), dx=tremor(.5,.7)), cabeca(56,-34,312,180)],
    'Alce Cabideiro': [gira((60,58,104,136), (80,62), 7, O(1)), gira((208,60,240,160), (222,66), 8, O(1,.3)), gira((244,46,312,154), (278,50), 6, O(1,.6)), move((226,-6,280,30), dy=lambda t: -(math.sin(6*math.pi*t) > 0)), *asas((70,72,122,108), (114,92), 9, soma(Q(.1,.2), Q(.55,.65))), move((120,160,200,186), dx=O(2)), olhar(espia, 4)],
    'Foca Equilibrista': [gira((124,-2,210,104), (160,102), 6, O(1)), *asas((26,138,112,198), (104,176), 9, O(2)), gira((210,150,310,218), (224,206), 7, O(2)), olhar(O(1), 4)],
    'Picolé Preocupado': [gira((222,86,298,164), (252,150), 14, O(4)), pinga(None, 30, 2, cor='#8cd8f0'), move((92,36,230,214), dx=tremor(.45,.7), menos='#8cd8f0'), estica((50,218,274,250), (160,236), .06, .1, O(1)), move((108,88,212,112), dy=O(2), cor='tinta')],
    'Coruja Sonâmbula': [gira((4,8,316,232), (160,226), 3.5, O(1)), estica((166,130,198,162), (170,138), .5, .5, O(1), cor='#a8d8e8'), move((256,-2,310,44), dy=lambda t: -10*t, k=1, cor='olho'), some((256,-2,310,44), lambda t: t > .85, cor='olho')],
    'Rinoceronte Bailarino': [*asas((38,14,130,176), (98,160), 5, O(2)), ondula((30,172,290,240), 3, 70, eixo='y', cor=('#f0a0c0','#d8588c')), cabeca(86,30,234,194), olhar(O(1), 3)],
    'Iglu Andarilho': [gira((256,8,320,82), (286,82), 9, O(2)), gira((6,120,66,178), (58,164), 11, O(3)), move((84,190,136,250), dy=lambda t: -2*(math.sin(4*math.pi*t) > 0)), move((184,190,240,250), dy=lambda t: -2*(math.sin(4*math.pi*t) < 0)), ondula(None, 5, 150, eixo='y', cor=('#50c8a0','#58a0d0'), tudo=1), ondula((130,170,190,210), 3, 40, 3, cor='brasa', preso=(160,208), comp=30), move((180,-34,240,14), dy=O(1), cor='nuvem', tudo=1), olhar(espia, 4)],
    # Mata: a gosma balança, o centauro galopa, o javali ronca
    'Gosma Enxerida': [estica((70,60,250,246), (160,216), .035, -.05, O(2), menos='pedra'), gira((108,20,212,108), (160,100), 4, O(2,.3)), olhar(espia, 4)],
    'Cogumelo Sem Sossego': [gira((18,0,300,170), (160,150), 3, O(1), cor=('#c03c78','osso','#a06070')), gira((206,60,246,122), (226,66), 11, O(2), menos='osso'), olhar(espia, 2.5)],
    'Goblin Endividado': [*asas((14,80,112,164), (110,144), 7, O(2), menos='ouro'), gira((194,10,254,82), (200,78), 8, O(2)), move((34,130,76,172), dy=lambda t: -46*4*max(0,(t-.35)*(.8-t))/.2025, k=1), estica((34,130,76,172), (54,152), -.75, 0, lambda t: abs(math.sin(math.pi*4*(t-.35)/.45)) if .35 < t < .8 else 0), cabeca(78,16,242,193)],
    'Árvore Resmungona': [ondula((20,56,300,220), 5, 200, cor='#8cbc4c', preso=(160,40), comp=130), move((200,30,330,190), dy=O(1), k=3, cor=('#d8483c','madeira','ouro'), tudo=1), gira((94,-4,156,30), (126,26), 9, soma(Q(.1,.25), Q(.3,.45)), cor=('#4888d0','ouro','tinta')), move((110,150,206,178), dy=O(4), cor='#4c7c48'), olhar(espia, 3)],
    'Centauro Apressado': [gira((44,164,122,238), (106,170), 15, O(3)), gira((202,164,284,240), (212,170), 15, O(3,.5)), gira((10,118,94,166), (90,148), 13, O(3), comp=70), move((80,16,316,188), dy=O(3,.2)), move((0,92,92,174), dx=lambda t: -((t*3) % 1)*9, k=2.5, cor='#f0f0d8')],
    'Javali Dorminhoco': [estica(None, (160,232), .012, .045, O(1), menos=('olho','#8cd0dc')), estica((190,140,226,176), (198,166), .45, .45, O(1), cor=('#8cd0dc','olho')), move((254,14,300,62), dy=lambda t: -5*t, cor='olho'), some((254,14,300,62), lambda t: t > .85, cor='olho')],
    'Unicórnio Vaidoso': [ondula((184,30,310,310), 5, 100, preso=(200,50), comp=130, cor=('#e070a8','#9c60c8')), gira((72,-4,222,170), (208,120), 5, O(1)), *(estica((x-14,y-14,x+14,y+14), (x,y), .7, .7, O(2,f), cor='ouro') for x, y, f in ((84,66,0),(20,72,.3),(94,40,.6)))],
    'Espantalho Hospitaleiro': [move((140,20,182,62), dx=espia, cor=('#4c4468','olho','tinta','ouro'), exceto=(141,18,179,56)), gira((68,-24,252,172), (160,170), 4, O(1)), move((226,126,310,186), dy=lambda t: -(math.sin(2*math.pi*t) > 0), cor=('#4c4468','ouro'), tudo=1), move((264,80,302,118), dy=lambda t: -4*t, cor='olho'), some((264,80,302,118), lambda t: t > .85, cor='olho')],
    'Caracol Mochileiro': [gira((20,34,62,136), (50,134), 8, O(1), comp=70), gira((86,32,130,134), (96,132), -8, O(1,.2), comp=70), move((20,30,126,242), dx=O(1,.5), menos='madeira'), gira((280,166,318,220), (285,170), 14, O(2)), fumaca(216,18)],
    'Fada Míope': [*asas((8,44,132,218), (126,158), 6, O(3), cor=('#78d0c0','#f0d078','#9c60b8')), gira((226,82,288,190), (235,174), 9, O(1), cor=('ouro','madeira','tinta')), some((216,70,306,160), lambda t: .5 < t < .75, cor='ouro', w=None, exceto=(234,84,287,136)), move((236,140,298,184), dy=lambda t: -4*abs(math.sin(2*math.pi*t)), k=1, tudo=1, cor=('ouro','#e05858')), cabeca(76,12,244,172)],
    'Carnívora Vegetariana': [move((44,-10,280,131), dy=lambda t: -2*(math.sin(4*math.pi*t) > 0), exceto=(16,50,78,131), menos='#8cd058'), gira((16,56,80,232), (48,214), 5, O(1), menos=('#9c58a8','#dcec9c')), olhar(espia, 5), move((134,138,188,172), dy=O(2), cor='#e05878')],
    'Cacto Carinhoso': [*asas((14,82,126,206), (120,180), 7, O(2)), gira((170,12,218,64), (190,56), 10, O(1)), move((110,174,210,310), dy=O(2)), move((134,132,186,168), dy=lambda t: math.sin(4*math.pi*t) > .3)],
    'Preguiça Pontual': [gira((78,46,242,320), (160,40), 3, O(1)), gira((238,80,254,98), (243,93), 360, volta()), olhar(espia, 3)],
    'Esquilo Paraquedista': [gira(None, (160,-30), 4, O(1)), gira((198,94,318,244), (214,222), 6, O(2)), *asas((96,30,138,98), (124,88), 7, soma(Q(.1,.25), Q(.6,.75)))],
    'Grilo Violinista': [move((84,144,238,210), dx=O(3), dy=vezes(.4, O(3)), k=9, w=(8,4,2.6), cor=('tinta','madeira','neve')), move((88,142,112,166), dx=O(3), dy=vezes(.4, O(3)), k=5), gira((50,-14,146,58), (142,54), 6, O(1)), gira((174,-18,240,58), (178,54), 6, O(1,.3)), cabeca(90,40,230,174)],
    'Tamanduá Faxineiro': [gira((204,4,274,164), (258,150), 11, O(3)), gira((206,56,322,244), (214,214), 5, O(1)), move((-4,212,82,244), dx=lambda t: 10*t, k=1, tudo=1, cor=('#3c2030','tinta'), exceto=(14,200,46,222)), estica((12,200,46,222), (42,206), -.5, 0, lambda t: abs(math.sin(3*math.pi*t)), cor=('tinta','#e05870')), olhar(espia, 3)],
    'Gambá Perfumado': [gira((190,6,318,250), (214,226), 4, O(1)), move((-6,82,40,130), dx=lambda t: -16*t, k=1, cor='#e8c8f4', tudo=1), some((-6,82,40,130), lambda t: not .15 < t < .7, cor='#e8c8f4', tudo=1), move((4,50,76,106), dy=lambda t: -10*t, k=1, cor='#e080b0', tudo=1), estica((82,140,110,170), (96,156), -.3, -.2, Q(.05,.3)), *asas((88,46,128,86), (118,78), 7, soma(Q(.3,.4), Q(.7,.8))), move((94,78,226,110), dy=lambda t: .7 < t < .8, cor='tinta')],
    # Pedra: o golem acena, a gárgula espirra, o mímico mastiga, a esfinge conta tudo
    'Golem Boa-Praça': [gira((228,20,312,156), (252,150), 9, O(3), cor='#9c948c', exceto=(284,108,312,142)), move((136,186,198,218), dy=lambda t: -6*Q(.5,.8)(t), cor=('#f08848','tinta')), gira((136,186,198,218), (168,204), 14, O(4), cor=('#f08848','tinta')), cabeca(94,20,224,140)],
    'Gárgula Espirrenta': [*asas((14,50,126,184), (122,166), 6, O(2), cor='#8c88a0', exceto=(70,84,116,130)), gira((72,26,250,178), (160,164), 6, soma(vezes(-1, ida(.25,.45,.5,.55)), vezes(1.2, Q(.52,.75))), exceto=(178,120,228,150)), gotas(204,124,.55,.8,para=1)],
    'Anão Colecionador': [gira((28,154,104,232), (64,216), 10, O(2)), gira((92,138,228,170), (160,150), 4, O(4), cor='#d87838'), cabeca(78,30,242,162)],
    'Minotauro Perdido': [move((126,100,200,122), dx=espia, k=5, cor=('tinta','olho')), gira((30,24,290,192), (160,188), 4, espia), *asas((40,190,80,226), (60,214), 8, O(2))],
    'Basilisco Encabulado': [gira((252,130,320,236), (264,220), 13, O(2), comp=80), move((12,156,78,210), dy=lambda t: -2.4*abs(math.sin(4*math.pi*t)), tudo=1), olhar(espia, 4), cabeca(54,6,228,140)],
    'Mímico Guloso': [move((50,14,272,126), dy=soma(vezes(4, Q(.3,.46)), vezes(4, Q(.5,.66)))), gira((114,132,202,246), (156,150), 7, O(2), comp=60, cor=('#e86478','#8cd0dc')), move((22,120,64,242), dy=lambda t: 1.6*(math.sin(6*math.pi*t) > 0))],
    'Esfinge Linguaruda': [gira((250,116,316,226), (262,214), 14, O(2), comp=90), estica((132,140,190,172), (161,143), .04, -.62, lambda t: abs(math.sin(5*math.pi*t)), cor=('tinta','boca','olho')), move((8,18,86,92), dy=O(2), tudo=1), cabeca(100,8,218,184)],
    'Medusa Cacheada': [gira((25,98,120,210), (108,106), 6, O(1), exceto=(98,140,118,172)), gira((8,54,126,92), (122,76), 9, O(1,.3)), gira((52,0,142,66), (138,64), 8, O(2,.1)), gira((124,0,194,64), (170,62), 9, O(1,.7)), gira((190,10,246,78), (198,76), 9, O(2,.6)), gira((205,44,288,116), (210,104), 8, O(1,.5), menos='pedra'), move((86,194,152,242), dy=O(2), cor=('ouro','pele'))],
    'Toupeira Detetive': [move((160,66,274,212), dx=O(1), dy=O(1,.25), k=4), gira((24,128,64,222), (36,216), 7, O(2), tudo=1, cor=('#e88894','tinta','olho')), move((140,110,180,141), dy=tremor(.3,.5)), move((62,16,258,90), dy=vezes(-2, Q(.6,.8)))],
    'Fóssil Festeiro': [estica((-12,152,66,204), (62,160), -.45, 0, lambda t: 1-abs(math.sin(2*math.pi*t)), tudo=1, cor=('tinta','#e05858','ouro')), cabeca(40,-20,240,170), olhar(O(1), 3)],
    'Crocodilo Chorão': [ondula((60,80,260,210), 3, 34, 3, cor='#6cc4e0'), *(pinga((x-7,y-11,x+7,y+8), 34, 2, tudo=1) for x, y in ((56,120),(266,112),(48,86),(276,78))), move((84,148,236,174), dx=tremor(), cor=('tinta','olho')), gira((166,186,254,254), (232,242), 5, O(2)), move((94,38,226,60), dy=O(2), cor='tinta')],
    'Meteorito Turista': [gira((240,70,304,130), (276,118), 13, O(3)), ondula((190,-50,360,120), 5, 60, 3, cor='brasa', preso=(200,70), comp=110), move((56,10,262,212), dy=lambda t: -(math.sin(4*math.pi*t) > 0)), lambda t: [F(R(178,185,194,198), 'neve', 5, reto=1, brilho=1)] if .55 < t < .7 else []],
    'Estátua Inquieta': [olhar(lambda t: -(.4 < t < .7), 15), gira((210,98,272,186), (218,180), 4, lambda t: O(5)(t)*(t < .4 or t > .7)), move((258,164,318,214), dy=lambda t: -(math.sin(6*math.pi*t) > 0)), gira((26,28,112,192), (100,178), 5, Q(.75,.95)), cabeca(90,20,232,162)],
    'Caranguejo Pedreiro': [gira((2,58,92,180), (88,172), 6, O(2)), gira((228,28,304,180), (232,172), -7, O(2,.3)), cabeca(90,6,226,126), move((70,110,250,222), dx=O(1)), *(move((a,150,b,238), dy=lambda t, f=f: -2*(math.sin(4*math.pi*t+f) > 0), w=(13,8)) for a, b, f in ((60,120,0),(200,260,3)))],
    'Besouro Musculoso': [estica((-10,-16,332,178), (160,178), 0, .05, O(1)), move((104,56,216,148), dx=tremor(.1,.45)), pinga(None, 26, 2, cor='#8cd8f0', tudo=1), gira((136,142,184,192), (160,146), 6, O(2))],
    'Ouriço Joalheiro': [estica((0,-6,320,200), (160,144), .035, .035, O(1), cor=('#58c0d8','#a870e0','#f07898','#70d090','#f0c050'), exceto=(148,194,172,214)), *(some((x-10,y-10,x+10,y+10), lambda t, f=f: (t*2+f) % 1 < .55, cor='neve') for x, y, f in ((56,72,0),(270,84,.3),(168,20,.6),(178,192,.2),(108,40,.5))), move((108,192,196,234), dy=vezes(-2, Q(.2,.7))), olhar(espia, 3)],
    'Bode Alpinista': [move((48,24,264,320), dx=tremor(.25,.7), exceto=(64,110,64,110)), *asas((64,90,116,122), (112,106), 10, O(3)), some((148,38,172,62), lambda t: .7 < t < .76 or .82 < t < .88, cor='#fff0a0'), pinga(None, 30, 2, cor='#8cd8f0', tudo=1), olhar(espia, 3)],
    # Raio: tudo gira em volta do grifo, o ciclope não quer piscar, a mola do autômato pula
    'Grifo Zonzo': [gira((130,-10,322,180), (226,84), 90, volta(), cor=('#e05858','#f4e4c0','ouro')), gira((102,70,150,118), (126,94), -360, volta(2), cor='tinta'), move((22,18,104,92), dx=O(1), dy=O(1,.25), k=6, cor='ouro'), gira((14,14,200,170), (150,164), 5, O(1), menos=('#e05858','#f4e4c0'))],
    'Harpia Desafinada': [*asas((8,60,132,208), (130,176), 9, O(2), cor='#7c58a8'), estica((138,108,182,152), (160,114), -.12, -.4, lambda t: abs(math.sin(4*math.pi*t)), cor=('tinta','boca')), cabeca(84,12,236,162)],
    'Mago Descabelado': [ondula((28,4,292,188), 5, 46, 5, preso=(160,125), comp=110, cor='#f0dc90'), move((116,96,204,136), dx=tremor(.6,.8), cor='tinta'), *asas((56,188,104,226), (80,216), 9, O(4)), cabeca(108,76,212,248)],
    'Serpente Encrespada': [move((154,130,312,310), dy=O(1,.35), cor=('#3ca898','#f0b848')), gira((24,16,226,310), (140,226), 6, O(1), comp=140, menos=('#48a0c0',)), ondula((-80,180,400,320), 3.5, 95, eixo='y', cor=('#48a0c0','olho'), exceto=(24,16,226,130))],
    'Ciclope Arregalado': [move((126,80,174,130), dx=soma(O(1), vezes(.5, tremor(.4,.7))), k=5, cor=('#3c98b8','tinta','olho')), ondula((58,158,92,192), 3.5, 24, 2, cor='olho'), *asas((54,94,92,140), (90,116), 8, O(2)), cabeca(98,40,216,78, cor='#5c3438')],
    'Gênio Desligado': [gira((190,138,304,224), (200,198), 12, O(2), comp=100, cor=('tinta','#3c9cc8','#e8d8b0','metal')), *(move((x-6,76,x+6,90), dy=vezes(-2, Q(a,a+.25)), cor='tinta') for x, a in ((246,.1),(262,.3),(278,.5))), move((64,-10,246,222), dy=O(1), menos=('metal',), exceto=(116,206,198,218))],
    'Autômato Enguiçado': [estica((248,128,304,204), (274,166), 0, -.8, lambda t: (1-math.cos(8*math.pi*t))/2, menos='metal'), ondula((192,0,232,66), 5, 44, 5, preso=(196,62), comp=40), gira((134,210,166,242), (150,226), 72, volta(2), cor='ouro'), gira((-30,90,90,210), (26,150), 36, volta(), cor='#6c5894', tudo=1), gira((250,70,350,170), (300,120), -36, volta(), cor='#6c5894', tudo=1), some((180,96,200,118), lambda t: .3 < t < .45 or .5 < t < .6 or t > .9, cor='#e85c50'), gira((4,58,52,176), (40,174), 11, O(2), tudo=1), move((84,60,224,162), dx=vezes(1, tremor(.6,.85)), exceto=(192,0,232,66))],
    'Gremlin Eletricista': [some(None, lambda t: round(t*QUADROS) % 3 == 0 or .55 < t < .8, cor='#fff0a0'), some(None, lambda t: round(t*QUADROS) % 3 == 1 or .5 < t < .85, cor='#a8e8ff'), *asas((16,44,112,156), (104,136), 6, O(2), menos=('#fff0a0','#a8e8ff','ouro','metal','tinta')), *(move((a,136,b,204), dx=tremor(0,.5)) for a, b in ((42,88),(232,278))), cabeca(84,20,236,186), lambda t: [F(R(287,153,309,176), 'ouro', 5, reto=1, brilho=1), L([(298,153),(298,176)], 3, reto=1)] if .1 < t < .24 or .3 < t < .5 else []],
    'Nuvem Passageira': [move(None, dy=lambda t: 34*(t*2 % 1), k=1, cor='#6cc4e0', tudo=1), some(None, lambda t: t*2 % 1 > .8, cor='#6cc4e0', tudo=1), gira((224,126,314,216), (262,140), 5, O(1,.25)), gira((40,114,108,170), (88,152), 8, O(2), exceto=(52,144,70,160)), move(None, dy=O(1), k=4, menos='#6cc4e0'), olhar(espia, 4)],
    'Vaga-Lume Econômico': [some(None, lambda t: .45 < t < .85, cor='#d8e858'), move((200,140,262,240), dy=soma(vezes(3, Q(.35,.5)), vezes(3, Q(.75,.9)))), *asas((20,98,142,206), (134,160), 6, O(3), cor=('#a8d8e8','#c05048')), gira((84,10,142,54), (140,52), 6, O(2)), gira((178,10,236,54), (180,52), -6, O(2)), olhar(lambda t: .4 < t < .9, 4)],
    'Ovelha Arrepiada': [ondula((10,-4,310,246), 3.5, 42, 5, cor=('#e0dcf4','ouro')), some(None, lambda t: round(t*QUADROS) % 3 == 0 or .6 < t < .75, cor='ouro', w=(3,)), move((62,64,258,176), dx=tremor(.15,.5), menos='#e0dcf4'), gira((224,140,276,192), (236,154), 9, O(3))],
    'Água-Viva Dançarina': [ondula((66,138,256,252), 6, 90, 2, preso=(160,132), comp=90), gira((28,26,92,132), (86,122), 10, O(2)), gira((226,116,296,174), (234,122), -10, O(2)), estica((70,18,250,156), (160,90), .03, -.045, O(2)), some((248,26,276,52), lambda t: t*4 % 1 < .5, tudo=1, cor=('neve','#e070a8','#f0c040'))],
    'Enguia Descarregada': [some((24,26,42,52), lambda t: t*3 % 1 > .5, tudo=1, cor='#e85050'), gira((268,18,332,132), (306,126), 8, O(1)), move((80,10,242,172), dy=vezes(3, ida(.2,.65,.8,.88)))],
    'Beija-Flor Acelerado': [*asas((-12,40,126,190), (122,132), 11, tremor(), cor='#8ce0d8'), move((106,60,214,124), dx=tremor(.45,.8)), ondula((220,150,256,180), 3, 24, 2, cor='neve'), gira((124,4,196,62), (160,56), 5, O(4))],
    'Guaxinim Inventor': [move((202,120,344,204), dy=O(2), k=3), move((252,116,298,154), dy=vezes(-4, Q(.4,.65)), cor='#d89850'), gira((12,100,76,220), (92,212), 7, O(2)), gira((206,96,316,246), (214,228), 4, O(1), cor=('#94949c','#3c3850'), exceto=(202,150,290,236)), some((248,166,280,182), lambda t: t*4 % 1 < .4, cor='ouro'), olhar(espia, 3)],
    'Pipa Fujona': [gira((42,-20,312,216), (164,100), 5, O(1)), ondula((-4,190,166,240), 6, 90, 2, eixo='y', preso=(160,204), comp=60), gira((18,38,38,80), (36,78), 9, O(3)), gira((34,38,52,80), (36,78), -9, O(3)), gira((268,34,314,110), (286,86), 12, O(3))],
    'Rádio Tagarela': [*asas((-16,90,64,174), (58,160), 9, O(3)), gira((208,-28,276,50), (214,44), 6, O(2)), estica((92,136,230,206), (160,148), 0, .07, lambda t: math.sin(10*math.pi*t)), move((-4,12,74,84), dy=O(1), tudo=1, cor=('papel','tinta'), exceto=(-20,80,60,180)), *(some((x-6,36,x+6,50), lambda t, k=k: t*2 % 1 < k, tudo=1, cor='tinta') for x, k in ((22,.1),(35,.35),(48,.6))), move((94,46,226,66), dy=lambda t: -(math.sin(6*math.pi*t) > 0), cor='tinta')],
    # Sombra: o vampiro boceja e as ovelhas pulam, a múmia desenrola, a gata desconfia
    'Esqueleto Jardineiro': [*(move((a,b,a+16,b+26), dx=lambda t, f=f: -4*((t*2+f) % 1)*.4, dy=lambda t, f=f: 14*((t*2+f) % 1), k=1.6, cor='gelo') for a, b, f in ((8,184,0),(20,192,.5),(4,208,.25),(18,216,.75))), move((128,112,144,128), dx=espia, cor='fogofatuo'), gira((46,22,274,188), (160,190), 5, O(1)), *(gira((x-20,170,x+20,310), (x,290), 6, O(2,f), tudo=1) for x, f in ((260,0),(290,.12)))],
    'Vampiro Bocejador': [estica((138,136,182,182), (160,150), -.35, -.7, lambda t: 1-ida(.35,.5,.75,.9)(t), cor=('tinta','boca','olho')), move((234,104,268,140), dx=O(2), cor='olho'), *(move((x-16,b,x+12,b+18), dy=vezes(-4, Q(a,a+.25)), cor=('olho','tinta'), tudo=1) for x, b, a in ((28,52,.05),(56,34,.3),(88,46,.55))), move((190,158,234,208), dy=vezes(-3, ida(.3,.5,.75,.95)), cor='#b8a4c8'), move((92,54,226,150), dy=vezes(-1, ida(.35,.5,.75,.9)), menos=('boca',), exceto=(138,136,182,182))],
    'Fantasma Remendado': [ondula((40,38,284,250), 4.5, 110, preso=(160,60), comp=140, menos=('#5c3c54','metal')), move((40,38,284,250), dy=O(1), k=5, menos='#5c3c54')],
    'Aranha Prendada': [gira((14,64,116,240), (112,164), 4, O(2), cor=('tinta','#5c3068')), gira((204,64,306,240), (208,164), 4, O(2,.5), cor=('tinta','#5c3068')), move((66,148,122,216), dx=O(2), dy=O(2,.25), k=4, cor=('metal','#e85878')), cabeca(92,30,250,160)],
    'Múmia Enrolada': [ondula((204,40,304,134), 4, 80, eixo='y', preso=(214,72), comp=60, cor=('tinta','faixa')), gira((246,172,314,240), (280,206), 45, volta(2), cor=('faixa','tinta')), move((130,104,192,124), dx=espia, cor=('tinta','olho'), exceto=None, k=2.5), gira((96,40,226,186), (160,186), 4, O(1))],
    'Corvo Fofoqueiro': [gira((184,86,264,114), (194,96), 9, lambda t: abs(math.sin(5*math.pi*t))*(t < .65)), gira((56,12,126,100), (112,60), 8, O(2), cor='#4c5894'), gira((92,20,290,140), (146,130), 4, O(1)), move((230,154,268,172), dx=espia, cor='fogofatuo')],
    'Gata Supersticiosa': [gira((196,126,278,242), (212,226), 13, O(2), comp=90), *asas((94,20,150,94), (124,84), -7, soma(Q(.15,.3), Q(.6,.75))), olhar(espia, 9), cabeca(80,60,240,174), move((56,140,86,202), dx=O(1), cor='#50a854')],
    'Bicho-Papão Assustado': [move((60,16,260,320), dx=tremor(.1,.9), menos=('#4c84a8','madeira','ouro','#e8a0b8')), move((140,158,180,170), dy=tremor(.1,.9), cor='olho'), olhar(espia, 6), move((216,82,242,112), dy=lambda t: t*2 % 1*5)],
    'Morcego do Contra': [gira((8,20,68,134), (38,26), 5, O(1), tudo=1), gira((250,20,320,134), (284,26), 5, O(1,.4), tudo=1), *asas((40,120,116,210), (110,172), 6, O(1), cor=('#54406c','osso')), gira((82,14,144,92), (122,78), 7, Q(.1,.3)), gira((176,14,238,92), (198,78), -7, Q(.5,.7)), move((174,205,208,232), dy=lambda t: -2.4*(math.sin(8*math.pi*t) > 0)*(t < .75), cor='#e898a0'), olhar(espia, 4), cabeca(82,14,238,172)],
    'Zumbi Maratonista': [gira((230,44,296,128), (262,128), 12, O(2)), gira((22,155,100,214), (94,200), 7, O(2,.25)), move((20,30,300,320), dy=lambda t: -2*(math.sin(4*math.pi*t) > 0), menos=('papel','#8cd8f0')), move(None, dy=lambda t: 22*(t*2 % 1), k=1, cor='#8cd8f0', tudo=1), some(None, lambda t: t*2 % 1 > .7, cor='#8cd8f0', tudo=1)],
    'Abóbora Fora de Época': [gira((274,110,316,156), (294,150), 14, O(2)), gira((174,38,246,92), (180,72), 7, O(1)), some((98,150,222,190), lambda t: .3 < t < .36 or .44 < t < .54, cor='brasa'), olhar(espia, 5), cabeca(30,20,292,216, menos=('#48305c','#6c9c4c'))],
    'Polvo Ilusionista': [gira((18,58,122,176), (114,164), 7, O(2)), gira((200,2,308,176), (206,166), 4, O(2,.3)), move((232,2,290,92), dy=vezes(14, Q(.5,.85))), some((0,20,60,100), lambda t: t*3 % 1 > .65, cor='ouro'), *(move((x-16,y-18,x+16,y+18), dy=O(2,f), tudo=1) for x, y, f in ((84,26,0),(212,16,.5))), move((118,126,202,152), dx=tremor(.7,.85))],
    'Pirata Enjoado': [gira((262,-26,306,130), (292,-20), 8, O(1)), gira((60,-6,264,200), (160,200), 4, O(1,.2)), *(estica((x-23,128,x+23,168), (x,148), .22, .22, Q(.45,.8), cor='#7cc088') for x in (118,202)), move((70,70,262,110), dy=lambda t: -14*t, k=1, cor='#8cd088'), some((70,70,262,110), lambda t: t > .85, cor='#8cd088')],
    'Espelho Mentiroso': [gira((248,72,316,164), (256,150), 10, O(2)), gira((18,94,72,164), (64,150), 7, O(2,.5)), *(some((x-10,y-10,x+10,y+10), lambda t, f=f: (t*2+f) % 1 < .5, cor='neve') for x, y, f in ((60,30,0),(262,28,.4),(222,178,.7))), move((166,58,216,80), dy=lambda t: -2*(.4 < t < .8), cor='#28305c'), olhar(espia, 4)],
    'Mariposa Deslumbrada': [*asas((2,38,136,232), (130,156), 8, O(2), cor=('#a8745c','#f0dcb0','#5c3458','#f0b858')), *asas((94,0,150,60), (142,56), 5, O(1), cor=('tinta','#f0dcb0')), move(None, dy=lambda t: -14*t, k=1, cor='#f07898'), some(None, lambda t: t > .85, cor='#f07898'), cabeca(98,36,222,156), ondula((144,186,176,222), 2, 24, 3, cor='brasa')],
    'Caldeirão Palpiteiro': [*(move((x-r-1,y-r-1,x+r+1,y+r+1), dy=O(2,f), k=4, cor='#7cd068') for x, y, r, f in ((106,50,13,0),(146,34,14,.3),(206,44,12,.6),(178,28,9,.2),(126,20,8,.8),(232,28,7,.5))), gira((204,0,266,84), (212,78), 10, O(2)), gira((256,90,318,180), (262,170), 8, O(3)), move((160,172,190,202), dy=O(2), cor=('#e07088',)), olhar(espia, 3)],
    'Marionete Teimosa': [gira((20,-8,300,162), (160,156), 6, O(1), menos='papel'), ondula((88,-26,236,56), 4, 80, cor='papel'), move((60,190,262,232), dy=lambda t: -(math.sin(2*math.pi*t) > 0), menos=('neve','#4c5ca8')), olhar(lambda t: -(.45 < t < .75), 10)],
    # Visitantes
    'Rena Estagiária': [*asas((52,80,120,122), (114,104), 9, soma(Q(.1,.3), Q(.6,.8))), estica((143,125,177,150), (160,138), .1, .1, O(4)), cabeca(-10,-4,320,186)],
    'Duende Embrulhão': [gira((228,54,274,88), (238,50), 15, O(2)), *asas((24,84,114,150), (112,138), 8, O(2)), move((112,92,208,114), dy=O(2), cor='#8c5438'), move((20,4,274,190), dy=lambda t: -(math.sin(10*math.pi*t) > 0)*(t < .6))],
    'Sapo Fogueteiro': [*(estica((x-r-8,y-r-8,x+r+8,y+r+10), (x,y), -.8, -.8, lambda t, f=f: 1-min(1, ((t+f) % 1)*1.8), cor=c) for x, y, r, f, c in ((44,52,40,0,'#f0c040'),(274,46,44,.4,'#e070a8'),(286,150,26,.7,'#58b8c0'),(24,146,24,.2,'#6cc85c'))), estica((74,138,246,196), (160,140), .02, .12, O(2), cor='#f4d490'), move((62,38,258,140), dy=O(2), menos=('boca','papel'))],
    'Cuco Adiantado': [estica((136,170,184,244), (160,240), 0, .12, O(2), cor='metal'), *asas((32,88,122,172), (118,158), 14, O(4), cor='#5c70b8'), move((66,-22,282,216), dy=vezes(-1, O(2)), k=5, menos=('metal',)), move((-10,10,320,206), dy=lambda t: 5*t, cor=('#e84c3c','#f0c040','#58b8c0','#e070a8','#6cc85c'))],
    'Pinguim Folião': [gira((36,130,108,208), (102,186), 22, O(2)), gira((60,-20,260,100), (160,96), 5, O(1), cor=('ouro','#e84c3c','#f0c040','#58b8c0','#e070a8','#6cc85c')), cabeca(96,40,224,154), gira((214,100,286,220), (250,200), 9, O(2, .25))],
    'Tatu Batuqueiro': [gira((10,36,60,198), (50,196), 16, O(2, .25)), gira((184,94,256,164), (180,170), 14, martelada), cabeca(20,20,168,166), some((236,68,284,108), lambda t: .3 < t*2 % 1 < .7, tudo=1, cor='ouro')],
}
# Olhos sem marca: (x, y, rx, ry, cor do fundo)
OLHOS = {
    'Minotauro Perdido': [(134,108,16,16,'#a05c3c'), (186,108,16,16,'#a05c3c')], 'Mago Descabelado': [(136,116,15,15,'pele'), (184,116,15,15,'pele')],
    'Fóssil Festeiro': [(158,99,16,17,'osso')],
    'Kraken Carente': [(124,120,27,29,None), (188,120,27,29,None)],
    'Ciclope Arregalado': [(156,106,43,39,None)], 'Fantasma Remendado': [(138,100,12,17,None), (184,100,12,17,None)],
    'Golem Boa-Praça': [(132,98,11,10,None), (188,98,11,10,None)], 'Múmia Enrolada': [(136,113,14,13,'faixa'), (186,113,17,16,'faixa')],
}

def anima(partes, gestos, t):
    """As partes no instante t. As que ficam no lugar continuam o mesmo objeto, para pixel.desenha lembrar delas."""
    saida, regras, novas = [], [g for g in gestos if isinstance(g, tuple) and g[0] != 'olhar'], [g for g in gestos if callable(g)]
    vista = next((g for g in gestos if isinstance(g, tuple) and g[0] == 'olhar'), None); mexe = [(serve, m(t)) for serve, m in regras]
    for n, o in enumerate(partes):
        q = sozinha(o, n, t)
        if q is None: continue
        for serve, ponto in mexe:
            if not serve(o): continue
            pts = [ponto(x, y) for x, y in q['pts']]
            if pts[0] is None: q = None; break
            if pts != q['pts']: q = {**q, 'pts': pts, **({'clip': [ponto(x, y) for x, y in q['clip']]} if 'clip' in q else {})}
        if q is None: continue
        if vista and o.get('vivo') == 'pupila':
            dx, dy = inteiro(vista[2]*vista[1](t)), inteiro(vista[2]*vista[3](t)) if vista[3] else 0
            if dx or dy: q = {**q, 'pts': [(x+dx, y+dy) for x, y in q['pts']]}
        saida.append(q)
    return saida+[o for g in novas for o in g(t)]

def quadros(nome, cena, gestos=None):
    """Os quadros de uma volta. gestos: os de quem não está em GESTOS. Cada criatura pisca em um instante, para as cartas da mesa não piscarem juntas."""
    pisca = 3+sum(map(ord, nome)) % (QUADROS-5); memoria = {}; saida = []; fixas = {id(o) for o in cena['partes']}
    for k in range(QUADROS):
        t = k/QUADROS; partes = anima(cena['partes'], gestos or GESTOS[nome], t)
        if k == pisca: partes = fecha_olhos(partes, OLHOS.get(nome, []))
        saida.append(pixel.desenha({**cena, 'partes': partes}, t, memoria, fixas)[0])
    return saida

# ---- Gravação ----
def salva(arquivo, imagens):
    """APNG com paleta. Cada quadro guarda só os pixels que mudaram; os outros ficam transparentes."""
    alt, larg = imagens[0].shape[:2]; junto = np.stack(imagens).astype(int) @ (65536, 256, 1); cores, i = np.unique(junto, return_inverse=True)
    if len(cores) > 255:            # junta as cores mais raras às mais parecidas
        conta = np.bincount(i.ravel()); rgb = np.stack([cores >> 16, cores >> 8 & 255, cores & 255], 1); fica = np.sort(np.argsort(-conta)[:255])
        perto = ((rgb[:, None]-rgb[fica][None])**2).sum(2).argmin(1); i = perto[i]; cores = cores[fica]
    i = i.reshape(junto.shape).astype('uint8')+1; bloco = lambda n, d: struct.pack('>I', len(d))+n+d+struct.pack('>I', zlib.crc32(n+d)); seq = 0
    dados = lambda q: zlib.compress(b''.join(b'\0'+l.tobytes() for l in q), 9)
    tela = [i[0]]; tempos = [DURACAO]; cortes = [(0, 0)]
    for a, b in zip(i, i[1:]):
        muda = a != b
        if not muda.any(): tempos[-1] += DURACAO; continue
        ys, xs = np.where(muda); y, x = ys.min(), xs.min(); corte = np.s_[y:ys.max()+1, x:xs.max()+1]
        tela.append(np.where(muda, b, 0)[corte]); cortes.append((x, y)); tempos.append(DURACAO)
    paleta = b'\0\0\0'+b''.join(struct.pack('BBB', c >> 16, c >> 8 & 255, c & 255) for c in map(int, cores))
    with open(arquivo, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n'+bloco(b'IHDR', struct.pack('>IIBBBBB', larg, alt, 8, 3, 0, 0, 0))+bloco(b'acTL', struct.pack('>II', len(tela), 0))+bloco(b'PLTE', paleta)+bloco(b'tRNS', b'\0'))
        for q, (x, y), ms in zip(tela, cortes, tempos):
            f.write(bloco(b'fcTL', struct.pack('>IIIIIHHBB', seq, q.shape[1], q.shape[0], x, y, ms, 1000, 0, 1 if seq else 0))); seq += 1
            if seq == 1: f.write(bloco(b'IDAT', dados(q)))
            else: f.write(bloco(b'fdAT', struct.pack('>I', seq)+dados(q))); seq += 1
        f.write(bloco(b'IEND', b''))
