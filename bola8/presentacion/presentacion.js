// Los videos se bajan recién al tocarlos. En la compu, el del pedido es apaisado.
(() => {
    const ancha = window.matchMedia('(min-width: 48rem)');
    const videos = [...document.querySelectorAll('.video video')];
    videos.forEach((v) => {
        const boton = v.parentElement.querySelector('.play');
        const dura = boton.querySelector('time').textContent;
        const elegir = () => {
            if (v.currentSrc) return;
            const nombre = ancha.matches && v.dataset.ancho ? v.dataset.ancho : v.dataset.src.replace('.mp4', '');
            v.poster = `img/${nombre}.webp`;
            v.dataset.elegido = nombre + '.mp4';
            if (v.dataset.duraAncho) boton.querySelector('time').textContent = nombre === v.dataset.ancho ? v.dataset.duraAncho : dura;
        };
        elegir();
        ancha.addEventListener('change', elegir);
        boton.addEventListener('click', () => {
            videos.forEach((otro) => { if (otro !== v) otro.pause(); });
            if (!v.currentSrc) v.src = v.dataset.elegido;
            v.controls = true;
            boton.hidden = true;
            v.play();
            v.focus({ preventScroll: true });
        });
        v.addEventListener('play', () => videos.forEach((otro) => { if (otro !== v) otro.pause(); }));
        v.addEventListener('ended', () => { v.controls = false; boton.hidden = false; });
    });

    const lupa = document.getElementById('lupa'), grande = lupa.querySelector('img');
    document.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => {
        const chica = b.querySelector('img');
        grande.src = chica.src;
        grande.alt = chica.alt;
        lupa.showModal();
        lupa.scrollTop = 0;
    }));
    lupa.addEventListener('click', () => lupa.close());
})();
