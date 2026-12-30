/* Comportamiento común de las tres propuestas.
   Todo se activa con atributos data-* en el HTML; si un atributo no está, esa parte no hace nada. */
(() => {
  const M = window.MANCHAYNA;
  // Chrome en iPhone: al encoger su barra desplaza todo lo fijo (WebKit 297779). Con esta clase desliza <body> y la barra no se encoge
  if (/CriOS/.test(navigator.userAgent)) document.documentElement.classList.add('crios');
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const num = p => parseFloat(p.replace(/[^\d,]/g, '').replace(',', '.'));
  const eur = n => n.toFixed(2).replace('.', ',') + ' €';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const wa = text => M.wa + '?text=' + encodeURIComponent(text);
  // se recorre cada vez: la carta puede crecer en caliente (burgers del configurador)
  const byName = n => MENU_DATA.flatMap(c => c.items).find(i => i.name === n);
  const body = document.body;
  const cartMode = body.dataset.mode === 'cart';
  const showOrigin = 'origins' in body.dataset;
  const TAGS = { nuevo: 'Nueva', veggie: 'Veggie', picante: 'Picante' };

  /* ---------- Analítica sin cookies (Umami) ---------- */
  // data-domains: solo cuenta en manchayna.es (ni en local ni en github.io)
  if (M.umamiId) {
    const s = document.createElement('script');
    s.defer = true;
    s.src = 'https://cloud.umami.is/script.js';
    s.dataset.websiteId = M.umamiId;
    s.dataset.domains = 'manchayna.es';
    document.head.append(s);
  }
  const track = (name, data) => window.umami?.track(name, data);

  /* ---------- Carta ---------- */
  const item = i => {
    const badges = (i.tags || []).filter(t => TAGS[t]).map(t => `<span class="badge b-${t}">${TAGS[t]}</span>`).join('');
    const origin = showOrigin && i.origin ? `<span class="origin">${i.origin}</span>` : '';
    const action = cartMode
      ? `<span class="buy"><button class="less" type="button" data-dec="${esc(i.name)}" aria-label="Quitar un ${esc(i.name)}">−</button><b></b><button class="add" type="button" data-add="${esc(i.name)}" aria-label="Añadir ${esc(i.name)} al pedido">+<span class="add-txt">Añadir</span></button></span>`
      : `<a class="add" data-wa="${esc(i.name)}" href="#" aria-label="Pedir ${esc(i.name)} por WhatsApp">Pedir</a>`;
    return `<article class="item${i.image ? ' has-img' : ''}" data-name="${esc(i.name)}" data-tags="${(i.tags || []).join(' ')}">
      ${i.image ? `<div class="item-img"><img src="${i.image}" alt="${esc(i.name)}" loading="lazy"></div>` : ''}
      <div class="item-body">
        <div class="item-head">${origin}<h3>${esc(i.name)}</h3>${badges}</div>
        <p>${esc(i.desc)}</p>
        <div class="item-foot"><span class="price">${eur(num(i.price))}</span>${action}</div>
      </div>
    </article>`;
  };

  $$('[data-featured]').forEach(el => {
    el.innerHTML = el.dataset.featured.split('|').map(byName).filter(Boolean).map(item).join('');
  });

  const menu = document.querySelector('[data-menu]');
  if (menu) {
    menu.innerHTML = MENU_DATA.filter(c => !c.hidden).map(c => `
      <section class="cat" id="${c.id}" aria-labelledby="h-${c.id}">
        <h2 id="h-${c.id}">${c.name}</h2>
        ${c.note ? `<p class="cat-note">${c.note}</p>` : ''}
        <div class="items">${c.items.map(item).join('')}</div>
      </section>`).join('');

    const nav = document.querySelector('[data-catnav]');
    if (nav) {
      nav.innerHTML = MENU_DATA.filter(c => !c.hidden).map(c => `<a href="#${c.id}">${c.name}</a>`).join('');
      const links = $$('a', nav);
      const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(l => {
          const on = l.hash === '#' + e.target.id;
          l.classList.toggle('on', on);
          on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
          if (on) nav.scrollTo({ left: l.offsetLeft - nav.clientWidth / 2 + l.offsetWidth / 2, behavior: 'smooth' });
        });
      }), { rootMargin: '-40% 0px -55% 0px' });
      $$('.cat', menu).forEach(s => io.observe(s));
    }
  }

  /* ---------- Filtros por antojo ---------- */
  $$('[data-filters]').forEach(bar => bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('button', bar).forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.f;
    $$('.item').forEach(it => { it.hidden = f !== 'all' && !it.dataset.tags.split(' ').includes(f); });
    $$('.cat').forEach(c => { c.hidden = !c.querySelector('.item:not([hidden])'); });
  }));

  /* ---------- Enlaces ---------- */
  $$('[data-wa]').forEach(a => {
    a.href = wa(a.dataset.wa ? `¡Hola Manchayna! Quiero pedir: ${a.dataset.wa}.` : '¡Hola Manchayna! Quiero hacer un pedido.');
    a.target = '_blank';
    a.rel = 'noopener';
  });
  $$('[data-tel]').forEach(a => { a.href = 'tel:' + M.tel; });
  $$('[data-maps]').forEach(a => { a.href = M.maps; a.target = '_blank'; a.rel = 'noopener'; });
  $$('[data-review]').forEach(a => { a.href = M.reviewUrl || M.maps; });
  $$('[data-review-list]').forEach(list => {
    list.hidden = !M.reviews.length;
    list.innerHTML = M.reviews.map(r => `<blockquote class="review">
      <span class="stars" aria-label="${r.stars} de 5 estrellas">${'★'.repeat(r.stars)}</span>
      <p>«${esc(r.text)}»</p><cite>${esc(r.author)} · Google</cite></blockquote>`).join('');
  });
  // El mapa de Google se carga solo cuando el visitante lo pide (privacidad: cookies de Google)
  $$('[data-map]').forEach(box => box.querySelector('button').addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.className = 'map';
    f.title = 'Mapa: Manchayna en Fuente el Saz de Jarama';
    f.src = M.mapEmbed;
    box.replaceWith(f);
    f.focus();
  }));

  /* ---------- Abierto / cerrado ---------- */
  const hh = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  // Siempre hora del local (Madrid), aunque el móvil del cliente esté en otra zona horaria
  const madrid = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Madrid', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { date: `${p.year}-${p.month}-${p.day}`, mins: p.hour * 60 + +p.minute,
      day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
  };
  const { mins, day: weekday } = madrid();
  const openDay = M.days.includes(weekday);
  const now = openDay && M.slots.find(([a, b]) => mins >= a && mins < b);
  const next = openDay && M.slots.find(([a]) => mins < a);
  const status = now ? `<b>Abierto</b><span class="more"> · hasta las ${hh(now[1])}</span>` : `<b>Cerrado</b><span class="more"> · ${next ? `abre a las ${hh(next[0])}` : 'abrimos mié–dom'}</span>`;
  $$('[data-open]').forEach(el => { el.innerHTML = `<i class="dot${now ? ' on' : ''}" aria-hidden="true"></i>${status}`; });
  $$('[data-closed-note]').forEach(el => { el.hidden = !!now; });   // aviso dentro del pedido
  $$('[data-today]').forEach(el => {
    el.textContent = openDay ? `Hoy: ${M.slots.map(([a, b]) => `${hh(a)}–${hh(b)}`).join(' y ')}` : 'Hoy cerrado · abrimos de miércoles a domingo';
  });

  /* ---------- Menú móvil ---------- */
  const toggle = document.querySelector('[data-nav-toggle]');
  const setNav = open => { body.classList.toggle('nav-open', open); toggle?.setAttribute('aria-expanded', open); };
  toggle?.addEventListener('click', () => setNav(!body.classList.contains('nav-open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });
  // tocar fuera del menú lo cierra
  document.addEventListener('click', e => {
    if (body.classList.contains('nav-open') && !e.target.closest('.site-nav, [data-nav-toggle]')) setNav(false);
  });
  $$('.site-nav a').forEach(a => a.addEventListener('click', () => setNav(false)));

  /* ---------- Pedido (solo data-mode="cart") ---------- */
  const cart = new Map();
  try { JSON.parse(sessionStorage.getItem('manchayna-cart') || '[]').forEach(([k, v]) => byName(k) && cart.set(k, v)); } catch {}
  // si un plato guardado ya no existe (sesión caducada), se descarta en vez de romper el pedido
  const lines = () => [...cart].map(([n, q]) => [byName(n), q]).filter(([i]) => i);
  const total = () => lines().reduce((a, [i, q]) => a + num(i.price) * q, 0);

  /* ---------- Ventana de bebidas: sale al añadir una burger ---------- */
  const catItems = id => MENU_DATA.find(c => c.id === id)?.items || [];
  const isBurger = i => ['hamburguesas', 'pulled', 'custom'].some(id => catItems(id).includes(i));
  const hasDrink = () => lines().some(([i]) => ['bebidas', 'batidos'].some(id => catItems(id).includes(i)));
  // Sale con cada burger. Se recuerda que ya se ofreció para que el carrito no insista con el batido (al vaciarlo se olvida)
  const ASKED = 'manchayna-bebida';
  let asked = false;
  try { asked = !!sessionStorage.getItem(ASKED); } catch {}
  const setAsked = v => { asked = v; try { v ? sessionStorage.setItem(ASKED, '1') : sessionStorage.removeItem(ASKED); } catch {} };
  // «Seguir pidiendo»: en la carta cierra la ventana; desde el inicio o el configurador lleva a la carta
  const cartaUrl = document.querySelector('.cat') ? '' : document.querySelector('.site-nav a[href$="carta/"]')?.href;
  const keepBtn = cartaUrl ? `<a class="btn btn-alt" href="${esc(cartaUrl)}" data-keep>Seguir pidiendo</a>`
    : '<button class="btn btn-alt" type="button" data-close data-keep>Seguir pidiendo</button>';
  const drinks = document.createElement('dialog');
  if (body.dataset.mode === 'cart') {
    const buy = i => `<span class="buy"><button class="less" type="button" data-dec="${esc(i.name)}" aria-label="Quitar un ${esc(i.name)}">−</button><b aria-live="polite"></b><button class="add" type="button" data-add="${esc(i.name)}" aria-label="Añadir ${esc(i.name)} al pedido">+</button></span>`;
    const row = i => `<li><span>${esc(i.name)}</span><i class="price">${eur(num(i.price))}</i>
      ${buy(i)}</li>`;
    drinks.className = 'cart drinks';
    drinks.setAttribute('aria-labelledby', 'h-bebida');
    drinks.innerHTML = `<div class="cart-head"><h2 class="anton" id="h-bebida">¿Algo para beber?</h2><button class="cart-x" type="button" data-close aria-label="Cerrar">×</button></div>
      <p class="drinks-lead"><b>✓ Tu burger ya está en el pedido</b>, con sus patatas incluidas.</p>
      <ul class="drinks-list">${catItems('bebidas').map(row).join('')}<li class="drinks-note">Cerveza: solo mayores de 18 años.</li>
        <li class="drinks-more"><details><summary>¿Prefieres un batido?</summary><ul>${catItems('batidos').map(row).join('')}<li class="drinks-note">Los batidos van con agua. ¿Con leche? +0,50 €: dínoslo en «Notas».</li></ul></details></li></ul>
      <div class="drinks-foot">${keepBtn}<button class="btn btn-go" type="button" data-cart-open>Ver mi pedido</button></div>`;
    body.append(drinks);
    document.querySelector('#cart .cart-list').insertAdjacentHTML('afterend', `<div class="cart-upsell" hidden><p id="h-completas">¿Lo completas?</p>
      <ul aria-labelledby="h-completas">${catItems('entrantes').map(i => `<li>
        ${i.image ? `<img src="${esc(i.image)}" alt="" loading="lazy" decoding="async">` : `<p>${esc(i.desc)}</p>`}
        <span>${esc(i.name)}</span>
        <div><i class="price">${eur(num(i.price))}</i>${buy(i)}</div></li>`).join('')}</ul>
      ${catItems('batidos').slice(0, 1).map(i => `<button class="upsell-shake" type="button" data-add="${esc(i.name)}" aria-label="Añadir ${esc(i.name)} al pedido">+ ${esc(i.name)} <b>${eur(num(i.price))}</b></button>`).join('')}
    </div><div class="cart-keep">${keepBtn}</div>`);
  }

  /* ---------- Reparto: pueblo, envío y pedido mínimo ---------- */
  const { min: minHome, towns } = M.delivery;
  $$('[data-towns]').forEach(s => s.insertAdjacentHTML('beforeend', Object.entries(towns).map(([t, p]) =>
    `<option value="${esc(t)}">${esc(t)} · envío ${eur(p)}</option>`).join('')));
  $$('[data-min-note]').forEach(n => { n.textContent = `Pedido mínimo a domicilio: ${minHome} €, sin contar el envío.`; });
  const isHome = form => form.elements.entrega.value === 'A domicilio';
  const shipping = form => isHome(form) ? towns[form.elements.pueblo.value] || 0 : 0;
  const missing = form => isHome(form) ? Math.max(0, Math.round((minHome - total()) * 100) / 100) : 0;
  const renderDelivery = () => $$('[data-order]').forEach(form => {
    const home = isHome(form), ship = shipping(form), lack = missing(form);
    form.querySelectorAll('[data-address]').forEach(d => { d.hidden = !home; });
    form.elements.direccion.required = form.elements.pueblo.required = home;
    const s = form.querySelector('[data-ship]'), w = form.querySelector('[data-min-warn]');
    s.hidden = !ship;
    s.innerHTML = ship ? `<span>Envío a ${esc(form.elements.pueblo.value)}</span><b>${eur(ship)}</b>` : '';
    w.hidden = !lack;
    w.textContent = lack ? `Pedido mínimo a domicilio: ${minHome} €. Te faltan ${eur(lack)}.` : '';
    form.querySelector('[data-cart-total]').textContent = eur(total() + ship);
    form.querySelector('[type=submit]').disabled = lack > 0;
  });

  function renderCart(bump) {
    try { sessionStorage.setItem('manchayna-cart', JSON.stringify([...cart])); } catch {}
    const count = lines().reduce((a, [, q]) => a + q, 0);
    $$('[data-cart-count]').forEach(n => {
      n.textContent = count;
      if (bump) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }
    });
    $$('[data-cart-total]').forEach(n => { n.textContent = eur(total()); });
    $$('[data-cart-summary]').forEach(n => { n.textContent = count ? lines().map(([i, q]) => `${q}× ${i.name}`).join(', ') : 'Añade platos con el botón +'; });
    $$('[data-cart-bar]').forEach(n => n.classList.toggle('is-empty', !count));
    $$('.buy').forEach(n => { // cuántos llevas, en cada plato
      const q = cart.get(n.lastElementChild.dataset.add);
      n.classList.toggle('on', !!q);
      n.querySelector('b').textContent = q || '';
    });
    if (!count) setAsked(false);
    $$('[data-cart-list]').forEach(list => {
      list.innerHTML = count ? lines().map(([i, q]) => `
        <li><span class="l-name">${esc(i.name)}${i.custom ? `<small>${esc(i.desc)}</small>` : ""}</span>
          <span class="qty"><button type="button" data-dec="${esc(i.name)}" aria-label="Quitar un ${esc(i.name)}">−</button><b>${q}</b><button type="button" data-add="${esc(i.name)}" aria-label="Añadir un ${esc(i.name)}">+</button></span>
          <span class="l-price">${eur(num(i.price) * q)}</span></li>`).join('')
        : '<li class="empty">Tu pedido está vacío. Añade algo de la carta.</li>';
    });
    // «¿Lo completas?»: los entrantes siempre; el batido, solo si aún no se ha ofrecido ni pedido bebida
    $$('.cart-upsell').forEach(n => { n.hidden = !count; });
    $$('.upsell-shake').forEach(n => { n.hidden = asked || hasDrink(); });
    $$('.cart-keep [data-keep]').forEach(b => { b.textContent = count ? 'Seguir pidiendo' : 'Ver la carta'; });
    $$('[data-order]').forEach(f => { f.hidden = !count; }); // sin platos no hay nada que rellenar
    renderDelivery();
    if (count) $$('[data-sent]').forEach(n => n.remove()); // nuevo pedido: fuera la confirmación anterior
  }

  // Al volver «atrás» el móvil enseña la página congelada, con el pedido de antes: se recarga con el actual
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

  document.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    const dec = e.target.closest('[data-dec]');
    const rail = e.target.closest('.cart-upsell ul'), railY = rail?.getBoundingClientRect().bottom;
    if (add) {
      if (add.closest('.cart-upsell')) track('Sugerencia añadida', { plato: add.dataset.add });
      cart.set(add.dataset.add, (cart.get(add.dataset.add) || 0) + 1);
      const offer = drinks.isConnected && !add.closest('dialog.cart') && isBurger(byName(add.dataset.add));
      if (offer) setAsked(true);
      renderCart(true);
      add.closest('dialog.zoom')?.close(); // la foto tapa la barra del pedido: se cierra para que se vea que se ha añadido
      if (offer) { drinks.showModal(); drinks.scrollTop = 0; }
    }
    if (dec) {
      const q = cart.get(dec.dataset.dec) - 1;
      q > 0 ? cart.set(dec.dataset.dec, q) : cart.delete(dec.dataset.dec);
      renderCart();
      if (!(q > 0)) dec.closest('.buy')?.lastElementChild.focus({ preventScroll: true }); // el «−» desaparece: no perder el foco
    }
    // la lista de arriba crece o mengua: se compensa para que el botón no se mueva bajo el dedo
    if (rail) rail.closest('dialog').scrollTop += rail.getBoundingClientRect().bottom - railY;
    if (e.target.closest('[data-cart-open]')) {
      e.target.closest('dialog')?.close(); // de la ventana de bebidas se pasa al pedido, sin apilar ventanas
      document.getElementById('cart')?.showModal();
    }
    if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
    if (e.target.tagName === 'DIALOG') e.target.close(); // clic en el fondo
  });

  $$('[data-order]').forEach(form => form.addEventListener('change', renderDelivery));

  document.addEventListener('submit', e => {
    const form = e.target;
    if (form.matches('[data-order]')) {
      e.preventDefault();
      if (missing(form)) return;
      const f = form.elements, home = isHome(form), ship = shipping(form);
      const msg = [
        '¡Hola Manchayna! Quiero hacer este pedido:',
        ...lines().map(([i, q]) => `• ${q} × ${i.name} (${eur(num(i.price) * q)})${i.custom ? `
   ${i.desc}` : ""}`),
        ...(home ? [`Subtotal: ${eur(total())}`, `Envío a ${f.pueblo.value}: ${eur(ship)}`] : []),
        `Total: ${eur(total() + ship)}`,
        `Entrega: ${f.entrega.value}`,
        home ? `Dirección: ${f.direccion.value}, ${f.pueblo.value}` : '',
        `Nombre: ${f.nombre.value}`,
        f.notas.value ? `Notas: ${f.notas.value}` : ''
      ].filter(Boolean).join('\n');
      window.open(wa(msg), '_blank', 'noopener');
      track('Pedido enviado', { total: Math.round(total() + ship), entrega: f.entrega.value });
      // Vaciar para evitar pedidos repetidos; el enlace guarda el mensaje por si WhatsApp no se abrió
      cart.clear();
      form.reset();
      form.dispatchEvent(new Event('change')); // oculta otra vez la dirección
      const sent = document.createElement('p');
      sent.className = 'cart-sent';
      sent.dataset.sent = '';
      sent.setAttribute('role', 'status');
      sent.innerHTML = '<b>¡Pedido listo en WhatsApp!</b> Pulsa «Enviar» en el chat para que nos llegue; te lo confirmamos allí. <a target="_blank" rel="noopener">¿No se ha abierto? Ábrelo otra vez</a>';
      sent.querySelector('a').href = wa(msg);
      form.closest('dialog').querySelector('[data-sent]')?.remove();
      form.closest('dialog').querySelector('.cart-head').after(sent);
      renderCart();
      sent.tabIndex = -1;
      sent.focus({ preventScroll: true }); // el formulario se oculta: el foco y el lector de pantalla van a la confirmación
      form.closest('dialog').scrollTop = 0; // en móvil la hoja está abajo del todo: que se vea la confirmación
    }
    if (form.matches('[data-wa-form]')) {
      e.preventDefault();
      const fields = [...form.elements].filter(el => el.name && el.value && (el.type !== 'radio' || el.checked));
      const msg = [form.dataset.waForm, ...fields.map(el => `${el.labels[0].textContent.trim()}: ${el.value}`)].join('\n');
      window.open(wa(msg), '_blank', 'noopener');
      track('Reserva enviada');
    }
  });

  /* ---------- Zoom de fotos ---------- */
  const zoom = document.createElement('dialog');
  zoom.className = 'zoom';
  zoom.setAttribute('aria-label', 'Foto ampliada');
  zoom.innerHTML = '<button class="zoom-close" data-close aria-label="Cerrar">×</button><div class="zoom-inner"><div class="zoom-ph"><img alt=""></div><div class="zoom-info"></div></div>';
  body.append(zoom);
  const zImg = zoom.querySelector('img');
  const zInfo = zoom.querySelector('.zoom-info');
  const zInner = zoom.querySelector('.zoom-inner');

  // Icono por ingrediente (el primero que coincide gana)
  const ICONS = [
    [/pimiento|ají|brava|pico de gallo|picante/, '🌶️'], [/trufa|setas/, '🍄'], [/aceituna/, '🫒'],
    [/vacuno|carne|costilla/, '🥩'], [/pollo|alitas/, '🍗'], [/pork|panceta|bacon|jamón/, '🥓'],
    [/queso|mozzarella|cheddar|brie/, '🧀'], [/huevo/, '🍳'], [/tomate/, '🍅'], [/lechuga|rúcula/, '🥬'],
    [/cebolla/, '🧅'], [/guacamole/, '🥑'], [/patata/, '🍟'], [/boniato/, '🍠'], [/maíz/, '🌽'],
    [/yuca/, '🥔'], [/taco/, '🌮'], [/bizcocho/, '🍰'], [/leche|nata/, '🥛'], [/canela/, '🌿'],
    [/fruta|frutos/, '🍓'], [/salsa|mayonesa|bbq|sirope/, '🥫']
  ];
  const icon = t => (ICONS.find(([re]) => re.test(t.toLowerCase())) || [, '•'])[1];

  const zoomables = () => $$('.item-img img, [data-zoom]');
  zoomables().forEach(img => {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `Ampliar foto: ${img.alt}`);
  });
  const openZoom = img => {
    const it = img.closest('.item');
    const d = it && byName(it.dataset.name);
    zImg.src = img.currentSrc || img.src;
    zImg.alt = img.alt;
    zInner.classList.toggle('solo', !d);
    zInfo.innerHTML = d ? `
      ${d.spec ? `<span class="z-spec">${esc(d.spec)}</span>` : ''}
      <h2 class="z-name">${esc(d.name)}</h2>
      <div class="z-badges">${it.querySelector('.item-head').innerHTML.replace(/<h3[\s\S]*?<\/h3>/, '')}</div>
      ${d.ing ? `
        <h3 class="z-title">Ingredientes</h3>
        <ul class="z-ing">${d.ing.map((x, n) => `<li style="--n:${n}"><span aria-hidden="true">${icon(x)}</span>${esc(x)}</li>`).join('')}</ul>`
      : `<p class="z-desc">${esc(d.desc)}</p>`}
      <div class="z-foot"><span class="z-price">${eur(num(d.price))}</span></div>`
      : `<h2 class="z-name">${esc(img.alt)}</h2>`;
    const action = it?.querySelector('.add');
    if (action) zInfo.querySelector('.z-foot').append(action.cloneNode(true)); // pedir sin cerrar la foto
    zoom.showModal();
    zoom.scrollTop = 0;
    zoom.querySelector('.zoom-close').focus();
  };
  document.addEventListener('click', e => {
    const img = e.target.closest('.item-img img, [data-zoom]');
    if (img) openZoom(img);
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.item-img img, [data-zoom]')) {
      e.preventDefault();
      openZoom(e.target);
    }
  });
  zoom.addEventListener('click', e => { if (e.target === zoom || e.target === zInner || e.target.classList.contains('zoom-ph')) zoom.close(); });

  /* ---------- Reserva: solo días abiertos y horas que no han pasado ---------- */
  const today = () => madrid().date; // AAAA-MM-DD en Madrid (toISOString es UTC)
  $$('[data-wa-form]').forEach(form => {
    const day = form.querySelector('input[type=date]');
    const time = form.querySelector('select[name=hora]');
    if (!day) return;
    day.min = today();
    const check = () => {
      day.min = today(); // por si la página lleva abierta desde ayer
      const d = day.value && new Date(day.value + 'T12:00');
      day.setCustomValidity(d && !M.days.includes(d.getDay()) ? 'Lunes y martes cerramos. Elige de miércoles a domingo.' : '');
      if (!time) return;
      const { mins } = madrid();
      [...time.options].forEach(o => {
        const [h, m] = o.value.split(':');
        o.disabled = !!m && day.value === today() && h * 60 + +m <= mins;
      });
      if (time.selectedOptions[0]?.disabled) time.value = '';
    };
    day.addEventListener('change', () => { check(); day.reportValidity(); });
    time?.addEventListener('focus', check); // al abrir la lista, horas al día
    // la hora elegida pudo pasar con la página abierta: se vuelve a mirar antes de abrir WhatsApp
    form.addEventListener('submit', e => {
      check();
      if (!form.checkValidity()) { e.preventDefault(); e.stopPropagation(); form.reportValidity(); }
    }, true);
  });

  renderCart();
})();
