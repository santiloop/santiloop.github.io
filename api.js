/* La API de la agenda, corriendo en el navegador. api/dotnet.js levanta .NET en WebAssembly y Puente.Atender es C#:
   recibe método, dirección y cuerpo, y devuelve estado, JSON y ubicación. Se baja recién con el primer pedido. */
(function () {
  'use strict';
  const caja = document.getElementById('api'); if (!caja) return;
  const $ = (s, en) => (en || document).querySelector(s), $$ = (s, en) => Array.from((en || document).querySelectorAll(s));
  const EN = () => document.documentElement.dataset.idioma === 'en', t = par => par[EN() ? 1 : 0];
  const QUIETO = !document.documentElement.classList.contains('motion');
  const consola = $('.consola', caja), pedido = $('[data-pedido]', consola), estado = $('[data-estado]', consola), cuerpo = $('[data-cuerpo]', consola), dice = $('[data-dice]', caja), pasos = $$('[data-paso]', caja);

  let puente = null;
  const encender = () => puente || (puente = import('./api/dotnet.js')
    .then(m => m.dotnet.withDiagnosticTracing(false).create())
    .then(async rt => (await rt.getAssemblyExports(rt.getConfig().mainAssemblyName)).Puente)
    .catch(e => { puente = null; throw e; }));
  const pedir = async (metodo, direccion, json) => {
    const p = await encender(), t0 = performance.now(), [codigo, texto, ubicacion] = p.Atender(metodo, direccion, json || '');
    return { codigo: +codigo, texto, ubicacion, ms: performance.now() - t0 };
  };

  // El próximo día de trabajo, con la hora de Córdoba. Es el mismo cálculo que hace la API para sus turnos de ejemplo.
  const dia = () => { const d = new Date(Date.now() - 3 * 3600e3 + 864e5); if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  const diaLindo = () => new Date(dia() + 'T12:00:00').toLocaleDateString(EN() ? 'en-GB' : 'es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
  const hora = iso => iso.slice(11, 16).replace(/^0/, '');
  const NOMBRES = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 404: 'Not Found', 409: 'Conflict' };

  let ultimo = null;                                     // el último turno que se reservó desde acá
  const libres = async () => JSON.parse((await pedir('GET', '/api/horarios?fecha=' + dia() + '&servicioId=1')).texto).horarios;
  const PASOS = {
    servicios: { arma: () => ['GET', '/api/servicios'], cuenta: r => { const n = JSON.parse(r.texto).length; return ['200: salió bien. Hay ' + n + ' servicios para reservar.', '200: it worked. There are ' + n + ' services to book.']; } },
    horarios: { arma: () => ['GET', '/api/horarios?fecha=' + dia() + '&servicioId=1'], cuenta: r => { const n = JSON.parse(r.texto).horarios.length; return ['200: el ' + diaLindo() + ' quedan ' + n + ' horarios. Ya descontó los turnos tomados y el viaje entre uno y otro.', '200: ' + n + ' times left on ' + diaLindo() + '. It has already taken out the bookings made and the trip between them.']; } },
    reservar: { arma: async () => { const l = await libres(); return ['POST', '/api/turnos', JSON.stringify({ servicioId: 1, inicio: l[0] || dia() + 'T09:00:00', cliente: 'Ana' })]; },
      cuenta: r => { const x = JSON.parse(r.texto); if (r.codigo !== 201) return ['No quedan horarios ese día. Cancelá un turno y probá de nuevo.', 'No times left that day. Cancel a booking and try again.']; ultimo = x; return ['201: creado. Ana tiene el turno número ' + x.id + ', a las ' + hora(x.inicio) + '.', '201: created. Ana has booking number ' + x.id + ', at ' + hora(x.inicio) + '.']; } },
    repetir: { arma: () => ['POST', '/api/turnos', JSON.stringify({ servicioId: 1, inicio: ultimo.inicio, cliente: 'Tomás' })], cuenta: () => ['409: hay un conflicto. Tomás llegó tarde: la agenda no pisa dos turnos, ni aunque los pidan a la vez.', '409: there’s a conflict. Tomás was too late: the agenda never overlaps two bookings, not even if they’re requested at the same moment.'] },
    cancelar: { arma: () => ['DELETE', '/api/turnos/' + ultimo.id], cuenta: () => { const h = hora(ultimo.inicio); ultimo = null; return ['204: hecho, sin nada más para mostrar. Las ' + h + ' vuelven a estar libres.', '204: done, nothing else to show. ' + h + ' is free again.']; } }
  };
  const habilitar = () => pasos.forEach(b => { const n = b.dataset.paso; b.disabled = (n === 'repetir' || n === 'cancelar') && !ultimo; });
  const espera = ms => new Promise(r => setTimeout(r, QUIETO ? 0 : ms));
  async function escribir(texto) {                       // el pedido se escribe como si lo tipearan
    if (QUIETO) { pedido.textContent = texto; return; }
    const paso = Math.max(1, Math.round(texto.length / 26)); for (let i = 0; i <= texto.length; i += paso) { pedido.textContent = texto.slice(0, i); await espera(16); } pedido.textContent = texto;
  }
  let turno = 0, relato = null;
  const contar = par => { relato = par; dice.textContent = t(par); };
  async function correr(nombre, boton) {
    const mio = ++turno, P = PASOS[nombre];
    pasos.forEach(b => b.setAttribute('aria-pressed', String(b === boton))); consola.setAttribute('aria-busy', 'true'); estado.hidden = true; cuerpo.textContent = '';
    try {
      if (!caja.dataset.lista) { pedido.textContent = ''; contar(['Encendiendo C# en tu navegador. La primera vez tarda unos segundos.', 'Starting C# in your browser. The first time takes a few seconds.']); }
      await encender(); caja.dataset.lista = '1'; if (mio !== turno) return;
      const [metodo, direccion, json] = await P.arma(); if (mio !== turno) return;
      contar(['', '']); await escribir(metodo + ' ' + direccion + (json ? '\n' + JSON.stringify(JSON.parse(json), null, 2) : '')); await espera(180); if (mio !== turno) return;
      const r = await pedir(metodo, direccion, json);
      estado.textContent = r.codigo + ' ' + (NOMBRES[r.codigo] || ''); estado.dataset.tipo = r.codigo < 300 ? 'bien' : 'mal'; estado.hidden = false;
      cuerpo.textContent = r.texto ? JSON.stringify(JSON.parse(r.texto), null, 2) : ''; contar(P.cuenta(r));
    } catch (e) {
      if (mio !== turno) return; console.error('No se pudo encender la API', e);
      contar(['No se pudo encender acá. Puede ser un navegador viejo o la conexión: probá de nuevo o desde otro navegador.', 'It couldn’t start here. It may be an old browser or the connection: try again, or use another browser.']);
    } finally { if (mio === turno) { consola.removeAttribute('aria-busy'); habilitar(); } }
  }
  pasos.forEach(b => b.addEventListener('click', () => correr(b.dataset.paso, b))); habilitar();
  document.addEventListener('idioma', () => { if (relato) dice.textContent = t(relato); });

  /* ------------------------------------------------------------ Swagger: el mismo documento de la API, con los pedidos resueltos acá */
  const marcoSw = $('.swagger', caja), abrir = $('[data-swagger]', caja), destino = $('#swagger-ui', caja);
  const cargar = (tag, atributos) => new Promise((bien, mal) => { const n = document.createElement(tag); Object.assign(n, atributos); n.onload = bien; n.onerror = () => mal(new Error('no cargó ' + (atributos.src || atributos.href))); document.head.append(n); });
  let abierto = null;
  async function atenderComoServidor(url, op) {
    const u = new URL(url), r = await pedir((op && op.method) || 'GET', u.pathname + u.search, op && op.body);
    const cabeceras = { 'content-type': 'application/json; charset=utf-8' }; if (r.ubicacion) cabeceras.location = r.ubicacion;
    return new Response(r.codigo === 204 ? null : r.texto, { status: r.codigo, statusText: NOMBRES[r.codigo] || '', headers: r.codigo === 204 ? {} : cabeceras });
  }
  async function mostrar() {
    const idioma = EN() ? 'en' : 'es'; if (abierto === idioma) return; abierto = idioma; marcoSw.setAttribute('aria-busy', 'true');
    try {
      const [spec] = await Promise.all([fetch('api/swagger' + (EN() ? '.en' : '') + '.json').then(r => r.json()), window.SwaggerUIBundle || Promise.all([cargar('link', { rel: 'stylesheet', href: 'api/swagger-ui.css' }), cargar('script', { src: 'api/swagger-ui-bundle.js' })]), encender()]);
      const f = dia(); spec.paths['/api/horarios'].get.parameters[0].example = f; spec.components.schemas.ReservaDTO.properties.inicio.example = ((await libres())[0] || f + 'T09:00:00');
      // La vista previa se saca recién cuando Swagger terminó de dibujarse, para que la página no salte.
      await new Promise(listo => window.SwaggerUIBundle({ spec, dom_id: '#swagger-ui', onComplete: () => requestAnimationFrame(() => requestAnimationFrame(listo)), deepLinking: false, docExpansion: 'list', defaultModelsExpandDepth: -1, tryItOutEnabled: true, validatorUrl: null, displayRequestDuration: true, presets: [window.SwaggerUIBundle.presets.apis],
        requestInterceptor: p => { p.userFetch = atenderComoServidor; return p; } }));
      marcoSw.classList.add('abierto'); caja.dataset.lista = '1';
    } catch (e) { abierto = null; console.error('No se pudo abrir Swagger', e); $('[data-swagger-error]', caja).hidden = false; }
    marcoSw.removeAttribute('aria-busy');
  }
  abrir.addEventListener('click', () => { $('[data-swagger-error]', caja).hidden = true; mostrar().then(() => { if (abierto) destino.focus({ preventScroll: true }); }); });
  document.addEventListener('idioma', () => { if (abierto) mostrar(); });
})();
