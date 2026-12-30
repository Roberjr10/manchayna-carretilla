/* Solo en la copia de revisión: el dueño del restaurante toca cualquier parte y cambia el texto, la foto, añade un
   texto o dice qué falla. Se guarda al momento en el servidor (api.php) y quien hace la web lo ve en la misma copia y contesta. */
(() => {
  const base = new URL('../', document.currentScript.src); // carpeta revision/
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };

  // La clave llega una vez en el enlace (#c=…) y se recuerda en este aparato
  const inUrl = location.hash.match(/^#c=([\w-]+)$/);
  let key = inUrl ? inUrl[1] : store('revision-clave');
  if (inUrl) { store('revision-clave', key); history.replaceState(null, '', location.pathname + location.search); }

  let list = [], yo = '', last = '[]';
  const WHY = { clave: 'Este enlace no es válido. Pide que te lo manden otra vez.', foto: 'Esa foto no se puede guardar. Prueba con otra.' };
  const call = async (accion, data = {}) => {
    const r = await fetch(new URL('api.php', base), { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Clave': key || '' }, body: JSON.stringify({ accion, ...data }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(WHY[d.error] || 'No se ha podido guardar. Vuelve a intentarlo.');
    yo = d.yo;
    list = d.lista;
    return true;
  };
  // Guardar: si falla se avisa y lo escrito sigue en su sitio
  const push = async (accion, data) => {
    try { await call(accion, data); refresh(true); return true; } catch (e) {
      alert(e instanceof TypeError ? 'Sin conexión: no se ha guardado. Vuelve a intentarlo.' : e.message);
      return false;
    }
  };
  const NAMES = { dueno: 'Restaurante', web: 'Quien hace la web' };
  const who = de => de === yo ? 'Tú' : NAMES[de] || de;
  const PAGES = { '': 'Inicio', 'carta/': 'Carta', 'crea-tu-burger/': 'Monta tu burger', 'aviso-legal/': 'Aviso legal', 'privacidad/': 'Privacidad', 'cookies/': 'Cookies', 'sugerencias/': 'Sugerencias' };
  const TYPES = { texto: 'Cambiar texto', foto: 'Cambiar foto', nuevo: 'Añadir texto', nota: 'Comentario' };
  const here = location.href.split(/[?#]/)[0].replace(base.href, '').replace('index.html', '');

  /* ---------- Describir y volver a encontrar un elemento ---------- */
  const short = (s, n = 70) => { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  const selector = el => {
    const path = [];
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.id) { path.unshift('#' + CSS.escape(el.id)); return path.join('>'); }
      path.unshift(`${el.localName}:nth-child(${[...el.parentElement.children].indexOf(el) + 1})`);
    }
    return ['body', ...path].join('>');
  };
  const find = c => { try { return c.sel && $(c.sel); } catch { return null; } };
  const rawText = el => { // el texto tal como está escrito (innerText lo da en mayúsculas por el diseño)
    const c = el.cloneNode(true);
    c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
    return c.textContent.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
  };
  const FIELD = 'input, select, textarea, option';
  const isText = el => !el.matches(FIELD + ', img, svg') && rawText(el).length > 0 && rawText(el).length < 900
    && [...el.querySelectorAll('*')].every(n => n.matches('br, b, em, i, strong, small, span, a, mark'));
  const describe = el => {
    const zone = el.closest('dialog, section, footer, header');
    const place = el.closest('.item')?.dataset.name || (zone?.matches('header') ? 'Cabecera' : zone?.matches('footer') ? 'Pie de página' : short([$('h1, h2, h3', zone || document)].filter(Boolean).map(rawText).join(), 40));
    const label = el.labels?.[0]?.textContent;
    const what = label ? 'Casilla: ' + label : el.matches('img') ? 'Foto' + (el.alt ? ': ' + el.alt : '') : short(rawText(el) || el.getAttribute('aria-label') || '');
    return [place, what && what !== place ? `«${what}»` : ''].filter(Boolean).join(' · ') || 'Esta zona';
  };

  /* ---------- Enseñar los cambios sobre la página ---------- */
  const saved = new Map(); // cómo era cada elemento, para deshacer si se borra el cambio
  const apply = () => {
    saved.forEach((o, el) => {
      el.classList.remove('rv-done', 'rv-new');
      if (o.src !== null) el.src = o.src; else if (o.html !== null) el.innerHTML = o.html;
    });
    saved.clear();
    list.filter(c => c.page === here && c.sel).map(c => [c, find(c)]).forEach(([c, el]) => {
      if (!el) return;
      const host = c.type === 'nuevo' && el.matches('img, svg, br, hr, ' + FIELD) ? el.parentElement : el;
      const old = saved.get(host) || { src: null, html: null };
      saved.set(host, old);
      if (!c.hecho) el.classList.add('rv-done');
      if (host !== el) saved.set(el, saved.get(el) || { src: null, html: null });
      if (c.type === 'foto' && c.photo) { old.src ??= el.src; el.src = new URL(c.photo, base).href; }
      if (c.type === 'texto') { old.html ??= el.innerHTML; el.innerText = c.text; }
      if (c.type === 'nuevo') { // como adorno, sin tocar la estructura: así los demás cambios se siguen encontrando
        host.classList.add('rv-new');
        host.dataset.rvNew = c.text;
      }
    });
  };
  const shrink = file => new Promise((ok, ko) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = make('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) }), x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height); // PNG transparente: fondo blanco, no negro
      x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', .8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(); };
    img.src = url;
  });
  const readPhoto = async input => {
    if (!input.files[0]) return '';
    try { return await shrink(input.files[0]); } catch { alert('No se puede abrir esa foto. Prueba con otra (JPG o PNG).'); return null; }
  };

  /* ---------- Botón «Editar», aviso y ventana ---------- */
  const ui = make('div', { className: 'rv' });
  ui.innerHTML = '<button class="rv-tab" type="button">Editar</button><div class="rv-bar" role="status" hidden></div>';
  const tab = $('.rv-tab', ui), bar = $('.rv-bar', ui);
  const box = make('dialog', { className: 'cart rv-dialog' });
  box.setAttribute('aria-labelledby', 'rv-h');
  box.innerHTML = `<div class="cart-head"><h2 class="anton" id="rv-h">¿Qué cambiamos?</h2><button class="cart-x" type="button" data-close aria-label="Cerrar">×</button></div>
    <p class="rv-quote"></p>
    <form><fieldset class="rv-types"><legend>Elige una opción</legend></fieldset>
      <div class="field" data-photo><label for="rv-f">Tu foto</label><input id="rv-f" type="file" accept="image/*"></div>
      <div class="field" data-text><label for="rv-c"></label><textarea id="rv-c" rows="4"></textarea></div>
      <button class="btn btn-go" type="submit">Guardar</button></form>`;
  document.body.append(ui, box);
  if (!key) tab.hidden = true;
  box.addEventListener('click', e => { if (e.target === box) e.stopPropagation(); }); // tocar fuera no borra lo escrito
  // con una ventana abierta lo de fuera no se puede tocar: el botón se muda dentro
  new MutationObserver(() => {
    const top = [...document.querySelectorAll('dialog[open]')].filter(d => d !== box).pop() || document.body;
    if (ui.parentElement !== top) top.append(ui);
  }).observe(document.body, { subtree: true, attributeFilter: ['open'] });

  let on = false, target = null, hover = null, timer;
  const say = (text, action) => {
    clearTimeout(timer);
    bar.hidden = !text;
    bar.replaceChildren(make('span', { textContent: text }), ...(action ? [action] : []));
  };
  const setHover = el => { hover?.classList.remove('rv-hover'); hover = el; hover?.classList.add('rv-hover'); };
  const mode = v => {
    on = v;
    tab.hidden = v;
    document.documentElement.classList.toggle('rv-on', v);
    setHover(null);
    say(v ? 'Toca un texto o una foto' : '', v && make('button', { type: 'button', textContent: 'Salir', onclick: () => { mode(false); tab.focus(); } }));
  };
  tab.addEventListener('click', () => mode(true));

  const area = $('#rv-c', box), file = $('#rv-f', box);
  const ASK = { texto: 'Escribe cómo quieres que quede', nuevo: '¿Qué texto añadimos aquí?', nota: '¿Qué está mal o qué cambiarías?', foto: '¿Algo que aclarar? (opcional)' };
  const pick = type => {
    const before = target.type;
    target.type = type;
    $('[data-photo]', box).hidden = type !== 'foto';
    file.required = type === 'foto';
    area.required = type !== 'foto';
    $('label[for=rv-c]', box).textContent = ASK[type];
    // el texto actual sale ya escrito para corregirlo encima
    if (type === 'texto') area.value = target.now; else if (before === 'texto') area.value = '';
  };
  const open = el => {
    const types = [...(el.matches('img') ? ['foto'] : isText(el) ? ['texto'] : []), 'nuevo', 'nota'];
    target = { page: here, where: describe(el), sel: selector(el), now: types[0] === 'texto' ? rawText(el) : '' };
    $('.rv-quote', box).textContent = target.where;
    const set = $('.rv-types', box);
    set.replaceChildren(set.firstElementChild, ...types.map((t, i) => {
      const l = make('label');
      l.append(make('input', { type: 'radio', name: 'tipo', value: t, checked: !i, onchange: () => pick(t) }), t === 'nota' ? 'Decir qué falla' : TYPES[t]);
      return l;
    }));
    area.value = file.value = '';
    pick(types[0]);
    box.showModal();
    if (types[0] !== 'foto') area.focus();
  };

  // Mientras se elige, la web no reacciona (ni enlaces, ni botones, ni desplegables)
  const mine = e => !on || e.target.closest?.('.rv, .rv-dialog');
  const real = e => e.target.closest('svg') || e.target;
  ['mousedown', 'mouseup', 'dblclick'].forEach(t => window.addEventListener(t, e => { if (!mine(e)) { e.preventDefault(); e.stopPropagation(); } }, true));
  window.addEventListener('mouseover', e => { if (on) setHover(mine(e) ? null : real(e)); }, true);
  window.addEventListener('keydown', e => { if (on && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); mode(false); tab.focus(); } }, true);
  window.addEventListener('click', e => {
    if (mine(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const el = real(e);
    mode(false);
    open(el);
  }, true);

  $('form', box).addEventListener('submit', async e => {
    e.preventDefault();
    const { now, ...c } = target, text = area.value.trim();
    if (c.type === 'texto' && text === now) return box.close(); // no ha cambiado nada
    if (c.type === 'foto') { c.photo = await readPhoto(file); if (!c.photo) return; } else if (!text) return;
    const send = $('[type=submit]', box);
    send.disabled = true;
    const ok = await push('guardar', { ...c, text, ...(c.type === 'texto' && { old: now }) });
    send.disabled = false;
    if (!ok) return;
    box.close();
    say('Guardado', make('a', { href: new URL('sugerencias/', base).href, textContent: 'Ver todo' }));
    timer = setTimeout(() => say(''), 7000);
  });

  /* ---------- Página «Sugerencias»: la lista común y las respuestas ---------- */
  const listEl = $('[data-rv-list]'), menu = $('.rv-menu');
  const head = c => `${TYPES[c.type]} · ${c.tema || `${PAGES[c.page] ?? c.page} · ${c.where}`}`;
  const when = t => new Date(t * 1000).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const newest = () => Math.max(0, ...list.flatMap(c => [c, ...c.resp]).filter(x => x.de !== yo).map(x => x.fecha));
  let seenAt = +store('revision-visto') || 0;
  const isNew = x => x.de !== yo && x.fecha > seenAt;
  const button = (text, onclick, cls = '') => make('button', { type: 'button', textContent: text, className: cls, onclick });
  const card = c => {
    const li = make('li', { className: c.hecho ? 'rv-ok' : '' }), row = make('div');
    li.append(make('small', { textContent: `${who(c.de)} · ${when(c.fecha)}${isNew(c) ? ' · Nuevo' : ''}${c.hecho ? ' · ✓ Hecho' : ''}` }), make('b', { textContent: head(c) }));
    if (c.old) li.append(make('p', { className: 'rv-old', textContent: 'Antes: ' + c.old }));
    if (c.photo) li.append(make('img', { src: new URL(c.photo, base).href, alt: 'Foto propuesta', loading: 'lazy' }));
    if (c.text) li.append(make('p', { className: 'rv-text', textContent: c.text }));
    c.resp.forEach(r => {
      const p = make('p', { className: 'rv-resp' });
      p.append(make('small', { textContent: `${who(r.de)} · ${when(r.fecha)}${isNew(r) ? ' · Nuevo' : ''}` }), r.text);
      li.append(p);
    });
    // un solo cuadro para contestar o corregir lo propio
    const form = make('form', { hidden: true }), field = make('div', { className: 'field' }), text = make('textarea', { rows: 3, required: true });
    let accion;
    const ask = (a, label, value) => { accion = a; text.setAttribute('aria-label', label); text.value = value; form.hidden = false; text.focus(); };
    field.append(text);
    form.append(field, make('button', { type: 'submit', textContent: 'Guardar' }), button('Cancelar', () => { form.hidden = true; text.value = ''; }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const v = text.value.trim();
      if (!v) return;
      form.hidden = true;
      if (await push(accion, { id: c.id, text: v })) return;
      form.hidden = false;
    });
    row.append(button('Responder', () => ask('responder', 'Tu respuesta', '')));
    if (!c.tema) row.append(make('a', { href: new URL(c.page + '?ver=' + c.id, base).href, textContent: 'Ver en la web' }));
    if (c.de === yo) row.append(button('Corregir', () => ask('editar', 'Corregir', c.text)), button('Borrar', () => { if (confirm('¿Borrar esto y sus respuestas?')) push('borrar', { id: c.id }); }, 'rv-del'));
    if (yo === 'web') row.append(button(c.hecho ? 'Reabrir' : 'Marcar hecho', () => push('hecho', { id: c.id, hecho: !c.hecho })));
    li.append(row, form);
    return li;
  };
  const render = () => {
    if (!listEl) return;
    const todo = list.filter(c => !c.hecho).length;
    $('[data-rv-count]').textContent = list.length ? `(${todo} por hacer)` : '';
    $('[data-rv-empty]').hidden = !!list.length;
    // lo pendiente primero, y dentro lo último arriba
    listEl.replaceChildren(...[...list].sort((a, b) => a.hecho - b.hecho || b.fecha - a.fecha).map(card));
    if (newest() > seenAt) store('revision-visto', newest()); // «Nuevo» se ve hasta que se cambia de página
  };
  const busy = () => listEl && $('form:not([hidden])', listEl); // no pisar una respuesta a medio escribir
  const refresh = force => {
    const now = JSON.stringify(list);
    if (now === last || (!force && busy())) return;
    last = now;
    apply();
    render();
    const n = list.flatMap(c => [c, ...c.resp]).filter(isNew).length;
    menu.textContent = 'Sugerencias' + (n && !listEl ? ` (${n})` : '');
  };
  if (listEl) {
    const form = $('[data-rv-form]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = form.elements, text = f.texto.value.trim(), send = $('[type=submit]', form);
      if (!text || send.disabled) return;
      send.disabled = true;
      const photo = await readPhoto(f.foto);
      if (photo !== null && await push('guardar', { type: 'nota', page: 'sugerencias/', tema: f.tema.value, text, ...(photo && { photo }) })) {
        f.texto.value = f.foto.value = '';
        say('Guardado');
        timer = setTimeout(() => say(''), 4000);
      }
      send.disabled = false;
    });
  }

  const start = async () => {
    if (!key) return say('Para editar, abre el enlace que te han mandado');
    try { await call('leer'); } catch (e) {
      tab.hidden = true;
      return say(e instanceof TypeError ? 'Sin conexión: recarga la página' : e.message);
    }
    refresh(true);
    // «Ver en la web»: lleva al sitio cambiado
    const id = new URLSearchParams(location.search).get('ver'), seen = id && list.find(c => c.id === id), el = seen && find(seen);
    if (el) {
      const d = el.closest('dialog');
      if (d && !d.open) d.showModal();
      setTimeout(() => el.scrollIntoView({ block: 'center' }), 300);
    }
    if (seen) say(short(`${TYPES[seen.type]}: ${seen.text || 'foto'}`, 60), button('Cerrar', () => say('')));
    // lo que escriba el otro aparece solo
    const poll = () => { if (!document.hidden && !on && !box.open) call('leer').then(() => refresh()).catch(() => {}); };
    setInterval(poll, 15000);
    document.addEventListener('visibilitychange', poll);
  };
  start();
})();
