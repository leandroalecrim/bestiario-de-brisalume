"""Desenho das criaturas: transforma formas em pixel art de 128x96.
As formas usam uma tela de 320x240, com a luz vindo do alto à esquerda. Cada
uma ganha volume, sombra e contorno, e as cores saem de rampas de seis tons.
Precisa de numpy, scipy e Pillow."""
import colorsys, math
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_erosion, distance_transform_edt, gaussian_filter

LARG, ALT, BLOCO, UN = 128, 96, 4, 2.5     # pixels da arte, amostras por pixel, unidades da tela por pixel
S = BLOCO/UN
LUZ = (.52, .75)

# ---- Formas ----
def P(pts, cor, tom=.62, r=20, **o):
    """Parte com volume. r é o raio do arredondamento da borda; reto evita curvas."""
    return dict(k='P', pts=pts, cor=cor, tom=tom, r=r, **o)
def fora(partes):
    """Objetos da carta que não acompanham a criatura nas cutscenes."""
    return [{**o, 'fora': 1} for o in partes]
def L(pts, w=2.6, cor='tinta', i=0, **o): return dict(k='L', pts=pts, w=w, cor=cor, i=i, **o)
def F(pts, cor, i=3, **o):
    """Forma chapada, no tom i da rampa. brilho espalha a cor em volta."""
    return dict(k='F', pts=pts, cor=cor, i=i, **o)
def E(cx, cy, rx, ry=None, rot=0, n=28):
    ry = rx if ry is None else ry; c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    return [(cx+rx*math.cos(a)*c-ry*math.sin(a)*s, cy+rx*math.cos(a)*s+ry*math.sin(a)*c) for a in (2*math.pi*k/n for k in range(n))]
def R(x0, y0, x1, y1): return [(x0,y0), (x1,y0), (x1,y1), (x0,y1)]
def marca(partes, vivo):
    """Diz a movimentos.py o que estas partes são, para se mexerem sozinhas."""
    return [{**o, 'vivo': vivo} for o in partes]
def espelho(partes, eixo=160):
    v = lambda pts: [(2*eixo-x, y) for x, y in pts]
    return [{**o, 'pts': v(o['pts']), **({'clip': v(o['clip'])} if 'clip' in o else {})} for o in partes]
def par(*partes): return [*partes, *espelho(partes)]
def olho(x, y, rx, ry, px=0, py=0, cor='olho', pr=.45):
    """Olho com a pupila deslocada em (px, py)."""
    a, b = x+px, y+py
    p = [F(E(x,y,rx+2.6,ry+2.6), 'tinta', 0), F(E(x,y,rx,ry), cor, 4), F(E(a,b,rx*pr,ry*pr*1.5), 'tinta', 0), F(E(a-rx*.25,b-ry*.35,2), 'olho', 5)]
    return [{**o, 'vivo': v} for o, v in zip(p, ('orbita', 'olho', 'pupila', 'pupila'))]
def dente(x, y, w=8, h=10): return F([(x-w/2,y), (x+w/2,y), (x+w/4,y+h), (x-w/4,y+h)], 'olho', 4, reto=1)

