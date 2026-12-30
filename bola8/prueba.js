// Carta de prueba: hace de servidor acá mismo, en este celular. No manda nada a ningún lado.
// cliente.js y pedido.js son los del sistema de verdad, sin cambios.
(() => {
    const raiz = document.querySelector('[data-pedido]'), LLAVE = 'prueba-bola8', CARRITO = 'carrito-' + raiz.dataset.clave;
    const pesos = (n) => '$\u00a0' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const seguro = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const leer = () => { try { return JSON.parse(sessionStorage.getItem(LLAVE)) || {}; } catch { return {}; } };
    const guardar = () => { try { sessionStorage.setItem(LLAVE, JSON.stringify(e)); } catch { /* sin memoria: anda hasta recargar */ } };
    const e = Object.assign({ pedidos: [] }, leer());
    const hace = (hora) => (Date.now() - hora) / 1000;
    const refrescar = () => document.dispatchEvent(new Event('visibilitychange')); // cliente.js vuelve a pedir la mesa
    const ico = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>`;
    const MAS = ico('M12 5v14M5 12h14'), MENOS = ico('M5 12h14'), CERRAR = ico('M6 6l12 12M18 6L6 18'), LISTO = ico('M5 12.5l4.5 4.5L19 7.5'),
        ABAJO = ico('M6 9l6 6 6-6'), ATRAS = ico('M15 5l-7 7 7 7'), RELOJ = ico('M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7.5V12l3 2');

    // Cuánto tarda cada paso en esta prueba, en segundos. En el bar, cada paso lo marca el empleado.
    const COCINA = 6, MESA = 14, COBRO = 8, VA = 5, VINO = 16;

    // ---------- La carta: sale de la página ----------
    const productos = {};
    raiz.querySelectorAll('.de-carta [data-producto]').forEach((t) => {
        const opciones = {};
        t.querySelectorAll('[data-opcion]').forEach((o) => { opciones[o.value] = o.closest('li, label').textContent.trim().replace(/\s+/g, ' '); });
        productos[t.dataset.producto] = { nombre: t.querySelector('h3').textContent, precio: Number(t.dataset.precio), dibujo: t.querySelector('.foto').innerHTML.trim(), opciones, combo: t.matches('.combo') };
    });
    const STOCK = { 13: 34, 14: 27, 16: 21, 17: 9, 18: 5, 20: 31, 21: 16 };
    const BEBIDA = /^(\d+ × )?(cerveza|fernet|gin|gaseosa|agua|café|jugo|limonada)/i;
    const sinNada = (nombre) => `<img src="img/${/café/i.test(nombre) ? 'taza' : BEBIDA.test(nombre) ? 'vaso' : 'plato'}-vaci${/café/i.test(nombre) ? 'a' : 'o'}.svg" alt="" class="dib">`;
    const vacio = (r) => (r.detalle ? `<span class="dib bandeja">${r.detalle.split(', ').map((p) => sinNada(p).replace(' class="dib"', '')).join('')}</span>` : sinNada(r.nombre));

    // ---------- Promos: valen según el día y la hora de este celular ----------
    const PROMOS = [
        { id: 1, producto: 10, nombre: 'Happy hour', texto: 'La pinta, más barata.', precio: 3000, dias: [0, 1, 2, 3, 4, 5, 6], desde: 18, hasta: 22, horario: 'Todos los días, de 18 a 22' },
        { id: 2, producto: 5, nombre: 'Miércoles de muzza', texto: 'La grande, todo el día.', precio: 9000, dias: [3], desde: 0, hasta: 0, horario: 'Miércoles, todo el día' },
        { id: 3, producto: 3, nombre: 'Picada del finde', texto: 'Para arrancar la noche.', precio: 12000, dias: [5, 6], desde: 20, hasta: 1, horario: 'Viernes y sábado, de 20 a 1' }
    ];
    const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const alas = (h) => `a la${h === 1 ? '' : 's'} ${h}`;
    const turno = (p, ahora, mas) => {
        const dia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + mas);
        if (!p.dias.includes(dia.getDay())) return null;
        const a = new Date(dia), b = new Date(dia);
        a.setHours(p.desde);
        if (p.hasta <= p.desde) b.setDate(b.getDate() + 1);
        b.setHours(p.hasta);
        return { a, b };
    };
    const vigente = (p, ahora = new Date()) => [0, -1].some((d) => { const t = turno(p, ahora, d); return t && t.a <= ahora && ahora < t.b; });
    const vuelve = (p, ahora = new Date()) => {
        for (let i = 0; i <= 7; i++) {
            const t = turno(p, ahora, i);
            if (!t || t.a <= ahora) continue;
            return `Vuelve ${i === 0 ? 'hoy' : i === 1 ? 'mañana' : 'el ' + SEMANA[t.a.getDay()]}${p.desde === p.hasta ? '' : ' ' + alas(p.desde)}`;
        }
        return '';
    };
    const tarjetaPromo = (p) => {
        const de = productos[p.producto], ya = vigente(p);
        return `<article class="promo ${ya ? '' : 'luego'}" data-producto="${p.producto}" data-promo="${p.id}" data-precio="${p.precio}">
            <div class="foto">${de.dibujo}</div>
            <div class="texto"><h3>${p.nombre}</h3><p class="que">${de.nombre}</p><p>${p.texto}</p>
            <p class="precio"><strong>${pesos(p.precio)}</strong> <s><span class="oculto">Precio normal: </span>${pesos(de.precio)}</s></p>
            <p class="cuando">${RELOJ}${p.horario}</p>
            ${ya ? `<div class="pasos"><button type="button" data-restar aria-label="Uno menos de ${p.nombre}" hidden>${MENOS}</button><span data-cuantos hidden>0</span><button type="button" class="principal" data-sumar aria-label="Agregar ${p.nombre}">${MAS}</button></div>`
                : `<p class="ahora-no">Ahora no está disponible. ${vuelve(p)}.</p>`}</div></article>`;
    };
    const ahora = PROMOS.filter((p) => vigente(p)), luego = PROMOS.filter((p) => !vigente(p));
    document.getElementById('promos').innerHTML = (ahora.length ? '<h2>Promos para pedir ahora</h2>' + ahora.map(tarjetaPromo).join('') : '')
        + (luego.length ? '<h2>Promos en otro horario</h2>' + luego.map(tarjetaPromo).join('') : '');
    const hoy = document.querySelector('.hoy'), deHoy = ahora[0];
    if (deHoy) hoy.innerHTML = `<span><b>${deHoy.nombre}</b>Promo de hoy${deHoy.desde === deHoy.hasta ? '' : ', hasta ' + alas(deHoy.hasta).slice(2)}</span>${productos[deHoy.producto].dibujo}`;
    else hoy.remove();

    // ---------- Dibujar la mesa ----------
    const tablero = (puestos) => {
        const LUGARES = 15, ver = puestos.length <= LUGARES ? puestos : puestos.slice(1 - LUGARES), resto = puestos.length - ver.length;
        const cuenta = (que, texto) => { const n = puestos.filter((p) => p.e === que).length; return n ? `${n} ${texto}` : ''; };
        const partes = [cuenta('servido', 'en la mesa'), cuenta('encamino', 'en camino'), cuenta('apoyado', 'por pedir'), cuenta('vacio', 'ya terminados')].filter(Boolean);
        return `<div class="tablero" role="img" aria-label="${partes.length ? 'Tu mesa: ' + partes.join(', ') : 'Tu mesa está vacía'}">${ver.map((p) => `<div class="puesto" data-k="${p.k}" data-e="${p.e}">${p.dib}</div>`).join('')}${resto ? `<div class="puesto resto" data-k="resto"><b>y ${resto} más</b></div>` : ''}</div>`;
    };
    const repetir = (r, k, est, dib) => Array.from({ length: r.cantidad }, (_, n) => ({ k: `${k}-${n + 1}`, e: est, dib }));
    const avance = (p) => { const s = hace(p.hora); return s < COCINA ? 0 : s < MESA ? 1 : 2; };
    const PASOS = ['Recibido', 'En cocina', 'En la mesa'];
    const renglonesDe = (pedidos) => pedidos.flatMap((p, i) => p.renglones.map((r, j) => ({ ...r, k: `${p.id}${j}`, paso: avance(p) })));
    const platosDe = (pedidos, pagado) => renglonesDe(pedidos).flatMap((r) => repetir(r, r.k, pagado ? 'vacio' : r.paso === 2 ? 'servido' : 'encamino', pagado ? vacio(r) : productos[r.producto].dibujo));
    const totalDe = (pedidos) => renglonesDe(pedidos).reduce((s, r) => s + r.precio * r.cantidad, 0);
    const yaPediste = (pedidos) => `<section class="ya-pediste"><h3>Ya pediste</h3><ul>${renglonesDe(pedidos).map((r) => `<li data-k="${r.k}"><div><span class="nombre">${r.cantidad} × ${r.nombre}</span>${r.detalle ? `<small>${r.detalle}</small>` : ''}${r.nombrePromo ? `<small>Promo: ${r.nombrePromo}</small>` : ''}</div><small>${PASOS[r.paso]}</small><b>${pesos(r.precio * r.cantidad)}</b></li>`).join('')}</ul></section>`;

    // ---------- Tu pedido ----------
    const resumir = (carrito) => (carrito.renglones || []).slice(0, 40).map((r) => {
        const de = productos[r.producto], promo = PROMOS.find((p) => p.id === r.promo && vigente(p));
        const precio = promo ? promo.precio : de.precio, antes = r.precio !== undefined && Number(r.precio) !== precio ? Number(r.precio) : null;
        const pedidas = carrito.renglones.filter((x) => x.producto === r.producto).reduce((s, x) => s + x.cantidad, 0), quedan = STOCK[r.producto];
        return { k: `${r.producto}-${promo?.id ?? 0}-${r.opciones.join('.')}`, producto: r.producto, promo: promo?.id ?? null, nombrePromo: promo?.nombre ?? null, nombre: de.nombre,
            detalle: r.opciones.map((o) => de.opciones[o]).join(', ') || null, cantidad: r.cantidad, precio, antes, termino: !!r.promo && !promo,
            problema: quedan !== undefined && pedidas > quedan ? `Quedan ${quedan}. Bajá la cantidad.` : null };
    });
    const resumen = (carrito, mensaje) => {
        const rs = resumir(carrito), total = rs.reduce((s, r) => s + r.precio * r.cantidad, 0), unidades = rs.reduce((s, r) => s + r.cantidad, 0);
        const mal = rs.some((r) => r.problema), cambio = rs.some((r) => r.antes !== null), hay = e.pedidos.length > 0;
        const aviso = mensaje || (rs.some((r) => r.termino) ? 'Terminó una promo mientras armabas el pedido: ese producto quedó a su precio normal. Revisá el total antes de confirmar, o sacalo.' : cambio ? 'Cambiaron precios mientras armabas el pedido. Revisá el total antes de confirmar.' : '');
        return `<div data-total="${pesos(total)}" data-unidades="${unidades}" data-confirmable="${rs.length && !mal ? 'si' : 'no'}" data-cambios="${mal || cambio ? 'si' : 'no'}">
            ${tablero([...platosDe(e.pedidos), ...rs.flatMap((r) => repetir(r, 'c' + r.k, 'apoyado', productos[r.producto].dibujo))])}
            ${aviso ? `<p class="aviso ojo" role="alert">${aviso}</p>` : ''}${rs.length ? '' : '<p class="nota">Tu pedido está vacío.</p>'}
            <ul class="renglones">${rs.map((r, i) => `<li class="renglon" data-k="${r.k}" data-renglon="${i}" data-promo="${r.promo ?? ''}" data-precio="${r.precio}">${productos[r.producto].dibujo}
                <div class="texto"><b>${r.nombre}</b>${r.detalle ? `<small>${r.detalle}</small>` : ''}${r.nombrePromo ? `<small class="de-promo">Promo: ${r.nombrePromo}</small>` : ''}<span>${pesos(r.precio * r.cantidad)}</span>${r.antes !== null ? `<span class="falta">${r.termino ? 'La promo terminó. ' : ''}Antes ${pesos(r.antes)}, ahora ${pesos(r.precio)} cada uno</span>` : ''}${r.problema ? `<span class="falta">${r.problema}</span>` : ''}</div>
                <div class="pasos"><button type="button" data-menos aria-label="Uno menos de ${r.nombre}">${MENOS}</button><span>${r.cantidad}</span><button type="button" data-mas aria-label="Uno más de ${r.nombre}">${MAS}</button></div></li>`).join('')}</ul>
            ${hay ? yaPediste(e.pedidos) : ''}
            <div class="totales"><p class="total"><span>${hay ? 'Este pedido' : 'Total'}</span><strong>${pesos(total)}</strong></p>${hay ? `<p class="total chico"><span>Total de la mesa</span><strong>${pesos(total + totalDe(e.pedidos))}</strong></p>` : ''}</div></div>`;
    };

    // ---------- Tu mesa ----------
    const MOTIVOS = { Sugerencia: 'Quiero una sugerencia', Promos: 'Consulta sobre las promos', AlgoEnLaMesa: 'Necesito algo en la mesa', SoloAcercarse: 'Solo que se acerque' };
    const TIMBRE = document.querySelector('.timbre svg').outerHTML;
    const cobrarSiToca = () => {
        if (!e.cuenta || hace(e.cuenta.hora) < COBRO) return;
        e.pago = { hora: Date.now(), medio: e.cuenta.medio, pedidos: e.pedidos };
        e.pedidos = [];
        delete e.cuenta;
        guardar();
    };
    const miMesa = () => {
        cobrarSiToca();
        if (e.llamado && hace(e.llamado.hora) >= VINO) { delete e.llamado; guardar(); }
        const hay = e.pedidos.length > 0, pedida = !!e.cuenta, total = totalDe(e.pedidos), va = e.llamado && hace(e.llamado.hora) >= VA;
        const paso = hay ? Math.min(...e.pedidos.map(avance)) : null;
        const llamar = e.llamado
            ? `<div data-k="llamando"><p class="aviso bien" role="status">${va ? 'El mozo ya te vio y va para tu mesa.' : 'Listo, ya le avisamos al mozo.'}</p><p class="nota">${MOTIVOS[e.llamado.motivo] ?? ''}</p></div>`
            : `<form method="post" action="prueba/llamar" data-llamar data-k="motivos"><p class="nota">Elegí para qué. Le avisamos con tu número de mesa.</p><p class="aviso ojo" role="alert" data-fijo hidden></p><div class="motivos">${Object.entries(MOTIVOS).map(([v, t]) => `<button name="motivo" value="${v}">${t}</button>`).join('')}</div></form>`;
        return `<div data-situacion="${pedida ? 'CuentaPedida' : hay ? 'Propia' : 'PuedePedir'} True" data-pagado="${e.pago && !hay ? e.pago.hora : ''}">
            ${e.pago && !hay ? '<div class="aviso bien ya-pago"><p>Ya pagaste tu cuenta. ¡Gracias!</p><a class="boton" href="./" data-ir="local">Ver mi ticket y dejar mi opinión</a></div>' : ''}
            <button type="button" class="timbre" data-hoja="llamar" data-llamado="${e.llamado ? (va ? 'va' : 'avisado') : ''}">${TIMBRE}<span>${e.llamado ? (va ? 'Ya va el mozo' : 'Mozo avisado') : 'Llamar al mozo'}</span></button>
            <dialog class="hoja media" id="llamar" aria-labelledby="titulo-llamar"><header><h2 id="titulo-llamar">Llamar al mozo</h2><button type="button" class="redondo" data-cerrar-hoja aria-label="Cerrar">${CERRAR}</button></header>${llamar}</dialog>
            ${!hay ? '' : `<div class="barra mia"><div class="barra-texto"><strong role="status">${pedida ? 'Cuenta pedida' : ['Pedido recibido', 'En cocina', 'En tu mesa'][paso]}</strong><span>Total ${pesos(total)}</span></div><button type="button" data-hoja="tu-mesa">Ver mi mesa</button></div>
            <dialog class="hoja" id="tu-mesa" aria-labelledby="titulo-mesa"><header><button type="button" class="redondo" data-cerrar-hoja aria-label="Volver a la carta">${ATRAS}</button><h2 id="titulo-mesa">Tu mesa</h2></header>
                <div class="cuerpo">${tablero(platosDe(e.pedidos))}${paso < 2 ? '<p class="aviso bien" data-k="enviado" data-enviado hidden>¡Pedido enviado! Acá ves cómo viene.</p>' : ''}
                    <p class="oculto" role="status">Tu pedido: ${PASOS[paso].toLowerCase()}</p><ol class="etapas">${PASOS.map((p, i) => `<li class="${i <= paso ? 'ya' : ''}"${i === paso ? ' aria-current="step"' : ''}><i>${LISTO}</i>${p}</li>`).join('')}</ol>
                    ${yaPediste(e.pedidos)}<p class="del-otro-lado" data-k="barra">En la barra ya sonó. <a href="presentacion/#empleado">Mirá cómo se ve</a></p></div>
                <footer><p class="total"><span>Total de la mesa</span><strong>${pesos(total)}</strong></p>${pedida ? `<p class="aviso bien" role="status">Pediste la cuenta. Pagás con ${e.cuenta.medio.toLowerCase()}. Ya le avisamos al mozo.</p>`
                    : '<div class="dos"><button type="button" class="boton segundo" data-cerrar-hoja>Pedir algo más</button><button type="button" class="boton" data-hoja="pedir-cuenta">Pedir la cuenta</button></div>'}</footer></dialog>
            ${pedida ? '' : `<dialog class="hoja media" id="pedir-cuenta" aria-labelledby="titulo-cuenta"><header><h2 id="titulo-cuenta">Pedir la cuenta</h2><button type="button" class="redondo" data-cerrar-hoja aria-label="Cerrar">${CERRAR}</button></header>
                <form method="post" action="prueba/cuenta" data-abre-mesa data-cuenta><fieldset><legend>¿Cómo vas a pagar?</legend><div class="medios">${[['Efectivo', 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM6 10v4M18 10v4'], ['Tarjeta', 'M3 6.5h18v11H3zM3 10.5h18M6.5 14.5h4'], ['Transferencia', 'M4 9h14l-3.5-3.5M20 15H6l3.5 3.5']].map(([m, d]) => `<label class="opcion"><input type="radio" name="medio" value="${m}" required /><span>${ico(d)}${m}</span></label>`).join('')}</div></fieldset>
                <p class="total"><span>Total</span><strong>${pesos(total)}</strong></p><button class="boton grande">Avisar al mozo</button><p class="nota">Después de pedir la cuenta no vas a poder sumar pedidos desde el celular.</p></form></dialog>`}`}
        </div>`;
    };

    // ---------- Después de pagar ----------
    const dosCifras = (n) => String(n).padStart(2, '0');
    const gracias = () => {
        const rs = renglonesDe(e.pago.pedidos), total = totalDe(e.pago.pedidos), h = new Date(e.pago.hora);
        const cuando = `${dosCifras(h.getDate())}/${dosCifras(h.getMonth() + 1)}/${h.getFullYear()} ${dosCifras(h.getHours())}:${dosCifras(h.getMinutes())}`;
        return `<section class="gracias"><h2>¡Gracias por venir!</h2>${tablero(platosDe(e.pago.pedidos, true))}
            <details class="mi-ticket"><summary><span>Ver mi ticket</span><strong>${pesos(total)}</strong>${ABAJO}</summary>
                <section class="ticket"><h2>Tu ticket</h2><p class="text-center small mb-2">Mesa 8 · ${cuando}</p><ul>${rs.map((r) => `<li class="d-flex justify-content-between gap-2 py-1 border-top"><span>${r.cantidad} × ${r.nombre}${r.detalle ? `<span class="small text-secondary d-block">${r.detalle}</span>` : ''}${r.nombrePromo ? `<span class="small text-secondary d-block">Promo: ${r.nombrePromo}</span>` : ''}${r.cantidad > 1 ? `<span class="small text-secondary d-block">${pesos(r.precio)} cada uno</span>` : ''}</span><span class="text-nowrap">${pesos(r.precio * r.cantidad)}</span></li>`).join('')}</ul>
                <div class="d-flex justify-content-between fs-4 fw-bold border-top border-dark pt-2"><span>Total</span><span>${pesos(total)}</span></div><p class="mb-2">Pagaste con ${e.pago.medio.toLowerCase()}.</p><p class="text-center fw-semibold mb-0">No válido como factura</p></section></details>
            <div class="opina"><h2>¿Cómo te fue?</h2>${e.opino ? '<p class="aviso bien" role="status">Mensaje enviado. ¡Gracias por contarnos!</p>'
                : '<form method="post" action="prueba/opinion" data-opinion><label for="texto">Mensaje privado para el local (opcional). Lo lee solo el dueño.</label><textarea id="texto" name="texto" rows="3" maxlength="500" required></textarea><button class="boton grande">Enviar mensaje</button></form>'}
                <button type="button" class="boton segundo grande" data-hoja="resenas">Dejá tu reseña en Google</button></div>
            <div class="paneles"><h2>¿Y del otro lado?</h2><p>Mirá cómo entra este pedido en la barra y qué ve el dueño.</p><a class="boton grande" href="presentacion/">Ver los paneles</a></div></section>`;
    };

    // ---------- Al entrar ----------
    cobrarSiToca();
    raiz.dataset.ultimoEnvio = e.ultimo ?? '';
    document.getElementById('mi-mesa').innerHTML = miMesa();
    if (e.pago && !e.pedidos.length) {
        raiz.classList.add('pago');
        document.title = 'Tu ticket - Bola 8 Bar (prueba)';
        document.querySelector('.el-local').insertAdjacentHTML('afterbegin', gracias());
        document.body.dataset.ver = 'local';
        document.querySelectorAll('.pestanas a').forEach((a) => (a.dataset.ir === 'local' ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    }
    // Con la cuenta pedida ya no se suma nada: la carta queda para mirar.
    if (e.cuenta) raiz.querySelectorAll('.pasos, .en-pedido, [data-agregar], [data-barra], [data-dialogo]').forEach((n) => n.remove());

    const reiniciar = document.querySelector('[data-reiniciar]');
    const conAlgo = () => { reiniciar.hidden = !(e.pedidos.length || e.pago || e.llamado); };
    conAlgo();
    reiniciar.addEventListener('click', () => {
        try { sessionStorage.clear(); localStorage.removeItem(CARRITO); } catch { /* sin memoria */ }
        location.assign('./');
    });

    // Los pasos que en el bar marca una persona, acá pasan solos.
    const programar = () => {
        const en = (hora, seg) => { const falta = hora + seg * 1000 + 250 - Date.now(); if (falta > 0) setTimeout(refrescar, falta); };
        e.pedidos.forEach((p) => { en(p.hora, COCINA); en(p.hora, MESA); });
        if (e.cuenta) en(e.cuenta.hora, COBRO);
        if (e.llamado) { en(e.llamado.hora, VA); en(e.llamado.hora, VINO); }
    };
    programar();

    // ---------- El servidor de mentira ----------
    const servidor = {
        estado: () => [200, miMesa()],
        resumen: (op) => [200, resumen(JSON.parse(op.body))],
        pedir: (op) => {
            const carrito = JSON.parse(op.body), rs = resumir(carrito);
            if (!rs.length) return [409, resumen(carrito, 'Tu pedido está vacío.')];
            if (rs.some((r) => r.problema)) return [409, resumen(carrito, 'No quedan tantas unidades. No se mandó nada: bajá la cantidad y confirmá de nuevo.')];
            if (rs.some((r) => r.antes !== null)) return [409, resumen(carrito, 'Cambiaron precios. No se mandó nada: revisá el total y confirmá de nuevo.')];
            if (e.ultimo !== carrito.envio) {
                if (e.pago) { delete e.pago; delete e.opino; }
                e.pedidos.push({ id: 'p' + Date.now(), hora: Date.now(), renglones: rs.map(({ producto, nombre, nombrePromo, detalle, cantidad, precio }) => ({ producto, nombre, nombrePromo, detalle, cantidad, precio })) });
                e.ultimo = carrito.envio;
                guardar();
            }
            return [200, ''];
        },
        llamar: (op) => { e.llamado = { motivo: op.body.get('motivo'), hora: Date.now() }; guardar(); programar(); conAlgo(); return [200, miMesa()]; }
    };
    const deVerdad = window.fetch;
    window.fetch = (url, op) => {
        const que = String(url).split('/').pop();
        if (!Object.hasOwn(servidor, que)) return deVerdad(url, op);
        return new Promise((listo) => setTimeout(() => { const [status, html] = servidor[que](op); listo(new Response(html, { status })); }, que === 'pedir' ? 450 : 90));
    };
    document.addEventListener('submit', (ev) => {
        if (ev.target.matches('[data-cuenta]')) e.cuenta = { medio: new FormData(ev.target).get('medio'), hora: Date.now() };
        else if (ev.target.matches('[data-opinion]')) e.opino = true; // el texto no se guarda en ningún lado
        else return;
        ev.preventDefault();
        guardar();
        setTimeout(() => location.assign('./'), 250);
    });
})();
