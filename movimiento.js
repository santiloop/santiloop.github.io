/* Todo lo que se mueve: el telón entre páginas, las escenas de los proyectos, el globo de Condor Academy y "Sobre mí".
   Sin librerías. Si el sistema pide menos movimiento, la página queda quieta y completa. */
(function () {
  'use strict';
  const raiz = document.documentElement, MUEVE = raiz.classList.contains('motion');
  const $ = (s, en) => (en || document).querySelector(s);
  const $$ = (s, en) => Array.from((en || document).querySelectorAll(s));
  const tope = (v, a, b) => Math.max(a, Math.min(b, v));
  const tramo = (p, a, b) => tope((p - a) / (b - a), 0, 1);                 // de p a 0..1 entre a y b
  const suave = x => x * x * (3 - 2 * x);
  const bloque = (nombre, fn) => { try { return fn(); } catch (e) { console.error('Falló el bloque', nombre, e); } };
  const barra = () => $('.barra').offsetHeight;
  const azar = semilla => () => { semilla = (semilla + 0x6d2b79f5) >>> 0; let t = Math.imul(semilla ^ (semilla >>> 15), semilla | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /* ------------------------------------------------------------ letras sueltas
     Deja el texto original para los lectores de pantalla y arma al lado una copia partida en letras. */
  function partirNodo(nodo, cuenta) {
    Array.from(nodo.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/([^\S\u00a0]+)/).forEach(palabra => {
          if (!palabra) return;
          if (/^[^\S\u00a0]+$/.test(palabra)) { f.append(palabra); return; }
          const p = document.createElement('span'); p.className = 'palabra';
          Array.from(palabra).forEach(l => { const s = document.createElement('span'); s.className = 'letra'; s.textContent = l; s.style.setProperty('--n', cuenta.n++); p.append(s); });
          f.append(p);
        });
        n.replaceWith(f);
      } else partirNodo(n, n.lang ? { n: 0 } : cuenta);
    });
  }
  function partir(el) {
    const copia = document.createElement('span'), oculto = document.createElement('span');
    oculto.className = 'oculto'; copia.setAttribute('aria-hidden', 'true');
    oculto.append(...Array.from(el.childNodes).map(n => n.cloneNode(true))); copia.append(...el.childNodes);
    partirNodo(copia, { n: 0 }); el.append(oculto, copia); return copia;
  }

  /* ------------------------------------------------------------ telón: el nombre grande entre una página y otra */
  let terminar = null;
  function telon(o) {
    if (terminar) terminar();
    const T = $('#telon'), caja = $('.telon-nombre', T), fondo = $('.telon-fondo', T) || T.insertBefore(Object.assign(document.createElement('div'), { className: 'telon-fondo' }), caja);
    const W = window.innerWidth, H = window.innerHeight, relojes = [], animaciones = [];
    const F = window.__lento || 1, luego = (ms, fn) => relojes.push(setTimeout(fn, ms * F));   // __lento: solo para mirarlo en cámara lenta
    const animar = (el, pasos, op) => { const a = el.animate(pasos, Object.assign({ fill: 'both' }, op, { duration: op.duration * F, delay: (op.delay || 0) * F })); animaciones.push(a); return a; };
    T.dataset.p = o.p || ''; caja.textContent = ''; T.hidden = false;
    const texto = document.createElement('div'); texto.className = 'telon-texto';
    // Si la página que viene empieza con el mismo nombre, el del telón termina apoyado justo ahí.
    let destino = null;
    if (o.aterriza) destino = bloque('medir', () => {
      const nueva = $('[data-vista="' + o.vista + '"]'), vieja = $$('[data-vista]').find(v => !v.hidden), y = window.scrollY, h1 = $('h1', nueva);
      vieja.hidden = true; nueva.hidden = false; document.body.dataset.p = o.p || '';
      const r = h1.getBoundingClientRect(), cs = getComputedStyle(h1), d = { x: r.left, y: r.top + window.scrollY, w: r.width, html: h1.innerHTML, estilos: {} };
      ['fontFamily', 'fontSize', 'fontWeight', 'fontStretch', 'lineHeight', 'letterSpacing', 'wordSpacing', 'textTransform', 'color', 'textWrap', 'fontKerning'].forEach(k => { d.estilos[k] = cs[k]; });
      nueva.hidden = true; vieja.hidden = false; document.body.dataset.p = o.pAntes || ''; if (window.scrollY !== y) window.scrollTo(0, y);
      return d;
    });
    if (destino) { texto.innerHTML = destino.html; Object.assign(texto.style, destino.estilos, { left: destino.x + 'px', top: destino.y + 'px', width: destino.w + 'px' }); }
    else { texto.textContent = o.texto; texto.classList.add('solo'); }
    partirNodo(texto, { n: 0 }); caja.append(texto);
    const rango = document.createRange(); rango.selectNodeContents(texto);
    const r = rango.getBoundingClientRect(), ct = texto.getBoundingClientRect();
    const escala = Math.min(W * .86 / r.width, H * .6 / r.height, destino ? 2.3 : 1);
    texto.style.transformOrigin = (r.left - ct.left + r.width / 2) + 'px ' + (r.top - ct.top + r.height / 2) + 'px';
    const centrado = 'translate(' + (W / 2 - r.left - r.width / 2) + 'px,' + (H / 2 - r.top - r.height / 2) + 'px) scale(' + escala + ')';
    texto.style.transform = centrado;
    const letras = $$('.letra', texto).filter(l => l.offsetParent !== null), paso = Math.min(26, 300 / letras.length);
    const cubierto = 520, cambio = 150 + letras.length * paso + 460;
    animar(fondo, [{ clipPath: 'ellipse(125% 0% at 50% 100%)' }, { clipPath: 'ellipse(125% 145% at 50% 100%)' }], { duration: cubierto, easing: 'cubic-bezier(.7,0,.2,1)' });
    letras.forEach((l, i) => animar(l, [{ transform: 'translateY(118%) rotate(9deg)' }, { transform: 'none' }], { duration: 540, delay: 150 + i * paso, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    let cambiado = false;
    let real = null;                                       // el título de verdad espera escondido hasta que el del telón se apoya encima
    const cambiar = () => { if (cambiado) return; cambiado = true; o.cambiar(); if (destino) { real = $('[data-vista="' + o.vista + '"] h1'); real.style.opacity = 0; } };
    terminar = () => { terminar = null; relojes.forEach(clearTimeout); cambiar(); if (real) real.style.opacity = ''; animaciones.forEach(a => a.cancel()); T.hidden = true; caja.textContent = ''; };
    luego(Math.max(cubierto + 20, cambio - 240), cambiar);
    luego(cambio, () => {
      const op = { duration: 640, easing: 'cubic-bezier(.72,0,.16,1)' };
      animar(fondo, [{ clipPath: 'ellipse(125% 145% at 50% 0%)' }, { clipPath: 'ellipse(125% 0% at 50% 0%)' }], op);
      if (destino) animar(texto, [{ transform: centrado }, { transform: 'none' }], op);
      else letras.forEach((l, i) => animar(l, [{ transform: 'none' }, { transform: 'translateY(-118%) rotate(-6deg)' }], { duration: 380, delay: i * paso * .6, easing: 'cubic-bezier(.6,0,.8,.3)' }));
      luego(op.duration + 30, () => { if (terminar) terminar(); });
    });
  }

  /* ------------------------------------------------------------ claro y oscuro: un círculo que crece desde el botón */
  function conCirculo(boton, cambiar) {
    if (!MUEVE || !document.startViewTransition) { cambiar(); return; }
    const r = boton.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    raiz.classList.add('cambia-tema');
    const vt = document.startViewTransition(cambiar);
    vt.ready.then(() => raiz.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radio + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 620, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.finally(() => raiz.classList.remove('cambia-tema'));
  }

  window.Movimiento = { mueve: MUEVE, telon, conCirculo, cortar: () => { if (terminar) terminar(); } };
  // Al cambiar de página, la nueva se mide de nuevo.
  const alMostrar = []; document.addEventListener('vista', e => alMostrar.forEach(fn => bloque('vista', () => fn(e.detail))));

  /* ------------------------------------------------------------ textos que se arman */
  if (MUEVE) bloque('ordena', () => {
    const rnd = azar(7);
    $$('[data-ordena]').forEach(el => { const c = partir(el); $$('.letra', c).forEach(l => { l.style.setProperty('--x', Math.round((rnd() - .5) * 260)); l.style.setProperty('--y', Math.round((rnd() - .5) * 190)); l.style.setProperty('--r', Math.round((rnd() - .5) * 90)); }); });
    $$('.escenario .nombre a, .vuelo .nombre a').forEach(a => { const copia = partir(a); copia.className = 'sube'; });
    const ojo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); ojo.unobserve(e.target); } }), { threshold: .35, rootMargin: '0px 0px -8% 0px' });
    $$('[data-ordena], .escenario .nombre').forEach(el => ojo.observe(el));
  });

  /* ------------------------------------------------------------ escenas: cada proyecto se queda quieto y el siguiente lo tapa */
  if (MUEVE) bloque('escenas', () => {
    const escenas = $$('[data-escena]'), cerca = new Set();
    let pedido = 0;
    const cuadro = () => {
      pedido = 0; const H = window.innerHeight, B = barra();
      cerca.forEach(el => {
        const arriba = el.getBoundingClientRect().top, sig = el.nextElementSibling;
        el.style.setProperty('--llega', tramo(arriba, H, B).toFixed(4));
        el.style.setProperty('--sale', sig ? tramo(sig.getBoundingClientRect().top, H, B).toFixed(4) : 0);
      });
    };
    const pedir = () => { if (!pedido) pedido = requestAnimationFrame(cuadro); };
    const ojo = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? cerca.add(e.target) : cerca.delete(e.target)); pedir(); }, { rootMargin: '20% 0px' });
    const medir = () => { const H = window.innerHeight, B = barra(); escenas.forEach(e => e.style.setProperty('--tope', Math.min(B, H - e.offsetHeight) + 'px')); pedir(); };
    escenas.forEach(e => ojo.observe(e));
    window.addEventListener('scroll', pedir, { passive: true }); window.addEventListener('resize', medir); alMostrar.push(r => { if (r.vista === 'inicio') medir(); }); medir();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  });

  /* ------------------------------------------------------------ Condor Academy: el globo que se agranda */
  let globoListo = null;
  const pedirGlobo = () => globoListo || (globoListo = new Promise((bien, mal) => { const s = document.createElement('script'); s.src = 'globo.js'; s.onload = bien; s.onerror = mal; document.head.append(s); }));
  const LIVIANO = Math.min(screen.width, screen.height) < 700;
  const montarGlobo = caja => pedirGlobo().then(() => window.Globo.montar(caja, { mapa: 'media/condor-mapa' + (LIVIANO ? '-chico' : '') + '.webp', dpr: LIVIANO ? 1.5 : 1.75 }));
  function enBucle(caja, dibujar) {                       // corre solo mientras la caja está a la vista
    let id = 0, ve = false;
    const paso = t => { id = 0; if (!ve || document.hidden) return; dibujar(t / 1000); id = requestAnimationFrame(paso); };
    const arrancar = () => { if (!id && ve) id = requestAnimationFrame(paso); };
    new IntersectionObserver(es => { ve = es[es.length - 1].isIntersecting; arrancar(); }).observe(caja);
    document.addEventListener('visibilitychange', arrancar);
  }
  bloque('vuelo', () => {
    const vuelo = $('#vuelo'), cielo = $('.cielo', vuelo), mundo = $('.mundo', vuelo), foto = $('img', mundo);
    let globo = null, p = -1;
    const poner = (k, v) => cielo.style.setProperty(k, v.toFixed(4));
    // Dónde está el globo en cada momento: chico en el centro, y al final tan grande que solo se ve su horizonte.
    const pose = (q, t) => {
      const W = cielo.clientWidth, H = cielo.clientHeight, alto = W < 900, k = suave(tramo(q, .06, .62));
      const r0 = Math.min(H * (alto ? .2 : .2), W * .3), r1 = Math.max(W * .8, H * 1.3), r = r0 * Math.pow(r1 / r0, k);
      const horizonte = H * (alto ? .3 : .27), y0 = H * .5, y1 = horizonte + r1;
      const y = y0 + (y1 - y0) * Math.pow(k, 1.9);
      const latFinal = -31.42 - Math.asin(tope((y1 - H * (alto ? .5 : .6)) / r1, 0, 1)) * 180 / Math.PI;
      return { x: W * (.5 + (alto ? .06 : .17) * k), y, r, lat: 6 + (latFinal - 6) * k, lon: -52 - 13 * k + Math.sin(t * .12) * 5 * (1 - k * .7), alba: k, arcos: tramo(q, .2, .62) };
    };
    const dibujar = t => {
      const caja = vuelo.getBoundingClientRect(), H = cielo.clientHeight, meta = MUEVE ? tope((barra() - caja.top) / (caja.height - H * 2), 0, 1) : 1;
      p = p < 0 ? meta : p + (meta - p) * .14; if (Math.abs(meta - p) < .0004) p = meta;
      const e = pose(p, t);
      poner('--sep', suave(tramo(p, .05, .5))); poner('--dato', suave(tramo(p, .4, .54)) * (1 - suave(tramo(p, .64, .74)))); poner('--llega', suave(tramo(p, .7, .95)));
      cielo.classList.toggle('llego', p > .72);
      if (globo) globo.dibujar(e, t); else { foto.style.transform = 'translate(' + (e.x - 450) + 'px,' + (e.y - 450) + 'px) scale(' + e.r / 414 + ')'; }
    };
    const cerca = new IntersectionObserver(es => { if (!es[0].isIntersecting) return; cerca.disconnect(); montarGlobo(mundo).then(g => { globo = g; mundo.classList.add('vivo'); if (!MUEVE) dibujar(0); }, e => console.warn('El globo queda como imagen:', e.message)); }, { rootMargin: '1200px 0px' });
    cerca.observe(vuelo);
    if (MUEVE) enBucle(vuelo, dibujar); else { dibujar(0); window.addEventListener('resize', () => dibujar(0)); }
  });
  // En la ficha de Condor, el mismo globo gira despacio detrás del título y se puede arrastrar.
  bloque('globo de la ficha', () => {
    const caja = $('.mundo--tapa'); if (!caja) return;
    const foto = $('img', caja), tapa = caja.parentElement; let globo = null, lon = -58, lat = 4, vel = 0, tomado = null;
    const pose = () => { const W = caja.clientWidth, H = caja.clientHeight, a = W < 900, r = a ? W * .62 : Math.min(H * .72, W * .36); return { x: a ? W * .62 : W * .7, y: a ? H - r * .34 : H * .56, r, lat, lon, alba: .35, arcos: 1 }; };
    const dibujar = t => { if (!tomado) { vel *= .95; lon = tope(lon + vel, -78, -42); if (Math.abs(vel) < .01) lon += (-58 + Math.sin(t * .1) * 12 - lon) * .01; } const e = pose(); if (globo) globo.dibujar(e, t); else foto.style.transform = 'translate(' + (e.x - 450) + 'px,' + (e.y - 450) + 'px) scale(' + e.r / 414 + ')'; };
    alMostrar.push(r => { if (r.vista !== 'p-condor') return; dibujar(0); if (!globo) montarGlobo(caja).then(g => { globo = g; caja.classList.add('vivo'); dibujar(0); }, () => {}); else { globo.medir(); dibujar(0); } });
    if (MUEVE) enBucle(caja, dibujar); else window.addEventListener('resize', () => dibujar(0));
  });

  /* ------------------------------------------------------------ sobre mí: la credencial cuelga y se puede mover */
  bloque('credencial', () => {
    const caja = $('#colgante'), carta = $('.credencial', caja), cinta = $('.cinta', caja), telas = $$('path', cinta), N = 7;
    let P = [], largo = 0, tramoCinta = 0, W = 0, id = 0, tomada = null, quieta = 0, y0 = 0;
    const dibujar = () => {
      const f = P[N], b = P[N + 1], ang = Math.atan2(b.x - f.x, b.y - f.y);
      carta.style.transform = 'translate(' + (f.x - carta.offsetWidth / 2) + 'px,' + f.y + 'px) rotate(' + -ang + 'rad)';
      let d = 'M' + P[0].x + ' ' + P[0].y; for (let i = 1; i < N; i++) { const m = [(P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2]; d += ' Q' + P[i].x.toFixed(1) + ' ' + P[i].y.toFixed(1) + ' ' + m[0].toFixed(1) + ' ' + m[1].toFixed(1); } d += ' L' + f.x + ' ' + (f.y + 8);
      telas.forEach(t => t.setAttribute('d', d));
    };
    const armar = cae => {
      W = caja.clientWidth; const H = caja.clientHeight; largo = Math.max(60, H - carta.offsetHeight - 34); tramoCinta = largo / N; const D = carta.offsetHeight * .62;
      cinta.setAttribute('viewBox', '0 0 ' + W + ' ' + H); cinta.setAttribute('width', W); cinta.setAttribute('height', H);
      P = Array.from({ length: N + 2 }, (_, i) => { const dist = i <= N ? i * tramoCinta : largo + D; const x = W / 2 + (cae ? dist * .42 : 0), y = cae ? -dist * .3 : dist; return { x, y, px: x, py: y }; });
      P.D = D;
    };
    const unir = (a, b, d, fa, fb) => { const x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y) || 1, k = (l - d) / l, s = fa + fb || 1; a.x += x * k * fa / s; a.y += y * k * fa / s; b.x -= x * k * fb / s; b.y -= y * k * fb / s; };
    let antes = 0;
    const paso = ahora => {                               // pasos fijos de 1/120 s: se mueve igual en cualquier pantalla
      id = 0; let mueve = 0; const veces = tope(Math.round((ahora - antes) / 8.33), 1, 5); antes = ahora;
      for (let v = 0; v < veces; v++) {
        for (let i = 1; i < P.length; i++) { const q = P[i]; if (tomada && i === N + 1) continue; const x = (q.x - q.px) * .989, y = (q.y - q.py) * .989; q.px = q.x; q.py = q.y; q.x += x; q.y += y + .42; mueve = Math.max(mueve, Math.abs(x), Math.abs(y)); }
        if (tomada) { const b = P[N + 1]; b.px = b.x; b.py = b.y; b.x += (tomada.x - b.x) * .45; b.y += (tomada.y - b.y) * .45; }
        for (let k = 0; k < 14; k++) { for (let i = 0; i < N; i++) unir(P[i], P[i + 1], tramoCinta, i ? 1 : 0, 1); unir(P[N], P[N + 1], P.D, 1, tomada ? 0 : .5); }
      }
      dibujar(); quieta = mueve < .05 ? quieta + 1 : 0;
      if (tomada || quieta < 40) seguir();
    };
    const seguir = () => { if (!id && !caja.closest('[hidden]')) id = requestAnimationFrame(paso); };
    armar(false); dibujar();
    alMostrar.push(r => { if (r.vista !== 'sobre') return; armar(MUEVE); dibujar(); quieta = 0; if (MUEVE) seguir(); });
    window.addEventListener('resize', () => { if (caja.closest('[hidden]')) return; armar(false); dibujar(); });
    if (!MUEVE) return;
    const punto = e => { const c = caja.getBoundingClientRect(); return { x: e.clientX - c.left, y: e.clientY - c.top }; };
    carta.addEventListener('pointerdown', e => { const q = punto(e), b = P[N + 1]; const dx = b.x - q.x, dy = b.y - q.y; tomada = { x: b.x, y: b.y }; carta.setPointerCapture(e.pointerId); carta.classList.add('tomada'); seguir();
      const mover = m => { const z = punto(m); tomada = { x: z.x + dx, y: z.y + dy }; quieta = 0; };
      const soltar = () => { tomada = null; quieta = 0; carta.classList.remove('tomada'); carta.removeEventListener('pointermove', mover); seguir(); };
      carta.addEventListener('pointermove', mover); ['pointerup', 'pointercancel'].forEach(k => carta.addEventListener(k, soltar, { once: true })); });
    window.addEventListener('scroll', () => { const y = window.scrollY, d = y - y0; y0 = y; if (caja.closest('[hidden]') || tomada || y > 900) return; P[N + 1].x += tope(d * .05, -3, 3); quieta = 0; seguir(); }, { passive: true });
  });

  const enPalabras = el => { const r = {}; $$('[lang]', el).forEach(s => { const ws = s.textContent.split(' '); s.textContent = ''; r[s.lang] = ws.map((w, i) => { const b = document.createElement('span'); b.textContent = w; s.append(b, i < ws.length - 1 ? ' ' : ''); return b; }); }); return r; };
  const idiomaActual = () => raiz.dataset.idioma === 'en' ? 'en' : 'es';
  // La frase de la academia, en su ficha: cada palabra se enciende cuando pasa por el medio de la pantalla.
  if (MUEVE) bloque('banda', () => $$('[data-enciende]').forEach(caja => {
    const palabras = enPalabras($('p', caja));
    enBucle(caja, () => { const r = caja.getBoundingClientRect(), H = window.innerHeight, ws = palabras[idiomaActual()], luz = tramo(H - r.top, H * .3, H * .3 + r.height * .62) * ws.length; ws.forEach((b, i) => b.style.setProperty('--luz', tope(luz - i, 0, 1).toFixed(2))); });
  }));

  /* ------------------------------------------------------------ sobre mí: el tambor gira con el scroll y para en cada persona */
  if (MUEVE) bloque('gente', () => {
    const caja = $('#gente'), fijo = $('.gente-fijo', caja), tambor = $('.tambor', caja), caras = $$('.cara', caja), puntos = $$('[data-ir]', caja);
    const GIROS = [[.2, .42], [.58, .8]], PARADAS = [.08, .5, .92];
    let pos = -1, actual = -2;
    const donde = p => GIROS.reduce((a, g) => a + suave(tramo(p, g[0], g[1])), 0);
    const marcar = i => { if (i === actual) return; actual = i; caras.forEach((c, k) => { c.classList.toggle('actual', k === i); c.inert = i >= 0 && k !== i; }); puntos.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); };
    const medir = () => tambor.style.setProperty('--r', (tambor.offsetWidth / (2 * Math.tan(Math.PI / 3))).toFixed(1) + 'px');
    const dibujar = () => {
      const c = caja.getBoundingClientRect(), H = fijo.offsetHeight; if (!H) return;
      const meta = donde(tope((barra() - c.top) / (c.height - H), 0, 1)); pos = pos < 0 ? meta : pos + (meta - pos) * .14; if (Math.abs(meta - pos) < .001) pos = meta;
      tambor.style.setProperty('--giro', (-pos * 120).toFixed(2) + 'deg');
      const ve = c.top < window.innerHeight * .6; caja.classList.toggle('ve', ve); marcar(ve ? Math.round(pos) : -1);
    };
    puntos.forEach((b, i) => b.addEventListener('click', () => { const c = caja.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + c.top - barra() + PARADAS[i] * (c.height - fijo.offsetHeight), behavior: 'smooth' }); }));
    alMostrar.push(r => { if (r.vista !== 'sobre') return; $$('img', caja).forEach(i => { i.loading = 'eager'; }); pos = -1; actual = -2; medir(); dibujar(); });
    window.addEventListener('resize', () => { medir(); dibujar(); });
    enBucle(caja, dibujar);
  });

  /* ------------------------------------------------------------ sobre mí: el año grande acompaña la lectura */
  bloque('años', () => {
    const caja = $('.anios'), rollos = $$('[data-rollo]', caja), items = $$('[data-anio]', caja);
    const poner = a => { [a[2], a[3]].forEach((d, i) => { rollos[i].style.setProperty('--d', d); }); items.forEach(li => li.classList.toggle('actual', li.dataset.anio === a)); };
    const mirar = () => { if (caja.closest('[hidden]')) return; const medio = window.innerHeight * .55; let a = items[0]; items.forEach(li => { if (li.getBoundingClientRect().top < medio) a = li; }); poner(a.dataset.anio); };
    poner('2022'); window.addEventListener('scroll', mirar, { passive: true }); alMostrar.push(mirar);
  });

  /* ------------------------------------------------------------ sobre mí: las herramientas se ordenan */
  bloque('mesa', () => {
    const mesa = $('#mesa'), boton = $('.mesa-tapa .boton', mesa), area = $('.cajones', mesa), piezas = $$('.pieza', mesa);
    const poner = desorden => { mesa.classList.toggle('desorden', desorden); mesa.classList.toggle('ordenado', !desorden); };
    poner(false);
    const repartir = () => {
      const c = area.getBoundingClientRect(), rnd = azar(23), estaba = mesa.classList.contains('desorden'); if (!c.width) return;
      mesa.classList.add('midiendo'); poner(false);
      const lugares = piezas.map(p => p.getBoundingClientRect()), cols = Math.max(3, Math.round(c.width / 190)), filas = Math.ceil(piezas.length / cols), celdas = piezas.map((_, i) => i).sort(() => rnd() - .5);
      piezas.forEach((p, i) => { const r = lugares[i], k = celdas[i], x = c.left + ((k % cols) + .5 + (rnd() - .5) * .5) * c.width / cols - r.width / 2, y = c.top + (Math.floor(k / cols) + .5 + (rnd() - .5) * .6) * c.height / filas - r.height / 2;
        p.style.setProperty('--x', (tope(x, c.left, Math.max(c.left, c.right - r.width)) - r.left).toFixed(0) + 'px'); p.style.setProperty('--y', (y - r.top).toFixed(0) + 'px'); p.style.setProperty('--r', ((rnd() - .5) * 34).toFixed(0) + 'deg'); p.style.setProperty('--i', i); });
      poner(estaba); void mesa.offsetWidth; mesa.classList.remove('midiendo');
    };
    let espera = 0; boton.addEventListener('click', () => { clearTimeout(espera); repartir(); poner(!mesa.classList.contains('desorden')); });
    if (!MUEVE) return;
    let visto = false; const ojo = new IntersectionObserver(es => { if (!es[0].isIntersecting || visto) return; visto = true; espera = setTimeout(() => poner(false), 1100); }, { threshold: .4 });
    alMostrar.push(r => { if (r.vista !== 'sobre') return; visto = false; poner(true); repartir(); ojo.unobserve(area); ojo.observe(area); });
    window.addEventListener('resize', repartir);
  });
})();
