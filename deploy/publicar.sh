#!/bin/sh
# Publica la web en el VPS. Se ejecuta EN EL VPS, desde la copia del repo:
#   cd ~/manchayna && git pull && sh deploy/publicar.sh
# Solo se copia lo que está en la lista: LANZAMIENTO.md, p1-carretilla/, carretilla-v2/,
# deploy/ y propuestas/ nunca llegan a la web. Página nueva = añadirla aquí.
set -eu
cd "$(dirname "$0")/.."
DESTINO=/var/www/manchayna

sudo rsync -a --delete --delete-excluded --filter='P /.well-known/' \
  --include='/index.html' --include='/robots.txt' --include='/sitemap.xml' \
  --include='/carta/***' --include='/crea-tu-burger/***' \
  --include='/aviso-legal/***' --include='/privacidad/***' --include='/cookies/***' \
  --include='/shared/***' \
  --exclude='*' \
  ./ "$DESTINO/"

# En el repo las 3 páginas llevan noindex para que Google no indexe github.io.
# Aquí, en manchayna.es, se quita. Las legales llevan "noindex, follow" y se quedan así.
for f in index.html carta/index.html crea-tu-burger/index.html; do
  sudo sed -i '/<meta name="robots" content="noindex, nofollow">/d' "$DESTINO/$f"
done

echo "Publicado en $DESTINO:"
ls "$DESTINO"
