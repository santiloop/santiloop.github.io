// Armar y mandar un pedido, desde el celular del cliente o desde el panel.
// El carrito vive en este navegador; los precios, el total y qué se puede pedir los dice siempre el servidor.
(() => {
    const raiz = document.querySelector('[data-pedido]');
    if (!raiz) return;
    const { clave, resumen: urlResumen, confirmar: urlConfirmar, listo: urlListo, ultimoEnvio } = raiz.dataset;
    const uno = (selector) => raiz.querySelector(selector);
    // En el panel se cambia de pantalla sin recargar, para no perder el sonido.
    const irA = (url) => (window.irA ? window.irA(url) : location.assign(url));
    const barra = uno('[data-barra]'), dialogo = uno('[data-dialogo]');

    // ---------- Carrito ----------
    const LLAVE = 'carrito-' + clave;
    const VENCE = 3 * 60 * 60 * 1000; // que no aparezca el carrito de la visita pasada
    const MAXIMO = Number(barra?.dataset.maximo); // el servidor también lo controla

    // crypto.randomUUID no existe en http, y en la red de casa se prueba sin https.
    const nuevoEnvio = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const vacio = () => ({ envio: nuevoEnvio(), renglones: [] });

    const leer = () => {
        try {
            const c = JSON.parse(localStorage.getItem(LLAVE));
            if (c && Date.now() - c.hora < VENCE && c.envio !== ultimoEnvio) return c;
        } catch { /* carrito roto o almacenamiento bloqueado: se empieza de cero */ }
        return vacio();
    };
    const guardar = () => {
        carrito.hora = Date.now();
        try { localStorage.setItem(LLAVE, JSON.stringify(carrito)); } catch { /* sigue en memoria */ }
    };
    let carrito = leer();
    guardar();

    // Un pedido distinto necesita un envío distinto: el servidor ignora los que ya recibió.
    const cambio = () => {
        carrito.renglones = carrito.renglones.filter((r) => r.cantidad > 0);
        carrito.envio = nuevoEnvio();
        guardar();
        pintar();
    };

    // El mismo producto a precio normal y en promo son dos renglones distintos.
    const promoDe = (elemento) => Number(elemento.dataset.promo) || null;
    const esDe = (tarjeta) => (r) => r.producto === Number(tarjeta.dataset.producto) && (r.promo ?? null) === promoDe(tarjeta);

    const sumar = (tarjeta, opciones, cuanto) => {
        const igual = carrito.renglones.filter(esDe(tarjeta)).find((r) => r.opciones.join() === opciones.join());
        if (igual) igual.cantidad = Math.min(MAXIMO, igual.cantidad + cuanto);
        else if (cuanto > 0) {
            carrito.renglones.push({ producto: Number(tarjeta.dataset.producto), promo: promoDe(tarjeta), opciones, cantidad: cuanto, precio: tarjeta.dataset.precio });
        }
        cambio();
    };

    // Lo que está a la vista es lo que se acepta: el precio, y si va con promo o ya no.
    const aceptarLoQueSeVe = () => {
        raiz.querySelectorAll('[data-renglon]').forEach((fila) => {
            const renglon = carrito.renglones[fila.dataset.renglon];
            if (!renglon) return;
            renglon.precio = fila.dataset.precio;
            renglon.promo = promoDe(fila);
        });
        guardar();
    };

    // ---------- Servidor ----------
    const mandar = (url) => fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', RequestVerificationToken: uno('[name=__RequestVerificationToken]').value },
        body: JSON.stringify(carrito)
    });

    let vuelta = 0;
    let espera;
    const pintar = () => {
        raiz.querySelectorAll('[data-producto]').forEach((tarjeta) => {
            const cuantos = carrito.renglones.filter(esDe(tarjeta)).reduce((s, r) => s + r.cantidad, 0);
            const numero = tarjeta.querySelector('[data-cuantos]');
            if (!numero) return;
            numero.textContent = cuantos;
            const restar = tarjeta.querySelector('[data-restar]');
            if (restar) numero.hidden = restar.hidden = cuantos === 0;
            else numero.parentElement.hidden = cuantos === 0;
        });

        if (!barra) return;
        barra.hidden = carrito.renglones.length === 0;
        document.body.classList.toggle('con-barra', !barra.hidden);
        clearTimeout(espera);
        espera = setTimeout(pedirResumen, 120);
    };

    const pedirResumen = async () => {
        const esta = ++vuelta;
        uno('[data-enviar]').disabled = true; // hasta que el total que se ve sea el de este carrito
        try {
            const r = await mandar(urlResumen);
            const html = r.ok && !r.redirected ? await r.text() : null;
            if (esta !== vuelta) return; // ya se pidió otro más nuevo
            if (html === null) return fallo('No se pudo calcular el total. Recargá la página.');
            mostrar(html);
        } catch {
            if (esta === vuelta) fallo('Sin conexión. Revisá el wifi.');
        }
    };

    const mostrar = (html) => {
        // El celular cambia solo lo distinto, para poder animarlo (cliente.js).
        if (window.mostrarResumen) window.mostrarResumen(uno('[data-contenido]'), html);
        else uno('[data-contenido]').innerHTML = html;
        const datos = uno('[data-contenido] [data-confirmable]').dataset;
        barra.querySelector('[data-total]').textContent = datos.total;
        barra.querySelector('[data-unidades]').textContent = datos.cambios === 'si' ? 'Hay cambios: revisá tu pedido'
            : datos.unidades + (datos.unidades === '1' ? ' producto' : ' productos');
        uno('[data-enviar]').disabled = datos.confirmable !== 'si';
        uno('[data-error]').hidden = true;
    };

    const fallo = (texto) => {
        const error = uno('[data-error]');
        error.textContent = texto;
        error.hidden = false;
        barra.querySelector('[data-unidades]').textContent = texto;
    };

    // ---------- Confirmar ----------
    const trabado = (si) => {
        uno('[data-contenido]').inert = si;
        uno('[data-cerrar]').disabled = si;
    };

    const confirmar = async () => {
        const boton = uno('[data-enviar]');
        boton.disabled = true;
        boton.textContent = 'Enviando…';
        trabado(true);

        // Se confirma con los precios que están a la vista: si el servidor tiene otros, avisa en vez de mandar.
        aceptarLoQueSeVe();

        try {
            const r = await mandar(urlConfirmar);
            if (r.ok && !r.redirected) {
                carrito = vacio();
                guardar();
                sessionStorage.setItem('enviado-' + clave, '1');
                irA(urlListo);
                return;
            }
            if (r.status === 409) mostrar(await r.text());
            else fallo('No se pudo mandar el pedido. Recargá la página y probá de nuevo.');
            trabado(false);
            boton.textContent = 'Confirmar pedido';
        } catch {
            // No se sabe si llegó. Se deja solo reintentar, con el mismo envío: si ya había entrado, no se repite.
            fallo('Se cortó la conexión y no sabemos si el pedido llegó. Tocá "Reintentar": si ya había llegado, no se repite.');
            boton.textContent = 'Reintentar';
            boton.disabled = false;
        }
    };

    // ---------- Botones ----------
    raiz.addEventListener('click', (e) => {
        const boton = e.target.closest('button');
        if (!boton) return;
        const datos = boton.dataset;
        const tarjeta = boton.closest('[data-producto]');
        const fila = boton.closest('[data-renglon]');

        if ('sumar' in datos) sumar(tarjeta, [], 1);
        else if ('restar' in datos) sumar(tarjeta, [], -1);
        else if ('agregar' in datos) agregarCombo(tarjeta);
        else if (fila) {
            const renglon = carrito.renglones[fila.dataset.renglon];
            if ('mas' in datos) renglon.cantidad = Math.min(MAXIMO, renglon.cantidad + 1);
            else if ('menos' in datos) renglon.cantidad--;
            else renglon.cantidad = 0;
            cambio();
        }
        else if ('abrir' in datos) { dialogo.showModal(); pedirResumen(); }
        else if ('cerrar' in datos) dialogo.close();
        else if ('enviar' in datos) confirmar();
    });

    const agregarCombo = (tarjeta) => {
        const elegidas = [...tarjeta.querySelectorAll('[data-grupo]')].map((g) => g.querySelector('[type=hidden][data-opcion], [data-opcion]:checked'));
        const falta = elegidas.some((o) => !o);
        tarjeta.querySelector('[data-falta]').hidden = !falta;
        if (falta) return;

        sumar(tarjeta, elegidas.map((o) => Number(o.value)), 1);
        tarjeta.querySelectorAll('[type=radio]').forEach((o) => { o.checked = false; });
        tarjeta.querySelector('details').open = false;
    };

    raiz.addEventListener('change', (e) => {
        const falta = e.target.closest('[data-producto]')?.querySelector('[data-falta]');
        if (falta) falta.hidden = true;
    });

    dialogo?.addEventListener('cancel', (e) => { if (uno('[data-cerrar]').disabled) e.preventDefault(); });
    dialogo?.addEventListener('close', () => {
        // Ya vio los cambios: se guardan los precios nuevos y se recarga la carta, que quedó vieja.
        if (uno('[data-contenido] [data-confirmable]')?.dataset.cambios !== 'si') return;
        aceptarLoQueSeVe();
        window.antesDeRecargar?.();
        irA(location.href);
    });

    pintar();
})();
