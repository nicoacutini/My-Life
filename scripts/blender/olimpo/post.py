"""Post-proceso del fondo: resplandor (bloom) en sol, luna y braseros, grano fino y exportación WebP.

    python post.py <entrada.png> <salida.webp> [--bloom 0.55] [--quality 82]
"""
import sys
from PIL import Image, ImageChops, ImageFilter

src, dst = sys.argv[1], sys.argv[2]
args = sys.argv[3:]
def opt(name, default):
    return float(args[args.index(name) + 1]) if name in args else default

bloom = opt('--bloom', 0.55)
quality = int(opt('--quality', 82))

im = Image.open(src).convert('RGB')
w, h = im.size
# Solo lo muy luminoso brilla: umbral suave sobre la luminancia.
lum = im.convert('L').point(lambda v: 0 if v < 200 else int((v - 200) * 255 / 55))
hi = Image.composite(im, Image.new('RGB', im.size, 0), lum)
glow = Image.new('RGB', im.size, 0)
for r, k in ((w * 0.006, 0.6), (w * 0.02, 0.5), (w * 0.06, 0.4)):
    b = hi.filter(ImageFilter.GaussianBlur(r))
    glow = ImageChops.add(glow, b.point(lambda v, k=k: int(v * k * bloom)))
out = ImageChops.screen(im, glow)
out.save(dst, 'WEBP', quality=quality, method=6)
print('listo', dst, out.size)