# ---- Cores ----
hexa = lambda s: [tuple(int(c[i:i+2], 16) for i in (0,2,4)) for c in s.split()]
RAMPAS = {k: hexa(v) for k, v in {
    'tinta': '140c1c 140c1c 1d1228 2a1a38 2a1a38 2a1a38', 'olho': '5a4a58 8f7f86 c9b8a6 ece0c4 fff8e4 ffffff',
    'boca': '28081c 48102a 7a1c38 a83a4a d8606a f09080', 'brasa': '7a1e1c b83c1c e8702a f89c38 ffd05c fff0a0',
    'osso': '54485c 84787e b4a898 dcd0b0 f6eed0 fffcec', 'neve': '3c5484 6484b0 98b8d8 c8e0f0 f0fafc ffffff',
    'gelo': '1c4078 2c6ca4 4c9ccc 84cce8 c0f0f8 f4ffff', 'fogofatuo': '0c4848 147064 24a080 54d090 9cf4a4 e0ffd0',
    'metal': '1c2034 383e5c 5c6888 8c9cb4 c0d0d8 f4fcf8', 'ouro': '5a3018 8e5420 c8862c f0b840 ffe07a fff6c4',
    'barba': '5c6a78 8294a0 aabcc0 d0dcd6 f0f4e6 ffffff', 'chifre': '4a2c34 7c5048 b48460 dcb884 f6e2b0 fff8dc',
    'pele': '6a3440 9c5448 cc8060 eca880 fcd0a4 ffecc8', 'madeira': '2e1a24 4e2c2c 744434 9c6440 c48c54 e4b878',
    'haste': '5c3a48 8a5c5c ba8a74 e0b890 f6dcb0 fff2d6', 'faixa': '5c4450 8c7068 bca480 e0cc9c f4e8c0 fffae0',
    'nuvem': '7ca8b8 94bcc4 b4d4cc d4e8dc f0f8e8 ffffff', 'pedra': '2a2840 454464 686a88 9294a4 bcbcbc e2dcd0', 'papel': '6a4a48 a07c60 ccb084 ecd8a8 fcf0cc fffaec',
}.items()}
CEUS = {k: hexa(v) for k, v in {
    'noite': '2a1848 3c2058 5a2c68 84406e b05c6e d8806c', 'forja': '1c0c20 34102c 541838 7c2838 a84438 d0683c',
    'gelo': '14204c 1c3468 2c5088 4474a8 6c9cc4 a0c8dc', 'mata': '0e2830 143838 1e4c42 2f664a 4e8252 78a05c',
    'dia': '3c7ca8 549cb8 78b8c0 a0d0c0 ccdfb8 f0ecc0', 'gruta': '18141c 261e2c 3a2c3c 54404a 745a58 98786a',
    'raio': '181440 24205c 383080 5848a0 8468b8 b890c8', 'mar': '101c48 163468 1c5484 2c7c98 50a4a4 88ccb0',
    'sombra': '161434 201c48 2e2a60 403c78 58548e 7a74a4', 'casa': '1c1028 2c1838 44244c 60345c 80486c a46478',
    'tarde': '40285c 6c3868 a05070 d07868 f0a468 fcd088', 'labirinto': '241418 3c2024 5c3430 80503c a4704c c89868',
}.items()}
def rampa(cor):
    """Seis tons a partir de uma cor média: a sombra puxa para o roxo e a luz para o amarelo."""
    if cor in RAMPAS: return np.array(RAMPAS[cor], 'uint8')
    h, l, s = colorsys.rgb_to_hls(*(int(cor[i:i+2], 16)/255 for i in (1,3,5))); tons = []
    for k, (f, vira) in enumerate(((.3,.3), (.5,.2), (.74,.1), (1,0), (1.26,.09), (1.5,.18))):
        alvo = .76 if k < 3 else .14
        d = (alvo-h+.5) % 1-.5
        luz = l*f if k < 4 else l+(1-l)*(.3 if k == 4 else .58)
        tons.append([round(255*c) for c in colorsys.hls_to_rgb((h+d*vira) % 1, luz, min(1, s*(1.08 if k > 3 else .95)))])
    return np.array(tons, 'uint8')

# ---- Desenho ----
def curva(p, fechada=True, n=8):
    m = len(p); r = []
    g = (lambda i: p[i % m]) if fechada else (lambda i: p[max(0, min(m-1, i))])
    for i in range(m if fechada else m-1):
        a, b, c, d = map(np.array, (g(i-1), g(i), g(i+1), g(i+2)))
        for t in (k/n for k in range(n)): r.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return r+([] if fechada else [p[-1]])

def mascara(o, z):
    im = Image.new('L', (LARG*BLOCO, ALT*BLOCO)); d = ImageDraw.Draw(im); q = o['pts']; e, dx, dy = z
    v = lambda pts: [(((x-160)*e+160+dx)*S, ((y-120)*e+120+dy)*S) for x, y in pts]
    if o['k'] == 'L':
        q = v(q if o.get('reto') else curva(q, False)); r = o['w']/2*S*e
        d.line(q, fill=255, width=max(1, round(2*r)))
        for x, y in q: d.ellipse([x-r, y-r, x+r, y+r], fill=255)
    else: d.polygon(v(q if o.get('reto') or len(q) >= 28 else curva(q)), fill=255)
    m = np.array(im) > 127
    return m & mascara(dict(k='F', pts=o['clip'], reto=o.get('clip_reto')), z) if 'clip' in o else m

media = lambda a: a.reshape(ALT, BLOCO, LARG, BLOCO).mean((1, 3))

def luz(m, r):
    """Quanto cada ponto de uma forma arredondada recebe de luz, de 0 a 1,2."""
    d = np.minimum(distance_transform_edt(np.pad(m, 1, mode='edge'))[1:-1, 1:-1]/S, r)
    h = gaussian_filter(np.sqrt(np.maximum(0, r*r-(r-d)**2)), min(r*.22, 5)*S)
    gy, gx = np.gradient(h, 1/S); z = 1/np.sqrt(1+gx*gx+gy*gy)
    return np.clip((gx*LUZ[0]+gy*LUZ[1])*z*.62+z*.5, 0, 1.2)

