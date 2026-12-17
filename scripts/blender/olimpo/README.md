# Escena Olimpo (fondo de la app)

Recursos (CC0, Poly Haven) en una carpeta `ASSETS`:

```
hdri/kloppenheim_06_puresky.hdr   (2k)  https://polyhaven.com/a/kloppenheim_06_puresky
hdri/kloppenheim_02_puresky.hdr   (4k)  https://polyhaven.com/a/kloppenheim_02_puresky
tex/marble_01_{Diffuse,Rough,nor_gl}.jpg (2k)  https://polyhaven.com/a/marble_01
```

Render (Cycles, CPU) y post-proceso:

```
python olimpo.py -- --assets ASSETS --out OUT --res 900x1950 --samples 64 --mood dia
python olimpo.py -- --assets ASSETS --out OUT --res 900x1950 --samples 64 --mood noche --brasero 220
python post.py OUT/olimpo-dia-todo.png ../../../public/art/olimpo/olimpo-dia.webp --quality 80
python post.py OUT/olimpo-noche-todo.png ../../../public/art/olimpo/olimpo-noche.webp --quality 82
```

Prueba rápida: `--res 360x780 --samples 16`. El sol (o la luna) del HDRI se alinea al fondo de la columnata con `--sky-rot`.
