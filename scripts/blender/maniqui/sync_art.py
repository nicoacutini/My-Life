"""Actualiza src/data/illustrated.ts con los ejercicios que tienen sus dos cuadros en public/art/ex."""
import os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
d = os.path.join(ROOT, 'public', 'art', 'ex')
files = set(os.listdir(d)) if os.path.isdir(d) else set()
keys = sorted({m.group(1) for f in files if (m := re.match(r'(.+)-0\.jpg$', f)) and f'{m.group(1)}-1.jpg' in files})
out = os.path.join(ROOT, 'src', 'data', 'illustrated.ts')
body = ',\n'.join(f"  '{k}'" for k in keys)
open(out, 'w').write(
    '// Generado por scripts/blender/maniqui/sync_art.py: ejercicios con ilustración propia (inicio y fin).\n'
    f'export const ILLUSTRATED_KEYS: string[] = [\n{body}{"," if keys else ""}\n];\n')
print(len(keys), 'ilustrados')
