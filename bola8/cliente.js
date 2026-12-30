// Lo que es solo del celular del cliente: las hojas, la mesa que se actualiza sola y las animaciones.
// Va antes que pedido.js, que arma el pedido acá y en el panel.
(() => {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');

    // ---------- Pestañas ----------
    // Las tres ya vienen en la página: cambiar no recarga nada, así no se pierde lo que se está eligiendo. Tampoco cambia
    // la dirección: volver atrás sale de la carta. Sin este script, los enlaces piden la pestaña al servidor.
    const alturas = {};
    const irA = (ver) => {
        const antes = document.body.dataset.ver;
        if (ver === antes) return;
        alturas[antes] = window.scrollY;
        document.body.dataset.ver = ver;
        document.querySelectorAll('.pestanas a').forEach((a) => {
            if (a.dataset.ir === ver) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
        window.scrollTo(0, alturas[ver] ?? 0);
    };
    document.addEventListener('click', (e) => {
        const enlace = e.target.closest('[data-ir]');
        if (!enlace || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        irA(enlace.dataset.ir);
    });

    const lugar = document.querySelector('[data-clave]');
    if (!lugar) return; // /carta: se mira, no se pide
    const { clave, estado: urlEstado, ticket: urlTicket } = lugar.dataset;

    // Puede estar bloqueado: en ese caso todo funciona igual, sin recordar.
    const recordar = (que, valor) => { try { sessionStorage.setItem(`${que}-${clave}`, valor); } catch { /* sin memoria */ } };
    const recordado = (que) => { try { return sessionStorage.getItem(`${que}-${clave}`); } catch { return null; } };
    const tomar = (que) => {
        const valor = recordado(que);
        try { sessionStorage.removeItem(`${que}-${clave}`); } catch { /* sin memoria */ }
        return valor;
    };

    // ---------- Cambiar solo lo distinto ----------
    // Si se volviera a dibujar todo, se cerrarían las hojas, se perdería el foco y las animaciones arrancarían de nuevo.
    // data-k (o el id) identifica a cada plato, renglón u hoja. Los atributos PROPIOS los maneja este script, no el servidor.
    const PROPIOS = ['open', 'hidden', 'data-llega', 'data-sube'];
    const claveDe = (nodo) => nodo.dataset?.k ?? (nodo.id || undefined);

    const igualar = (viejo, nuevo) => {
        if (viejo.dataset && 'fijo' in viejo.dataset) return; // lo escribe este script
        if (viejo.nodeType !== Node.ELEMENT_NODE) {
            if (viejo.data !== nuevo.data) viejo.data = nuevo.data;
            return;
        }
        for (const { name } of [...viejo.attributes]) {
            if (!nuevo.hasAttribute(name) && !PROPIOS.includes(name)) viejo.removeAttribute(name);
        }
        for (const { name, value } of nuevo.attributes) {
            if (viejo.getAttribute(name) !== value && !PROPIOS.includes(name)) viejo.setAttribute(name, value);
        }
        igualarHijos(viejo, nuevo);
    };

    const igualarHijos = (viejo, nuevo) => {
        const quedan = new Set([...nuevo.children].map(claveDe));
        const conClave = new Map();
        for (const hijo of [...viejo.children]) {
            const k = claveDe(hijo);
            if (k === undefined) continue;
            if (quedan.has(k)) conClave.set(k, hijo);
            else hijo.remove();
        }

        let actual = viejo.firstChild;
        // Saca lo que sobra hasta llegar al que sirve. Mover el que sirve no da lo mismo: una hoja abierta se cerraría.
        const llegarHasta = (sirve) => {
            let nodo = actual;
            while (nodo && !sirve(nodo) && claveDe(nodo) === undefined) nodo = nodo.nextSibling;
            if (!nodo || !sirve(nodo)) return null;
            while (actual !== nodo) {
                const sobra = actual;
                actual = actual.nextSibling;
                sobra.remove();
            }
            return nodo;
        };

        for (const hijo of [...nuevo.childNodes]) {
            const k = claveDe(hijo);
            let mismo;
            if (k !== undefined) {
                mismo = conClave.get(k);
                if (mismo) llegarHasta((n) => n === mismo);
            }
            else if (hijo.nodeType === Node.ELEMENT_NODE) mismo = llegarHasta((n) => n.nodeName === hijo.nodeName && claveDe(n) === undefined);
            else mismo = actual?.nodeType === hijo.nodeType ? actual : null;

            if (!mismo) {
                viejo.insertBefore(hijo, actual);
                continue;
            }
            if (mismo === actual) actual = actual.nextSibling;
            else viejo.insertBefore(mismo, actual);
            igualar(mismo, hijo);
        }
        while (actual) {
            const sobra = actual;
            actual = actual.nextSibling;
            sobra.remove();
        }
    };

    // ---------- Animar solo lo que cambió ----------
    // Se recuerda cómo estaba cada plato la última vez, también al recargar. Si no hay recuerdo, no se anima nada.
    const marcar = (donde, vistos) => {
        const ahora = {};
        donde?.querySelectorAll('.tablero [data-k]').forEach((plato) => {
            const { k, e } = plato.dataset;
            ahora[k] = e;
            if (vistos && vistos[k] !== e) plato.dataset.llega = '';
        });
        return ahora;
    };

    const tableroDeLaMesa = () => document.querySelector('#tu-mesa, .gracias');
    const revisarMesa = () => {
        let vistos = null;
        try { vistos = JSON.parse(recordado('platos')); } catch { /* recuerdo roto: se empieza de cero */ }
        // Se suma a lo anterior: un plato que no entraba en la mesa y vuelve a verse no es nuevo.
        recordar('platos', JSON.stringify({ ...vistos, ...marcar(tableroDeLaMesa(), vistos) }));
    };

    document.addEventListener('animationend', (e) => {
        e.target.closest('[data-llega]')?.removeAttribute('data-llega');
        if (e.target.matches('dialog')) e.target.removeAttribute('data-sube');
    });

    // ---------- Tu pedido ----------
    let vistosDelPedido = null;
    const pintarPila = (contenido) => {
        const ultimos = [...contenido.querySelectorAll('[data-e=apoyado] > .dib')].slice(-2);
        document.querySelector('[data-pila]')?.replaceChildren(...ultimos.map((d) => d.cloneNode(true)));
    };

    // La usa pedido.js para mostrar el resumen que mandó el servidor.
    window.mostrarResumen = (contenido, html) => {
        poner(contenido, html);
        vistosDelPedido = marcar(contenido, vistosDelPedido);
        pintarPila(contenido);
    };

    const poner = (donde, html) => {
        const molde = document.createElement('template');
        molde.innerHTML = html.trim();
        igualarHijos(donde, molde.content);
    };

    // El plato viaja de la carta a la barra.
    const volar = (tarjeta) => {
        const dibujo = tarjeta.querySelector('.foto .dib'), barra = document.querySelector('[data-barra]');
        if (quieto.matches || !dibujo?.animate || !barra || barra.hidden) return;
        const a = dibujo.getBoundingClientRect(), b = barra.getBoundingClientRect();
        const vuelo = document.createElement('div');
        vuelo.className = 'vuela';
        vuelo.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px`;
        vuelo.append(dibujo.cloneNode(true));
        document.body.append(vuelo);
        const x = b.left + 34 - a.left - a.width / 2, y = b.top + 24 - a.top - a.height / 2;
        vuelo.animate([
            { transform: 'none' },
            { transform: `translate(${x * 0.4}px, ${y * 0.3 - 50}px) scale(1.08) rotate(-8deg)`, offset: 0.4 },
            { transform: `translate(${x}px, ${y}px) scale(.3) rotate(10deg)`, opacity: 0.7 }
        ], { duration: 560, easing: 'cubic-bezier(.45, .05, .4, 1)' }).onfinish = () => vuelo.remove();
    };

    // ---------- Hojas ----------
    const abrir = (hoja, conAnimacion) => {
        if (!hoja || hoja.open) return;
        hoja.toggleAttribute('data-sube', conAnimacion);
        hoja.showModal();
    };

    document.addEventListener('click', (e) => {
        const boton = e.target.closest('button, a');
        if (!boton) {
            // Tocar afuera de una ventanita la cierra.
            if (!e.target.matches('dialog.media')) return;
            const borde = e.target.getBoundingClientRect();
            const adentro = e.clientX >= borde.left && e.clientX <= borde.right && e.clientY >= borde.top && e.clientY <= borde.bottom;
            if (!adentro) e.target.close();
            return;
        }
        if (boton.dataset.hoja) abrir(document.getElementById(boton.dataset.hoja), true);
        else if ('cerrarHoja' in boton.dataset) boton.closest('dialog').close();
        else if (boton.matches('.chips a')) {
            // Sin cambiar la dirección: volver atrás tiene que salir de la carta, no recorrer las categorías.
            e.preventDefault();
            document.querySelector(boton.getAttribute('href')).scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' });
        }
        else if ('sumar' in boton.dataset) volar(boton.closest('[data-producto]'));
        else if ('agregar' in boton.dataset) {
            const combo = boton.closest('[data-producto]');
            if (combo.querySelector('[data-falta]').hidden) volar(combo);
        }
    });

    // Al cerrar, lo que quedó sin animarse ya no es novedad.
    document.addEventListener('close', (e) => {
        e.target.removeAttribute('data-sube');
        e.target.querySelectorAll('[data-llega]').forEach((p) => p.removeAttribute('data-llega'));
    }, true);

    document.addEventListener('submit', (e) => { if (e.target.matches('[data-abre-mesa]')) recordar('mesa-abierta', '1'); });

    // ---------- Al recargar sola ----------
    // Solo cuando la página se recarga por su cuenta: al escanear el QR de nuevo se abre la Carta. La usa también pedido.js.
    window.antesDeRecargar = () => recordar('pestana', document.body.dataset.ver);
    const recargar = () => { window.antesDeRecargar(); location.reload(); };
    const pestana = tomar('pestana');
    if (pestana) irA(pestana);

    // ---------- Llamar al mozo ----------
    const llamado = () => document.querySelector('.timbre')?.dataset.llamado;
    let vuelta = 0; // una respuesta vieja no pisa a la del llamado
    document.addEventListener('submit', async (e) => {
        if (!e.target.matches('[data-llamar]')) return;
        e.preventDefault();
        const datos = new FormData(e.target);
        if (e.submitter) datos.set('motivo', e.submitter.value);
        const botones = e.target.querySelectorAll('button'), aviso = e.target.querySelector('[data-fijo]');
        const decir = (texto) => { aviso.textContent = texto; aviso.hidden = !texto; };
        botones.forEach((b) => { b.disabled = true; });
        decir('');
        try {
            const r = await fetch(e.target.action, { method: 'POST', body: datos });
            if (r.ok && !r.redirected) {
                vuelta++;
                ponerMesa(await r.text());
            }
            else decir(r.status === 409 ? await r.text() : 'No se pudo avisar. Recargá la página y probá de nuevo.');
        } catch {
            decir('Sin conexión. Revisá el wifi y probá de nuevo.');
        } finally {
            botones.forEach((b) => { b.disabled = false; });
        }
    });

    // El timbre se mueve una vez cuando cambia el llamado, no cada vez que se actualiza la página.
    const ponerMesa = (html) => {
        const antes = llamado();
        poner(document.getElementById('mi-mesa'), html);
        mostrarTotal();
        if (llamado() && llamado() !== antes) document.querySelector('.timbre').dataset.llega = '';
    };

    // ---------- Premio ----------
    // Cada opción trae su total ya calculado por el servidor: acá solo se muestra el de la elegida.
    const mostrarTotal = () => {
        const elegido = document.querySelector('#pedir-cuenta [name=premio]:checked');
        if (!elegido) return;
        document.querySelector('[data-total-cuenta]').textContent = elegido.dataset.total;
        document.querySelector('[data-suma-cuenta]').textContent = elegido.dataset.suma;
    };
    document.addEventListener('change', (e) => { if (e.target.matches('#pedir-cuenta [name=premio]')) mostrarTotal(); });
    mostrarTotal(); // al volver atrás, el navegador recuerda lo elegido

    // ---------- Al entrar ----------
    revisarMesa();
    const enviado = tomar('enviado'), estabaAbierta = tomar('mesa-abierta');
    const hojaMesa = () => document.getElementById('tu-mesa');
    if ((enviado || estabaAbierta) && hojaMesa() && !document.querySelector('[data-error-pagina]')) {
        const aviso = hojaMesa().querySelector('[data-enviado]'); // si ya está todo entregado, no viene
        if (aviso) aviso.hidden = !enviado;
        abrir(hojaMesa(), false);
    }

    // ---------- Lo que cambia solo ----------
    if (!urlEstado) return;
    const miMesa = document.getElementById('mi-mesa');
    const situacion = () => miMesa.querySelector('[data-situacion]')?.dataset.situacion;
    const pagado = () => miMesa.querySelector('[data-situacion]')?.dataset.pagado;
    const alCargar = situacion(), pagadoAlCargar = pagado();

    const opinando = () => (document.getElementById('texto')?.value ?? '').trim() !== '';

    const actualizar = async () => {
        if (document.hidden) return;
        const esta = ++vuelta;
        try {
            const r = await fetch(urlEstado);
            if (r.status === 404) return recargar(); // cambiaron el QR de la mesa
            if (!r.ok) return;
            const mesaAbierta = hojaMesa()?.open;
            const html = await r.text();
            if (esta !== vuelta) return;
            ponerMesa(html);
            revisarMesa();
            if (document.querySelector('[data-dialogo]')?.open) return; // está revisando su pedido
            if (pagado() && pagado() !== pagadoAlCargar) location.assign(urlTicket); // recién se cobró
            else if (situacion() !== alCargar && !opinando()) { // recargar borraría la opinión a medio escribir
                if (mesaAbierta) recordar('mesa-abierta', '1');
                recargar();
            }
        } catch { /* sin conexión: se vuelve a probar en la próxima vuelta */ }
    };
    setInterval(actualizar, 8000);
    document.addEventListener('visibilitychange', actualizar);
})();
