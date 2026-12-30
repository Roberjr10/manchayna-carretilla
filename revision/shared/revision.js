/* Solo en la copia de revisión: comentar cualquier parte de la web y juntarlo todo en «Sugerencias».
   Sin servidor: la lista vive en este navegador hasta que el cliente la envía por WhatsApp. */
(() => {
  const KEY = 'manchayna-revision';
  const base = new URL('../', document.currentScript.src); // carpeta revision/
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  let warned = false;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = list => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch {
      if (!warned) alert('Este navegador no deja guardar los comentarios. Prueba sin modo privado o con otro navegador.');
      warned = true;
      return false;
    }
  };
  const push = c => save([...load(), { id: Date.now().toString(36), ...c }]);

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
  const describe = el => {
    const dish = el.closest('.item')?.dataset.name;
    const zone = el.closest('dialog, section, footer, header');
    const place = dish || (zone?.matches('header') ? 'Cabecera' : zone?.matches('footer') ? 'Pie de página' : short($('h1, h2, h3', zone || document)?.innerText || '', 40));
    const label = el.labels?.[0]?.innerText;
    const what = label ? 'Casilla: ' + label : el.matches('img') ? `Foto${el.alt ? ': ' + el.alt : ''}` : short(el.innerText || el.getAttribute('aria-label') || '');
    return [place, what && what !== place ? `«${what}»` : ''].filter(Boolean).join(' · ') || 'Esta zona';
  };
  const PAGES = { '': 'Inicio', 'carta/': 'Carta', 'crea-tu-burger/': 'Monta tu burger', 'aviso-legal/': 'Aviso legal', 'privacidad/': 'Privacidad', 'cookies/': 'Cookies', 'sugerencias/': 'Sugerencias' };
  const here = location.href.split(/[?#]/)[0].replace(base.href, '').replace('index.html', '');

  /* ---------- Botón «Comentar», aviso y ventana ---------- */
  const ui = make('div', { className: 'rv' });
  ui.innerHTML = `<button class="rv-tab" type="button">Comentar</button>
    <div class="rv-bar" role="status" hidden><span></span></div>`;
  document.body.append(ui);
  const tab = $('.rv-tab', ui), bar = $('.rv-bar', ui);
  // con una ventana abierta lo de fuera no se puede tocar: el botón se muda dentro
  const box = make('dialog', { className: 'cart rv-dialog' });
  box.setAttribute('aria-labelledby', 'rv-h');
  box.innerHTML = `<div class="cart-head"><h2 class="anton" id="rv-h">Tu comentario</h2><button class="cart-x" type="button" data-close aria-label="Cerrar">×</button></div>
    <p class="rv-quote"></p>
    <form><div class="field"><label for="rv-c">¿Qué quieres cambiar aquí?</label><textarea id="rv-c" rows="4" required></textarea></div>
    <button class="btn btn-go" type="submit">Guardar comentario</button></form>`;
  document.body.append(box);
  box.addEventListener('click', e => { if (e.target === box) e.stopPropagation(); }); // tocar fuera no borra lo escrito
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
    say(v ? 'Toca lo que quieras cambiar' : '', v && make('button', { type: 'button', textContent: 'Salir', onclick: () => { mode(false); tab.focus(); } }));
  };
  tab.addEventListener('click', () => mode(true));

  // Mientras se elige, la web no reacciona (ni enlaces, ni botones, ni desplegables)
  const mine = e => !on || e.target.closest?.('.rv, .rv-dialog');
  ['mousedown', 'mouseup', 'dblclick'].forEach(t => window.addEventListener(t, e => { if (!mine(e)) { e.preventDefault(); e.stopPropagation(); } }, true));
  window.addEventListener('mouseover', e => { if (on) setHover(mine(e) ? null : e.target); }, true);
  window.addEventListener('keydown', e => { if (on && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); mode(false); tab.focus(); } }, true);
  window.addEventListener('click', e => {
    if (mine(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.target;
    mode(false);
    target = { page: here, where: describe(el), sel: selector(el) };
    $('.rv-quote', box).textContent = target.where;
    box.showModal();
    $('textarea', box).focus();
  }, true);

  $('form', box).addEventListener('submit', e => {
    e.preventDefault();
    const t = $('textarea', box);
    if (!t.value.trim()) return;
    if (!push({ ...target, text: t.value.trim() })) return;
    t.value = '';
    box.close();
    mark();
    render();
    const n = load().length;
    say(`Guardado. Llevas ${n}`, make('a', { href: new URL('sugerencias/', base).href, textContent: 'Ver y enviar' }));
    timer = setTimeout(() => say(''), 7000);
  });

  const find = c => { try { return c.sel && $(c.sel); } catch { return null; } };
  const mark = () => {
    document.querySelectorAll('.rv-done').forEach(n => n.classList.remove('rv-done'));
    load().filter(c => c.page === here).forEach(c => find(c)?.classList.add('rv-done'));
  };

  /* ---------- Página «Sugerencias» ---------- */
  const listEl = $('[data-rv-list]');
  const title = c => c.tema ? `Sugerencia · ${c.tema}` : `${PAGES[c.page] ?? c.page} · ${c.where}`;
  const message = () => {
    const list = load();
    return [`Cambios para la web de Manchayna (${list.length})`, ...list.map((c, i) => `${i + 1}. [${title(c)}]\n${c.text}`)].join('\n\n');
  };
  function render() {
    if (!listEl) return;
    const list = load();
    $('[data-rv-count]').textContent = list.length ? `(${list.length})` : '';
    $('[data-rv-empty]').hidden = !!list.length;
    $('[data-rv-send]').hidden = !list.length;
    listEl.replaceChildren(...list.map(c => {
      const li = make('li'), row = make('div'), area = make('textarea', { value: c.text, rows: 3 });
      const field = make('div', { className: 'field' });
      area.setAttribute('aria-label', 'Editar: ' + title(c));
      area.addEventListener('input', () => save(load().map(x => x.id === c.id ? { ...x, text: area.value } : x)));
      field.append(area);
      if (!c.tema) row.append(make('a', { href: new URL(c.page + '?ver=' + c.id, base).href, textContent: 'Ver en la web' }));
      row.append(make('button', { type: 'button', textContent: 'Borrar', onclick: () => {
        if (confirm('¿Borrar este comentario?')) { save(load().filter(x => x.id !== c.id)); render(); mark(); }
      } }));
      li.append(make('b', { textContent: title(c) }), field, row);
      return li;
    }));
  }
  if (listEl) {
    const form = $('[data-rv-form]'), status = $('[data-rv-status]');
    const addForm = () => {
      const text = form.elements.texto.value.trim();
      if (!text || !push({ tema: form.elements.tema.value, text })) return false;
      form.elements.texto.value = '';
      render();
      return true;
    };
    form.addEventListener('submit', e => { e.preventDefault(); if (addForm()) form.elements.texto.focus(); });
    const copy = async () => { try { await navigator.clipboard.writeText(message()); return true; } catch { return false; } };
    // lo que quede a medio escribir también se envía
    $('[data-rv-wa]').addEventListener('click', e => {
      addForm();
      e.currentTarget.href = 'https://wa.me/?text=' + encodeURIComponent(message());
      const how = 'Elige en WhatsApp el chat de quien te hace la web y pulsa enviar.';
      status.textContent = how;
      copy().then(ok => { if (ok) status.textContent = how + ' Si el texto no aparece, pégalo: también lo hemos copiado.'; });
    });
    $('[data-rv-copy]').addEventListener('click', async () => {
      addForm();
      status.textContent = await copy() ? 'Lista copiada. Pégala en el chat o en un correo.' : 'No se ha podido copiar. Usa «Enviar por WhatsApp».';
    });
    render();
  }

  mark();
  // «Ver en la web»: lleva al sitio comentado
  const id = new URLSearchParams(location.search).get('ver');
  const seen = id && load().find(c => c.id === id), el = seen && find(seen);
  if (el) {
    const d = el.closest('dialog');
    if (d && !d.open) d.showModal();
    setTimeout(() => el.scrollIntoView({ block: 'center' }), 300);
  }
  if (seen) say(short(seen.text, 60), make('button', { type: 'button', textContent: 'Cerrar', onclick: () => say('') }));
})();
