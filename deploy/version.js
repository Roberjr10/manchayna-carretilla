// Ejecutar ANTES de cada commit que cambie shared/*.js o *.css:  node deploy/version.js
// Pone ?v=fecha en las páginas para que ningún navegador mezcle archivos viejos (en caché) con nuevos.
const fs = require('fs'), path = require('path');
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
for (const p of ['', 'carta', 'crea-tu-burger', 'aviso-legal', 'privacidad', 'cookies']) {
  const f = path.join(__dirname, '..', p, 'index.html');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/(shared\/[a-z-]+\.(?:js|css))(?:\?v=\d+)?"/g, `$1?v=${v}"`));
}
console.log('versión', v);
