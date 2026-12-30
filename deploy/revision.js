// Copia de la web para que el dueño del restaurante la revise y hable con quien la hace:  node deploy/revision.js
// Crea revision-hostinger/revision/ (las 6 páginas + edición + «Sugerencias» + api.php) y los enlaces con clave.
// Se sube a Hostinger, dentro de public_html. Lleva claves: NUNCA subir revision-hostinger/ a GitHub (es público).
// Al volver a subirla no se pierde nada: lo escrito está en revision/datos/, que solo existe en el servidor.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), top = path.join(root, 'revision-hostinger'), out = path.join(top, 'revision');
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
const read = (...p) => fs.readFileSync(path.join(...p), 'utf8');
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('No encuentro: ' + a); return s.replace(a, () => b); };

// las claves se crean una vez y se conservan: cambiarlas anularía los enlaces ya enviados
const crypto = require('crypto'), kf = path.join(top, 'claves.json');
fs.mkdirSync(top, { recursive: true });
if (!fs.existsSync(kf)) fs.writeFileSync(kf, JSON.stringify({ dueno: crypto.randomBytes(18).toString('base64url'), web: crypto.randomBytes(18).toString('base64url') }));
const claves = JSON.parse(fs.readFileSync(kf, 'utf8')), url = 'https://manchayna.es/revision/#c=';
fs.writeFileSync(path.join(top, 'ENLACES.txt'), `Enlace para el DUEÑO del restaurante:\r\n${url}${claves.dueno}\r\n\r\nEnlace para TI (no se lo mandes a nadie):\r\n${url}${claves.web}\r\n`);

for (const f of fs.existsSync(out) ? fs.readdirSync(out) : []) if (f !== 'datos') fs.rmSync(path.join(out, f), { recursive: true, force: true });
fs.cpSync(path.join(root, 'shared'), path.join(out, 'shared'), { recursive: true });
for (const f of ['revision.js', 'revision.css']) fs.copyFileSync(path.join(__dirname, 'revision', f), path.join(out, 'shared', f));

fs.copyFileSync(path.join(__dirname, 'revision', 'api.php'), path.join(out, 'api.php'));
fs.writeFileSync(path.join(out, 'claves.php'), `<?php return ['dueno' => '${claves.dueno}', 'web' => '${claves.web}'];\n`);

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
console.log('revision-hostinger/revision/ creada', v);