def volume(m, r):
    """A luz de uma parte em cada pixel. A conta é feita só em volta da parte, para ser rápida."""
    t = np.zeros(m.shape); ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    if len(ys):
        f = 36; corte = np.s_[max(0, ys[0]-f):ys[-1]+f+1, max(0, xs[0]-f):xs[-1]+f+1]; t[corte] = luz(m[corte], r)
    return media(t)

def ceu(nome, estrelas, instante=None):
    yy, xx = np.mgrid[0:ALT, 0:LARG]; tons = np.array(CEUS[nome], 'uint8')
    b = np.clip(yy/ALT*5.2+.35*np.sin(xx/9+np.floor(yy/16)), 0, 5.99); i = np.floor(b).astype(int)
    img = tons[np.where((b % 1 > .86) & ((xx+yy) % 2 == 1), np.minimum(i+1, 5), i)]
    for k in range(estrelas):
        apagada = instante is not None and (instante+k*.37) % 1 < .25
        img[(k*29+7) % 52, (k*47+13) % LARG] = tons[3] if apagada else tons[5] if k % 3 else (255,244,214)
    return img

def desenha(cena, instante=None, memoria=None, fixas=()):
    """Devolve a arte e a máscara da criatura, sem o cenário. Nas animações, instante vai
    de 0 a 1 e memoria guarda as contas das partes fixas (por id), que ficam paradas entre os quadros."""
    def lembra(conta, o, *a):
        if memoria is None or id(o) not in fixas: return conta(*a)
        if (conta, id(o)) not in memoria: memoria[conta, id(o)] = conta(*a)
        return memoria[conta, id(o)]
    img = ceu(cena['ceu'], cena.get('estrelas', 0), instante); frente = np.zeros((ALT, LARG), bool); corpo = frente.copy(); z = cena.get('z', (1,0,0))
    for o in cena['partes']:
        m = lembra(mascara, o, o, z).astype('float32'); cob = media(m); tons = rampa(o['cor']); q = cob > (.38 if o['k'] == 'L' else .5)
        if o['k'] != 'P':
            if o.get('brilho'):
                g = np.floor((media(gaussian_filter(m, 9*S))*2.2).clip(0, .42)*8)[..., None]/8; img = (img*(1-g)+tons[3]*g).astype('uint8')
            img[q] = tons[o['i']]
            if o['k'] == 'L' and o['w'] >= 8 and not o.get('fora'): corpo |= q      # pernas, caudas e cabos
            continue
        t = lembra(volume, o, m > .5, o['r']); n = np.clip(np.floor((t*.95+(o['tom']-.62)*.35)*5.4), 1, 5).astype(int); fundo = o.get('fundo')
        if fundo: n = np.clip(n-1, 1, 4)
        elif not o.get('sem'):
            s = np.roll(q, (2, 1), (0, 1)) & ~q & frente; img[s] = (img[s]*np.array([.62,.55,.72])).astype('uint8')   # sombra projetada
        img[q] = tons[n[q]]
        if not o.get('sem'):
            borda = q & ~binary_erosion(q, border_value=1); img[borda] = tons[0]; claro = borda & (t > .86); img[claro] = tons[1]
        if not fundo:
            frente |= q
            if not o.get('fora'): corpo |= q
    fora = binary_dilation(frente) & ~frente; img[fora] = (img[fora]*.35).astype('uint8')
    return img, binary_dilation(corpo)

def recorte(img, m):
    """A criatura em 64x48 e quatro tons, para as cutscenes."""
    peso = m.reshape(48, 2, 64, 2).sum((1, 3)); cor = (img*m[..., None]).reshape(48, 2, 64, 2, 3).sum((1, 3), dtype=float)/np.maximum(peso, 1)[..., None]
    dentro = peso >= 2; brilho = cor @ (.3, .59, .11); v = brilho[dentro]
    cortes = [np.percentile(v, 24), np.percentile(v, 60), np.percentile(v, 90)]; tom = np.digitize(brilho, cortes)
    borda = dentro & ~binary_erosion(dentro, border_value=1); tom[borda] = 0
    saida = np.zeros((48, 64, 4), 'uint8')
    for k in range(4):
        q = dentro & (tom == k)
        c = cor[q].mean(0) if q.any() else np.zeros(3)
        saida[q] = [*np.clip((c*.35, c*.85, c*1.12, c*.55+np.array([255,248,224])*.45)[k], 0, 255).astype(int), 255]
    return saida
