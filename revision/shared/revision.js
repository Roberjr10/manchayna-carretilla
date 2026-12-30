/* Solo en la copia de revisión, para el dueño del restaurante: toca cualquier parte y cambia el texto, la foto,
   añade un texto o dice qué falla. Ve el cambio en la página y lo envía todo junto desde «Sugerencias».
   Sin servidor: la lista vive en este navegador hasta que la envía. */
(() => {
  const KEY = 'manchayna-revision';
  const base = new URL('../', document.currentScript.src); // carpeta revision/
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  // ponytail: localStorage (~5 MB, unas 20 fotos reducidas); IndexedDB si algún día no basta
  const save = list => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch {
      alert('No se ha podido guardar: no queda sitio en este navegador. Envía lo que llevas, bórralo de la lista y sigue.');
      return false;
    }
  };
  // cambiar dos veces lo mismo no crea dos entradas; se conserva el original
  const push = c => {
    const list = load(), i = c.sel && c.type !== 'nota' ? list.findIndex(x => x.sel === c.sel && x.page === c.page && x.type === c.type) : -1;
    if (i < 0) return save([...list, { id: Date.now().toString(36), ...c }]);
    list[i] = { ...list[i], ...c, old: list[i].old, where: list[i].where };
    return save(list);
  };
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
  const apply = () => load().filter(c => c.page === here).forEach(c => {
    const el = find(c);
    if (!el) return;
    el.classList.add('rv-done');
    if (c.type === 'foto') { el.removeAttribute('srcset'); el.src = c.photo; }
    if (c.type === 'texto') el.innerText = c.text;
    if (c.type === 'nuevo') { // como adorno, sin tocar la estructura: así los demás cambios se siguen encontrando
      const host = el.matches('img, svg, br, hr, ' + FIELD) ? el.parentElement : el;
      host.classList.add('rv-new');
      host.dataset.rvNew = c.text;
    }
  });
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
    if (!push({ ...c, text, ...(c.type === 'texto' && { old: now }) })) return;
    box.close();
    apply();
    render();
    say(`Guardado. Llevas ${load().length}`, make('a', { href: new URL('sugerencias/', base).href, textContent: 'Ver y enviar' }));
    timer = setTimeout(() => say(''), 7000);
  });

  /* ---------- Página «Sugerencias» ---------- */
  const listEl = $('[data-rv-list]');
  const title = c => c.tema ? `Sugerencia · ${c.tema}` : `${PAGES[c.page] ?? c.page} · ${c.where}`;
  const parts = c => [
    c.type === 'texto' ? `Antes: ${c.old}\nAhora: ${c.text}` : c.type === 'nuevo' ? `Texto nuevo: ${c.text}` : c.text,
    c.photo ? '(lleva foto)' : ''
  ].filter(Boolean).join('\n');
  const head = c => c.tema ? title(c) : `${TYPES[c.type || 'nota']} · ${title(c)}`;
  const name = n => `Revisión de la web de Manchayna (${n})`;
  const message = () => { const l = load(); return [name(l.length), ...l.map((c, i) => `${i + 1}. [${head(c)}]\n${parts(c)}`)].join('\n\n'); };
  // con fotos, WhatsApp no admite todo en un enlace: va un único archivo con textos y fotos
  const report = () => {
    const l = load();
    return new File([`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${name(l.length)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:720px;margin:auto;padding:20px}li{margin:0 0 28px}p{white-space:pre-wrap;margin:6px 0}img{max-width:100%;border-radius:8px}</style>
<h1>${name(l.length)}</h1><ol>${l.map(c => `<li><b>${esc(head(c))}</b><p>${esc(parts(c))}</p>${c.photo ? `<img src="${esc(c.photo)}" alt="">` : ''}</li>`).join('')}</ol></html>`],
      'revision-manchayna.html', { type: 'text/html' });
  };
  function render() {
    if (!listEl) return;
    const list = load();
    $('[data-rv-count]').textContent = list.length ? `(${list.length})` : '';
    $('[data-rv-empty]').hidden = !!list.length;
    $('[data-rv-send]').hidden = !list.length;
    listEl.replaceChildren(...list.map(c => {
      const li = make('li'), row = make('div'), field = make('div', { className: 'field' });
      const text = make('textarea', { value: c.text, rows: 3 });
      text.setAttribute('aria-label', 'Editar: ' + head(c));
      text.addEventListener('input', () => save(load().map(x => x.id === c.id ? { ...x, text: text.value } : x)));
      field.append(text);
      if (!c.tema) row.append(make('a', { href: new URL(c.page + '?ver=' + c.id, base).href, textContent: 'Ver en la web' }));
      row.append(make('button', { type: 'button', textContent: 'Borrar', onclick: () => {
        if (!confirm('¿Borrar este cambio?')) return;
        save(load().filter(x => x.id !== c.id));
        c.page === here ? location.reload() : render();
      } }));
      li.append(make('b', { textContent: head(c) }));
      if (c.old) li.append(make('p', { className: 'rv-old', textContent: 'Antes: ' + c.old }));
      if (c.photo) li.append(make('img', { src: c.photo, alt: 'Foto propuesta' }));
      li.append(field, row);
      return li;
    }));
  }
  if (listEl) {
    const form = $('[data-rv-form]'), status = $('[data-rv-status]');
    const addForm = async () => {
      const text = form.elements.texto.value.trim();
      if (!text) return;
      const photo = await readPhoto(form.elements.foto);
      if (photo === null || !push({ type: 'nota', tema: form.elements.tema.value, text, ...(photo && { photo }) })) return;
      form.elements.texto.value = form.elements.foto.value = '';
      render();
    };
    form.addEventListener('submit', e => { e.preventDefault(); addForm(); });
    const copy = async () => { try { await navigator.clipboard.writeText(message()); return true; } catch { return false; } };
    $('[data-rv-wa]').addEventListener('click', async () => {
      if (form.elements.texto.value.trim()) {
        status.textContent = 'Tienes una sugerencia a medio escribir: pulsa «Añadir a la lista» o bórrala antes de enviar.';
        return form.elements.texto.focus();
      }
      if (!load().some(c => c.photo)) {
        window.open('https://wa.me/?text=' + encodeURIComponent(message()), '_blank', 'noopener');
        status.textContent = 'Elige en WhatsApp el chat de quien te hace la web y pulsa enviar.';
        if (await copy()) status.textContent += ' Si el texto no aparece, pégalo: también lo hemos copiado.';
        return;
      }
      const f = report();
      if (navigator.canShare?.({ files: [f] })) {
        try {
          await navigator.share({ files: [f] });
          status.textContent = 'Listo, si lo has enviado ya no tienes que hacer nada más.';
          return;
        } catch (err) { if (err.name === 'AbortError') return; }
      }
      const a = make('a', { href: URL.createObjectURL(f), download: f.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      status.textContent = 'Se ha descargado el archivo «revision-manchayna.html», con los textos y las fotos. Adjúntalo en el chat de quien te hace la web.';
    });
    $('[data-rv-copy]').addEventListener('click', async () => {
      status.textContent = await copy() ? 'Textos copiados (las fotos no se copian). Pégalos en el chat o en un correo.' : 'No se ha podido copiar. Usa el botón «Enviar».';
    });
    render();
  }

  apply();
  // «Ver en la web»: lleva al sitio cambiado
  const id = new URLSearchParams(location.search).get('ver');
  const seen = id && load().find(c => c.id === id), el = seen && find(seen);
  if (el) {
    const d = el.closest('dialog');
    if (d && !d.open) d.showModal();
    setTimeout(() => el.scrollIntoView({ block: 'center' }), 300);
  }
  if (seen) say(short(`${TYPES[seen.type || 'nota']}: ${seen.text || 'foto'}`, 60), make('button', { type: 'button', textContent: 'Cerrar', onclick: () => say('') }));
})();
