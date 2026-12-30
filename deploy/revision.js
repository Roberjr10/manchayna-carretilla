// Copia exacta de la web para que el cliente la revise y comente:  node deploy/revision.js
// Crea revision/ desde cero con las 6 páginas y shared/, y le añade los comentarios y la página «Sugerencias».
// No editar revision/ a mano: se cambia la web (o deploy/revision/) y se vuelve a ejecutar. No llega a PRO (ver publicar.sh).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'revision');
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('No encuentro: ' + a); return s.replace(a, () => b); };

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'shared'), path.join(out, 'shared'), { recursive: true });
for (const f of ['revision.js', 'revision.css']) fs.copyFileSync(path.join(__dirname, 'revision', f), path.join(out, 'shared', f));

const add = (html, up, here) => {
  html = put(html, '</head>', `<link rel="stylesheet" href="${up}shared/revision.css?v=${v}">\n</head>`);
  html = put(html, '</body>', `<script src="${up}shared/revision.js?v=${v}"></script>\n</body>`);
  const nav = html.indexOf('class="site-nav"'), end = html.indexOf('</nav>', nav);
  if (nav < 0) throw new Error('Sin menú');
  return html.slice(0, end) + `  <a class="rv-menu" href="${up}sugerencias/"${here ? ' aria-current="page"' : ''}>Sugerencias</a>\n    ` + html.slice(end);
};
const write = (dir, html) => { fs.mkdirSync(path.join(out, dir), { recursive: true }); fs.writeFileSync(path.join(out, dir, 'index.html'), html); };

for (const p of ['', 'carta', 'crea-tu-burger', 'aviso-legal', 'privacidad', 'cookies']) write(p, add(read(root, p, 'index.html'), p ? '../' : '', false));

// «Sugerencias» reutiliza la cabecera y el pie de una página legal
const base = read(root, 'privacidad', 'index.html');
const a = base.indexOf('<main'), z = base.indexOf('</main>') + 7;
const page = base.slice(0, a) + read(__dirname, 'revision', 'sugerencias.html').trim() + base.slice(z);
write('sugerencias', add(put(page, 'Política de privacidad | Manchayna', 'Sugerencias | Manchayna'), '../', true));
console.log('revision/ creada', v);
