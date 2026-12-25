/* Portfolio de Santiago Martínez. JavaScript sin librerías.
   Cada bloque de abajo es independiente: si uno falla, los demás siguen andando. */
(function () {
  'use strict';
  const raiz = document.documentElement;
  const $ = (s, en) => (en || document).querySelector(s);
  const $$ = (s, en) => Array.from((en || document).querySelectorAll(s));
  const DATOS = JSON.parse($('#datos').textContent);
  const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin permiso: no pasa nada */ } };
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const idioma = () => raiz.dataset.idioma === 'en' ? 'en' : 'es';
  const t = par => Array.isArray(par) ? par[idioma() === 'en' ? 1 : 0] : par;
  const alCambiarIdioma = [];
  const bloque = (nombre, fn) => { try { fn(); } catch (e) { console.error('Falló el bloque', nombre, e); } };
  const hhmm = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
  const avisar = par => { const c = $('#cartel'); c.textContent = t(par); c.hidden = false; clearTimeout(avisar.r); avisar.r = setTimeout(() => { c.hidden = true; }, 5000); };
  const pesos = n => '$' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /* ------------------------------------------------------------ idioma */
  function ponerIdioma(id) {
    if (id !== raiz.dataset.idioma || raiz.lang !== id) { raiz.dataset.idioma = id; raiz.lang = id; }
    $$('[data-tr]').forEach(el => { const tr = JSON.parse(el.dataset.tr); Object.keys(tr).forEach(k => el.setAttribute(k, t(tr[k]))); });
    $$('[data-ruta]').forEach(a => { a.setAttribute('href', '#' + direccion(a.dataset.ruta)); });
    $$('[data-idioma-a]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.idiomaA === id)));
    alCambiarIdioma.forEach(fn => bloque('idioma', fn));
    document.dispatchEvent(new CustomEvent('idioma'));
  }

  /* ------------------------------------------------------------ rutas
     Cada vista tiene una dirección en español y otra en inglés: #proyecto-rutina y #project-rutina. */
  const RUTAS = DATOS.rutas, VIEJAS = DATOS.viejas;
  const direccion = clave => t(RUTAS[clave].dir);
  function buscarRuta(hash) {
    let h = '';
    try { h = decodeURIComponent(hash.replace(/^#/, '')); } catch (e) { h = ''; }
    if (VIEJAS[h] !== undefined) h = VIEJAS[h];
    for (const clave in RUTAS) {
      const i = RUTAS[clave].dir.indexOf(h);
      if (i >= 0) return { clave, idioma: h && RUTAS[clave].dir[0] !== RUTAS[clave].dir[1] ? (i ? 'en' : 'es') : null };
    }
    return { clave: 'inicio', idioma: null };
  }
  let actual = null, porLink = false;
  const donde = {};                                   // por dónde iba cada vista, para el botón Atrás
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function ir(alEntrar, desdeLink) {
    const r = buscarRuta(location.hash), ruta = RUTAS[r.clave];
    if (r.idioma && r.idioma !== idioma()) { guardar('sm-idioma', r.idioma); ponerIdioma(r.idioma); }
    const cambia = actual !== ruta.vista;
    actual = ruta.vista;
    $$('[data-vista]').forEach(v => { v.hidden = v.dataset.vista !== ruta.vista; });
    $$('video').forEach(v => v.pause());
    document.body.dataset.p = ruta.p || '';
    document.body.style.setProperty('--campo', ruta.p ? 'var(--p-liso)' : 'var(--azul)');
    document.body.style.setProperty('--campo-texto', ruta.p ? 'var(--p-texto)' : '#fff');
    document.title = t(ruta.titulo);
    $$('.barra nav [data-ruta], .menu [data-ruta]').forEach(a => { if (a.dataset.ruta === r.clave) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $$('[data-idioma-a]').forEach(b => { b.href = '#' + ruta.dir[b.dataset.idiomaA === 'en' ? 1 : 0]; });
    $('.cierre').textContent = t(ruta.cierre || DATOS.cierre);
    document.dispatchEvent(new CustomEvent('vista', { detail: ruta }));
    const ancla = ruta.ancla && $('#' + ruta.ancla);
    if (!alEntrar && !desdeLink && donde[location.hash] !== undefined) window.scrollTo(0, donde[location.hash]);
    else if (ancla) { if (cambia || !alEntrar) requestAnimationFrame(() => ancla.scrollIntoView({ behavior: cambia || QUIETO ? 'auto' : 'smooth' })); }
    else if (!alEntrar || cambia) window.scrollTo(0, 0);
    if (!alEntrar && cambia) { const h1 = $('[data-vista="' + ruta.vista + '"] h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); h1.style.outline = 'none'; } }
  }
  // Entre una página y otra pasa el telón con el nombre de la que viene. Dentro de la misma página, solo se baja.
  function navegar() {
    const r = buscarRuta(location.hash), ruta = RUTAS[r.clave], M = window.Movimiento, link = porLink; porLink = false;
    const cambia = actual !== ruta.vista;
    if (!M || !M.mueve || document.hidden || !(cambia || ruta.ancla)) { if (M) M.cortar(); ir(false, link); return; }
    if (r.idioma && r.idioma !== idioma()) { guardar('sm-idioma', r.idioma); ponerIdioma(r.idioma); }
    const h1 = $('[data-vista="' + ruta.vista + '"] h1.nombre');
    M.telon({ texto: t(ruta.rotulo), p: ruta.p || '', pAntes: document.body.dataset.p, vista: ruta.vista, aterriza: cambia && !!h1 && (link || donde[location.hash] === undefined || donde[location.hash] < 40), cambiar: () => ir(false, link) });
  }
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) { donde[location.hash] = window.scrollY; porLink = true; setTimeout(() => { porLink = false; }, 200); } }, true);
  // Un clic en el link de la vista en la que ya estás no cambia la dirección: igual hay que moverse.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-ruta]');
    if (a && a.getAttribute('href') === (location.hash || '#')) { e.preventDefault(); porLink = false; if (RUTAS[a.dataset.ruta].ancla) ir(false, true); else window.scrollTo({ top: 0, behavior: QUIETO ? 'auto' : 'smooth' }); }
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-idioma-a]');
    if (!a) return;
    e.preventDefault();
    const id = a.dataset.idiomaA, y = window.scrollY, r = buscarRuta(location.hash);
    guardar('sm-idioma', id); ponerIdioma(id);
    history.replaceState(null, '', '#' + RUTAS[r.clave].dir[id === 'en' ? 1 : 0]);
    ir(true); window.scrollTo(0, y);
  });

  /* ------------------------------------------------------------ tema y menú */
  bloque('tema', () => {
    $$('[data-tema]').forEach(b => b.addEventListener('click', () => {
      const oscuro = raiz.dataset.theme ? raiz.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      const cambiar = () => { raiz.dataset.theme = oscuro ? 'light' : 'dark'; guardar('sm-theme', raiz.dataset.theme); };
      if (window.Movimiento) window.Movimiento.conCirculo(b, cambiar); else cambiar();
    }));
  });
  bloque('menu', () => {
    const menu = $('#menu');
    $('[data-menu]').addEventListener('click', () => menu.showModal());
    menu.addEventListener('click', e => { if (e.target.closest('a, [data-cerrar]')) menu.close(); });
  });

  /* ------------------------------------------------------------ portada: ordenar y desordenar */
  bloque('orden', () => {
    const panel = $('#orden'), boton = $('button', panel);
    const poner = desorden => {
      panel.className = 'panel ' + (desorden ? 'desorden' : 'ordenado');
      $$('.ahora', panel).forEach(a => { a.tabIndex = desorden ? -1 : 0; });
    };
    let espera = 0;
    boton.addEventListener('click', () => { clearTimeout(espera); poner(!panel.classList.contains('desorden')); });
    // Al entrar se ve el desorden un momento y se ordena solo, una vez. Con movimiento reducido arranca ordenado.
    if (QUIETO) return;
    poner(true);
    const visto = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      visto.disconnect(); espera = setTimeout(() => poner(false), 1900);
    }, { threshold: .45 });
    visto.observe(panel);
  });

  /* ------------------------------------------------------------ laboratorio: la regla de la agenda */
  bloque('agenda', () => {
    const caja = $('#lab'), pista = $('.pista', caja), regla = $('.turnero', caja), veredicto = $('.veredicto', caja), cuenta = $('.cuenta', caja);
    const DESDE = 9 * 60, HASTA = 18 * 60, PX = 1.5;   // píxeles por minuto
    const FRANJAS = [{ desde: 9 * 60, hasta: 13 * 60 }, { desde: 14 * 60, hasta: 18 * 60 }], AHORA = 8 * 60;
    const TURNOS = [{ inicio: 630, fin: 690, nombre: ['Turno de Lucas', 'Lucas’s booking'] }, { inicio: 960, fin: 1020, nombre: ['Turno de Carolina', 'Carolina’s booking'] }];
    const puestos = TURNOS.map(() => true);
    let elegido = 720;
    const y = m => (m - DESDE) * PX;
    const valor = n => Number($('input[name="' + n + '"]:checked', caja).value);
    const datos = () => ({ franjas: FRANJAS, ocupados: TURNOS.filter((_, i) => puestos[i]), duracion: valor('duracion'), traslado: valor('traslado'), intervalo: 30, minimoInicio: AHORA + valor('anticipacion') * 60 });
    const el = (tag, clase, arriba, alto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (arriba !== undefined) e.style.top = arriba + 'px'; if (alto !== undefined) e.style.height = alto + 'px'; return e; };

    function explicar(h, d) {
      const i = hhmm(h.inicio), f = hhmm(h.fin), o = h.choque;
      if (!h.motivo) return d.traslado ? ['<b>' + i + ' entra.</b> El trabajo termina ' + f + ' y queda tiempo para el viaje.', '<b>' + i + ' fits.</b> The job ends at ' + f + ' and there’s time for the drive.']
        : ['<b>' + i + ' entra.</b> El trabajo termina ' + f + ' y no se pisa con ningún otro.', '<b>' + i + ' fits.</b> The job ends at ' + f + ' and doesn’t overlap any other.'];
      if (h.motivo === 'cierre') return ['<b>' + i + ' no entra.</b> El trabajo terminaría ' + f + ' y a las ' + hhmm(h.franja.hasta) + ' se corta.', '<b>' + i + ' doesn’t fit.</b> The job would end at ' + f + ' and work stops at ' + hhmm(h.franja.hasta) + '.'];
      if (h.motivo === 'anticipacion') return ['<b>' + i + ' no entra.</b> Son las 8:00 y hay que reservar con ' + valor('anticipacion') + ' horas de anticipación.', '<b>' + i + ' doesn’t fit.</b> It’s 8:00 and bookings need ' + valor('anticipacion') + ' hours’ notice.'];
      if (h.motivo === 'ocupado') return ['<b>' + i + ' no entra.</b> Se pisa con el turno de ' + hhmm(o.inicio) + ' a ' + hhmm(o.fin) + '.', '<b>' + i + ' doesn’t fit.</b> It overlaps the ' + hhmm(o.inicio) + ' to ' + hhmm(o.fin) + ' booking.'];
      return o.inicio >= h.fin
        ? ['<b>' + i + ' no entra.</b> Terminaría ' + f + ' y no alcanza para viajar ' + d.traslado + ' minutos hasta el turno de las ' + hhmm(o.inicio) + '.', '<b>' + i + ' doesn’t fit.</b> It would end at ' + f + ', too late to drive ' + d.traslado + ' minutes to the ' + hhmm(o.inicio) + ' booking.']
        : ['<b>' + i + ' no entra.</b> El turno anterior termina ' + hhmm(o.fin) + ' y faltan los ' + d.traslado + ' minutos de viaje.', '<b>' + i + ' doesn’t fit.</b> The previous booking ends at ' + hhmm(o.fin) + ' and there’s a ' + d.traslado + '-minute drive.'];
    }
    const CORTOS = { cierre: ['no termina', 'runs over'], anticipacion: ['muy pronto', 'too soon'], ocupado: ['ocupado', 'taken'], traslado: ['falta viaje', 'no drive time'] };

    function dibujar() {
      const d = datos(), lista = Agenda.calcular(d), libres = lista.filter(h => !h.motivo).length;
      const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.clave : null;
      if (!lista.some(h => h.inicio === elegido)) elegido = lista[0].inicio;
      pista.textContent = ''; $$('.marca-hora', regla).forEach(e => e.remove());
      pista.style.height = y(HASTA) + 'px';
      for (let m = DESDE; m <= HASTA; m += 60) {
        if (m > DESDE && m < HASTA) { pista.append(el('i', 'raya', y(m))); const s = el('span', 'marca-hora', y(m)); s.textContent = hhmm(m); regla.append(s); }
      }
      const corte = el('div', 'cerrado', y(780), y(840) - y(780)); corte.innerHTML = '<span></span>'; corte.firstChild.textContent = t(['Corte del mediodía', 'Midday break']); pista.append(corte);
      TURNOS.forEach((o, i) => {
        if (puestos[i] && d.traslado) {
          pista.append(el('i', 'viaje', Math.max(0, y(o.inicio - d.traslado)), y(o.inicio) - Math.max(0, y(o.inicio - d.traslado))));
          pista.append(el('i', 'viaje', y(o.fin), y(o.fin + d.traslado) - y(o.fin)));
        }
        const b = el('button', 'tomado', y(o.inicio), y(o.fin) - y(o.inicio)); b.type = 'button'; b.dataset.clave = 't' + i;
        b.setAttribute('aria-pressed', String(puestos[i]));
        if (!puestos[i]) { b.style.background = 'transparent'; b.style.color = 'var(--suave)'; b.style.boxShadow = 'inset 0 0 0 1.5px var(--linea)'; }
        b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = t(o.nombre); b.lastChild.textContent = puestos[i] ? hhmm(o.inicio) + ' a '.replace(' a ', idioma() === 'en' ? ' to ' : ' a ') + hhmm(o.fin) : t(['cancelado, tocá para volver', 'cancelled, tap to restore']);
        b.addEventListener('click', () => { puestos[i] = !puestos[i]; dibujar(); });
        pista.append(b);
      });
      const h = lista.find(x => x.inicio === elegido);
      const sombra = el('div', 'prueba' + (h.motivo ? ' mal' : ''), y(h.inicio), Math.min(y(HASTA), y(h.fin)) - y(h.inicio)); pista.append(sombra);
      lista.forEach(x => {
        const b = el('button', 'inicio' + (x.motivo ? '' : ' entra'), y(x.inicio)); b.type = 'button'; b.dataset.clave = 'h' + x.inicio;
        b.setAttribute('aria-pressed', String(x.inicio === elegido));
        b.innerHTML = '<b></b><small></small>'; b.firstChild.textContent = hhmm(x.inicio); b.lastChild.textContent = x.motivo ? t(CORTOS[x.motivo]) : t(['libre', 'free']);
        b.addEventListener('click', () => { elegido = x.inicio; dibujar(); });
        pista.append(b);
      });
      if (foco) { const f = $('[data-clave="' + foco + '"]', pista); if (f) f.focus({ preventScroll: true }); }
      cuenta.textContent = libres === 0 ? t(['No queda ningún horario para ofrecer', 'There’s no time left to offer']) : libres === 1 ? t(['Queda 1 horario para ofrecer', '1 time left to offer']) : t(['Quedan ' + libres + ' horarios para ofrecer', libres + ' times left to offer']);
      $('p', veredicto).innerHTML = t(explicar(h, d));
      const linea = h.motivo === 'ocupado' || h.motivo === 'traslado' ? 'choque' : h.motivo || 'libre';
      $$('.codigo .ln', caja).forEach(l => { l.classList.toggle('marcada', l.dataset.regla === linea); l.classList.toggle('mala', l.dataset.regla === linea && !!h.motivo); });
    }
    caja.addEventListener('change', dibujar);
    alCambiarIdioma.push(dibujar);
  });

  /* ------------------------------------------------------------ dictado (ficha de Rutina) */
  bloque('dictado', () => {
    const caja = $('#dictado'); if (!caja) return;
    const entrada = $('input', caja), cuerpo = $('tbody', caja), aviso = $('.no-entendi', caja);
    const mostrar = () => {
      const r = Dictado.entender(entrada.value); cuerpo.textContent = '';
      r.series.forEach((s, i) => {
        const f = cuerpo.insertRow();
        [i + 1, s.peso === null ? t(['el de siempre', 'the usual']) : s.peso === 0 ? t(['sin peso', 'no weight']) : String(s.peso).replace('.', idioma() === 'en' ? '.' : ',') + ' kg', String(s.reps).replace('.', ',')].forEach(v => { f.insertCell().textContent = v; });
      });
      if (!r.series.length) { const c = cuerpo.insertRow().insertCell(); c.colSpan = 3; c.textContent = t(['Todavía no hay series en esa frase.', 'There are no sets in that phrase yet.']); }
      aviso.textContent = r.noEntendi.length ? t(['No entendí: ', 'I didn’t understand: ']) + r.noEntendi.map(p => '“' + p + '”').join(', ') + t(['. En la app se corrige antes de guardar.', '. In the app you correct it before saving.']) : '';
    };
    entrada.addEventListener('input', mostrar);
    $$('.ejemplos button', caja).forEach(b => b.addEventListener('click', () => { entrada.value = b.textContent; mostrar(); }));
    alCambiarIdioma.push(mostrar);
  });

  /* ------------------------------------------------------------ en simple: un bar de ejemplo */
  bloque('bar', () => {
    const caja = $('#bar'); if (!caja) return;
    const P = [{ n: ['Café con leche', 'Coffee with milk'], p: 2900, q: 12 }, { n: ['Medialuna', 'Croissant'], p: 900, q: 6 }, { n: ['Tostado', 'Toastie'], p: 6500, q: 3 }];
    let carrito = P.map(() => 0), pedidos = [], vendido = 0;
    const filas = $$('.producto', caja), total = $('.total b', caja), pedir = $('.pedir', caja), recuerda = $('.recuerda', caja), calcula = $('.calcula', caja), avisa = $('.avisa', caja);
    const li = (ul, texto, nuevo) => { const l = document.createElement('li'); if (nuevo) l.className = 'nuevo'; l.textContent = texto; ul.append(l); };
    const resumen = c => c.map((k, i) => k ? k + ' ' + t(P[i].n).toLowerCase() : '').filter(Boolean).join(', ');
    function dibujar(reciente) {
      filas.forEach((f, i) => { const b = $$('button', f); $('output', f).textContent = carrito[i]; b[0].disabled = !carrito[i]; b[1].disabled = carrito[i] >= P[i].q; $('small', f).textContent = pesos(P[i].p) + (P[i].q <= 0 ? t([', agotado', ', sold out']) : ''); });
      total.textContent = pesos(carrito.reduce((s, k, i) => s + k * P[i].p, 0));
      pedir.disabled = !carrito.some(Boolean);
      recuerda.textContent = calcula.textContent = avisa.textContent = '';
      if (!pedidos.length) { li(recuerda, t(['Todavía no hay pedidos.', 'No orders yet.'])); li(calcula, t(['Vendido hoy: $0', 'Sold today: $0'])); li(avisa, t(['Sin avisos.', 'No alerts.'])); return; }
      pedidos.slice(-3).forEach((c, i, a) => li(recuerda, t(['Pedido ', 'Order ']) + (pedidos.length - a.length + i + 1) + ': ' + resumen(c), reciente && i === a.length - 1));
      li(calcula, t(['Vendido hoy: ', 'Sold today: ']) + pesos(vendido), reciente); li(calcula, t(['Quedan ', 'Left: ']) + P.map(p => p.q + ' ' + t(p.n).toLowerCase()).join(', '), reciente);
      li(avisa, t(['Entró el pedido ', 'New order: ']) + pedidos.length, reciente);
      P.filter(p => p.q <= 2).forEach(p => li(avisa, p.q ? t(['Queda poco: ', 'Running low: ']) + t(p.n).toLowerCase() : t(['Se agotó: ', 'Sold out: ']) + t(p.n).toLowerCase(), reciente));
    }
    filas.forEach((f, i) => $$('button', f).forEach((b, k) => b.addEventListener('click', () => { carrito[i] = Math.max(0, Math.min(P[i].q, carrito[i] + (k ? 1 : -1))); dibujar(false); })));
    pedir.addEventListener('click', () => { carrito.forEach((k, i) => { P[i].q -= k; vendido += k * P[i].p; }); pedidos.push(carrito); carrito = P.map(() => 0); dibujar(true); });
    alCambiarIdioma.push(() => dibujar(false));
  });

  /* ------------------------------------------------------------ pestañas: dolores del negocio */
  function pestanas(caja, alElegir) {
    const botones = $$('[role="tab"]', caja);
    const elegir = (b, foco) => {
      botones.forEach(o => { o.setAttribute('aria-selected', String(o === b)); o.tabIndex = o === b ? 0 : -1; const p = document.getElementById(o.getAttribute('aria-controls')); if (p && p.dataset.panel) p.hidden = o !== b; });
      if (foco) b.focus(); alElegir(b);
    };
    botones.forEach((b, i) => {
      b.addEventListener('click', () => elegir(b));
      b.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); elegir(botones[(i + k + botones.length) % botones.length], true); } });
    });
    return elegir;
  }
  bloque('dolores', () => { const c = $('#dolores'); if (c) pestanas(c, () => {}); });

  /* ------------------------------------------------------------ contacto */
  bloque('contacto', () => {
    const caja = $('#contacto'), texto = $('textarea', caja), aviso = $('.aviso', caja), wa = $('[data-whatsapp]', caja), mail = $('[data-mail]', caja);
    let tocado = false, detalle = null, visto = null, propuesto = 'negocio';
    const PLANTILLAS = {
      negocio: () => detalle ? ['Hola Santiago, vi tu portfolio. En mi negocio ' + detalle[0] + '. ¿Lo charlamos?', 'Hi Santiago, I saw your portfolio. In my business, ' + detalle[1] + '. Can we talk?']
        : visto ? ['Hola Santiago, vi “' + visto[0] + '” en tu portfolio. Tengo un negocio de … y me serviría algo así. ¿Lo charlamos?', 'Hi Santiago, I saw “' + visto[1] + '” in your portfolio. I run a … and could use something like it. Can we talk?']
        : ['Hola Santiago, vi tu portfolio. Tengo un negocio de … y quiero ordenar … ¿Lo charlamos?', 'Hi Santiago, I saw your portfolio. I run a … and I’d like to sort out … Can we talk?'],
      puesto: () => ['Hola Santiago, vi tu portfolio. Te escribo por una búsqueda de … en …', 'Hi Santiago, I saw your portfolio. I’m writing about a … position at …'],
      otra: () => ['Hola Santiago, vi tu portfolio y quería preguntarte …', 'Hi Santiago, I saw your portfolio and wanted to ask you …'],
    };
    const motivo = () => $('input[name="motivo"]:checked', caja).value;
    const enlazar = () => {
      const m = texto.value.trim(), porMail = motivo() === 'puesto';
      // Para un puesto, el camino principal es el mail; para un negocio, WhatsApp.
      wa.classList.toggle('boton--linea', porMail); mail.classList.toggle('boton--linea', !porMail); wa.style.order = porMail ? 1 : 0;
      wa.href = 'https://wa.me/' + DATOS.whatsapp + '?text=' + encodeURIComponent(m);
      mail.href = 'mailto:' + DATOS.mail + '?subject=' + encodeURIComponent(t(motivo() === 'puesto' ? ['Búsqueda laboral', 'Job opening'] : ['Consulta desde tu portfolio', 'Message from your portfolio'])) + '&body=' + encodeURIComponent(m);
    };
    const armar = () => { if (!tocado) texto.value = t(PLANTILLAS[motivo()]()); enlazar(); };
    $$('input[name="motivo"]', caja).forEach(r => r.addEventListener('change', () => { tocado = false; if (motivo() !== 'negocio') detalle = null; armar(); }));
    texto.addEventListener('input', () => { tocado = texto.value.trim() !== ''; enlazar(); });
    alCambiarIdioma.push(armar);
    // Cada vista propone su motivo: en UDX, un puesto; en los sistemas para negocios, un sistema.
    document.addEventListener('vista', e => { const m = propuesto = e.detail.motivo || (e.detail.vista === 'contratar' ? 'puesto' : 'negocio'); if (tocado) return; detalle = null; visto = e.detail.nombre || null; $('input[name="motivo"][value="' + m + '"]', caja).checked = true; armar(); });
    const copiar = (que, ok) => {
      const listo = () => { aviso.textContent = t(ok); clearTimeout(copiar.r); copiar.r = setTimeout(() => { aviso.textContent = ''; }, 4000); };
      const aMano = () => { const a = document.createElement('textarea'); a.value = que; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.append(a); a.select(); try { document.execCommand('copy'); listo(); } catch (e) { aviso.textContent = que; } a.remove(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(que).then(listo, aMano); else aMano();
    };
    $('[data-copiar]', caja).addEventListener('click', () => copiar(texto.value, ['Mensaje copiado.', 'Message copied.']));
    // Los links "Escribime" de cada página llegan con el motivo ya elegido.
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-motivo]'); if (!a) return;
      const d = DATOS.dolores[a.dataset.detalle]; detalle = d || null; tocado = false;
      const r = $('input[name="motivo"][value="' + (a.dataset.motivo === 'auto' ? propuesto : a.dataset.motivo) + '"]', caja); r.checked = true; armar();
      e.preventDefault(); caja.scrollIntoView({ behavior: QUIETO ? 'auto' : 'smooth' });
    });
    // En la vista previa no está el PDF: se avisa en lugar de abrir una página rota.
    if (DATOS.vista) document.addEventListener('click', e => { if (e.target.closest('[data-cv]')) { e.preventDefault(); avisar(['En esta vista previa no está el PDF. En la página publicada, este botón baja el CV.', 'The PDF isn’t part of this preview. On the live site, this button downloads the CV.']); } });
  });

  /* ------------------------------------------------------------ lupa: ver una pantalla en grande */
  bloque('lupa', () => {
    const lupa = $('#lupa'), img = $('img', lupa), pie = $('p', lupa);
    let grupo = [], n = 0;
    const ver = i => { n = (i + grupo.length) % grupo.length; const o = $('img', grupo[n]); img.src = o.currentSrc || o.src; img.alt = o.alt; pie.textContent = o.alt; };
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-lupa]'); if (!b) return;
      grupo = $$('[data-lupa]', b.closest('[data-vista]')).filter(x => x === b || x.offsetParent); ver(grupo.indexOf(b)); lupa.showModal();
    });
    $('[data-antes]', lupa).addEventListener('click', () => ver(n - 1)); $('[data-despues]', lupa).addEventListener('click', () => ver(n + 1));
    lupa.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') ver(n - 1); if (e.key === 'ArrowRight') ver(n + 1); });
    lupa.addEventListener('click', e => { if (e.target === lupa || e.target === img || e.target.closest('[data-cerrar]')) lupa.close(); });
  });

  /* ------------------------------------------------------------ videos: se cargan recién al tocarlos */
  bloque('videos', () => {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-video]'); if (!b) return;
      const v = document.createElement('video');
      v.src = b.dataset.video; v.controls = true; v.playsInline = true; v.poster = $('img', b).src; v.setAttribute('aria-label', $('img', b).alt);
      v.width = b.dataset.w; v.height = b.dataset.h; v.style.height = 'auto';
      b.replaceWith(v); v.focus(); const p = v.play(); if (p) p.catch(() => {});
    });
  });

  /* ------------------------------------------------------------ dibujos animados: el archivo se baja recién cuando hacen falta */
  bloque('titeres', () => {
    let pedido = null; const vivos = [];
    const cargar = () => pedido || (pedido = new Promise((bien, mal) => { const s = document.createElement('script'); s.src = 'titeres.js'; s.onload = bien; s.onerror = mal; document.head.append(s); }));
    const montar = pup => { if (pup.dataset.listo) return; pup.dataset.listo = '1'; cargar().then(() => { const m = Puppets.init(pup, pup.dataset.story, idioma, QUIETO); if (m) vivos.push(m); }, () => { delete pup.dataset.listo; pedido = null; }); };
    const cerca = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { cerca.unobserve(e.target); montar(e.target); } }), { rootMargin: '500px 0px' });
    $$('.tramo--dibujos .pup').forEach(p => cerca.observe(p));
    const hist = $('#historias');
    if (hist) {
      const elegir = pestanas(hist, b => montar($('.pup', document.getElementById(b.getAttribute('aria-controls')))));
      document.addEventListener('vista', e => { if (e.detail.vista === 'simple') { const b = $('[role="tab"][aria-selected="true"]', hist); elegir(b); } });
    }
    alCambiarIdioma.push(() => vivos.forEach(m => m.relabel()));
  });

  /* ------------------------------------------------------------ arranque */
  const inicial = buscarRuta(location.hash).idioma || (leer('sm-idioma') === 'en' ? 'en' : 'es');
  ponerIdioma(inicial);
  ir(true);
  window.addEventListener('hashchange', navegar);
})();
