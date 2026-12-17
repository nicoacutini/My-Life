"""Recorta las ilustraciones ajustadas al contenido y las deja en 720x480.

Usa el mismo recorte para el cuadro de inicio y el de fin (así la animación no salta),
mantiene la proporción 3:2 y nunca agranda píxeles: con renders de 1080x720 el zoom llega a 1,5x.

    python crop_art.py <carpeta_png_hd> <carpeta_salida_jpg> [clave ...]
"""
import os, sys
from PIL import Image, ImageChops, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
keys = sys.argv[3:] or sorted({f[:-6] for f in os.listdir(src) if f.endswith('-0.png')})
OUT = (720, 480)


def content_box(im):
    """Caja de lo que no es fondo: diferencia contra el fondo del estudio (un degradé vertical)."""
    g = im.convert('L')
    w, h = g.size
    px = g.load()
    bg = Image.new('L', (w, h))
    bp = bg.load()
    for y in range(h):
        v = max(px[2, y], px[w - 3, y])
        for x in range(w):
            bp[x, y] = v
    # Umbral alto y erosión: ignora el ruido y las sombras muy suaves del piso.
    diff = ImageChops.difference(g, bg).point(lambda v: 255 if v > 28 else 0).filter(ImageFilter.MinFilter(3))
    return diff.getbbox()


for k in keys:
    a = Image.open(os.path.join(src, f'{k}-0.png')).convert('RGB')
    b = Image.open(os.path.join(src, f'{k}-1.png')).convert('RGB')
    w, h = a.size
    boxes = [bx for bx in (content_box(a), content_box(b)) if bx]
    if not boxes:
        l, t, r, btm = 0, 0, w, h
    else:
        l = min(bx[0] for bx in boxes); t = min(bx[1] for bx in boxes)
        r = max(bx[2] for bx in boxes); btm = max(bx[3] for bx in boxes)
    pad = 0.05
    cw, ch = (r - l) * (1 + 2 * pad), (btm - t) * (1 + 2 * pad)
    # Proporción 3:2 y nunca más chico que la salida (sin agrandar píxeles).
    cw = max(cw, ch * 1.5, OUT[0]); ch = cw / 1.5
    if ch > h: ch = h; cw = ch * 1.5
    if cw > w: cw = w; ch = cw / 1.5
    cx, cy = (l + r) / 2, (t + btm) / 2
    x0 = min(max(0, cx - cw / 2), w - cw); y0 = min(max(0, cy - ch / 2), h - ch)
    crop = (round(x0), round(y0), round(x0 + cw), round(y0 + ch))
    for f, im in ((0, a), (1, b)):
        im.crop(crop).resize(OUT, Image.LANCZOS).save(os.path.join(dst, f'{k}-{f}.jpg'), quality=84, optimize=True, progressive=True)
    print(f'{k}: zoom {w / cw:.2f}x')
